// apps/api/src/controllers/disputeController.js
import Order from '../models/Order.js';
import Dispute, { DISPUTE_REASONS } from '../models/Dispute.js';
import { env } from '../config/env.js';
import { isStaff } from '../middleware/requireAdmin.js';
import {
  openDispute,
  resolveDispute,
  sellerCancelPaidOrder,
} from '../services/disputeService.js';

function cleanImages(images) {
  if (!Array.isArray(images)) return [];
  return images
    .filter((i) => i && typeof i.url === 'string' && i.url.startsWith('https://res.cloudinary.com/'))
    .slice(0, 6)
    .map(({ url, publicId }) => ({ url, publicId }));
}

function roleIn(dispute, user) {
  if (isStaff(user)) return 'admin';
  const id = user._id.toString();
  if (dispute.buyer.toString() === id || dispute.buyer._id?.toString() === id) return 'buyer';
  if (dispute.seller.toString() === id || dispute.seller._id?.toString() === id) return 'seller';
  return null;
}

// GET /api/disputes/reasons
export function getReasons(_req, res) {
  res.json({ reasons: DISPUTE_REASONS });
}

// POST /api/orders/:id/dispute  (buyer)  { reason, text, images? }
export async function createDispute(req, res, next) {
  try {
    const { reason, text, images } = req.body;
    if (!DISPUTE_REASONS.includes(reason)) return res.status(400).json({ error: 'Choose a valid reason' });
    if (!text || String(text).trim().length < 10) {
      return res.status(400).json({ error: 'Describe the problem (at least 10 characters)' });
    }

    const order = await Order.findById(req.params.id);
    if (!order || order.roleOf(req.user) !== 'buyer') {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status === 'paid') {
      const days = env.orders.notShippedDays;
      const waitedLongEnough = order.paidAt && Date.now() - order.paidAt.getTime() > days * 86400000;
      if (reason !== 'not_received' || !waitedLongEnough) {
        return res.status(409).json({
          error: `Before shipping, you can only report "not received" after ${days} days`,
        });
      }
    } else if (order.status !== 'shipped') {
      return res.status(409).json({ error: `Can't open a dispute on an order that is ${order.status}` });
    }

    const dispute = await openDispute({
      order,
      buyer: req.user,
      reason,
      text: String(text).trim(),
      images: cleanImages(images),
      days: env.orders.sellerResponseDays,
    });
    res.status(201).json({ dispute });
  } catch (err) {
    next(err);
  }
}

// GET /api/disputes?role=buyer|seller
export async function listMyDisputes(req, res, next) {
  try {
    const role = req.query.role === 'seller' ? 'seller' : 'buyer';
    const items = await Dispute.find({ [role]: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(100)
      .populate('order', 'snapshot amounts status');
    res.json({ items });
  } catch (err) {
    next(err);
  }
}

// GET /api/disputes/:id
export async function getDispute(req, res, next) {
  try {
    const dispute = await Dispute.findById(req.params.id)
      .populate('order', 'snapshot amounts status delivery tracking shippedAt paidAt')
      .populate('buyer', 'name')
      .populate('seller', 'name')
      .populate('messages.author', 'name');
    const role = dispute && roleIn(dispute, req.user);
    if (!role) return res.status(404).json({ error: 'Dispute not found' });
    res.json({ dispute, role });
  } catch (err) {
    next(err);
  }
}

// POST /api/disputes/:id/messages  { text, images? }
export async function addMessage(req, res, next) {
  try {
    const dispute = await Dispute.findById(req.params.id);
    const role = dispute && roleIn(dispute, req.user);
    if (!role) return res.status(404).json({ error: 'Dispute not found' });
    if (dispute.status !== 'open') return res.status(409).json({ error: 'Dispute is closed' });

    const text = String(req.body.text || '').trim();
    const images = cleanImages(req.body.images);
    if (!text && !images.length) return res.status(400).json({ error: 'Write a message or add a photo' });

    dispute.messages.push({ author: req.user._id, role, text, images });
    if (role === 'seller' && !dispute.sellerRespondedAt) dispute.sellerRespondedAt = new Date();
    await dispute.save();
    res.status(201).json({ dispute });
  } catch (err) {
    next(err);
  }
}

// POST /api/disputes/:id/withdraw  (buyer: "problem solved")
export async function withdrawDispute(req, res, next) {
  try {
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute || roleIn(dispute, req.user) !== 'buyer') {
      return res.status(404).json({ error: 'Dispute not found' });
    }
    if (dispute.source === 'chargeback') {
      return res.status(409).json({ error: 'Bank chargebacks must be withdrawn with your bank' });
    }
    const result = await resolveDispute(dispute, { resolution: 'withdrawn', by: 'buyer' });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// POST /api/disputes/:id/accept-refund  (seller agrees to refund the buyer in full)
export async function sellerAcceptRefund(req, res, next) {
  try {
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute || roleIn(dispute, req.user) !== 'seller') {
      return res.status(404).json({ error: 'Dispute not found' });
    }
    const result = await resolveDispute(dispute, {
      resolution: 'refund_full',
      by: 'seller',
      note: 'Seller accepted a full refund',
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// POST /api/orders/:id/seller-cancel  (seller can't ship a paid order)  { note? }
export async function sellerCancel(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order || order.roleOf(req.user) !== 'seller') {
      return res.status(404).json({ error: 'Order not found' });
    }
    const updated = await sellerCancelPaidOrder(order, req.body?.note);
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
}

// GET /api/orders/:id/dispute  (buyer or seller of the order)
export async function getOrderDispute(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order || !order.roleOf(req.user)) return res.status(404).json({ error: 'Order not found' });
    const dispute = await Dispute.findOne({ order: order._id }).select('_id status reason resolution');
    res.json({ dispute });
  } catch (err) {
    next(err);
  }
}
