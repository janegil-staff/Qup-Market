// apps/api/src/controllers/adminController.js
import mongoose from 'mongoose';
import User from '../models/User.js';
import Listing from '../models/Listing.js';
import Order from '../models/Order.js';
import Dispute from '../models/Dispute.js';
import Report from '../models/Report.js';
import { deleteImages } from '../config/cloudinary.js';
import { ROLES, isForcedAdmin, roleOf } from '../middleware/requireAdmin.js';

const DAY = 24 * 60 * 60 * 1000;
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ON_HOLD = ['paid', 'shipped', 'disputed'];

// GET /api/admin/overview
export async function overview(_req, res, next) {
  try {
    const since30 = new Date(Date.now() - 30 * DAY);
    const since7 = new Date(Date.now() - 7 * DAY);

    const [users, newUsers, blockedUsers, sellers, activeListings, byStatus, completed30, onHold, openDisputes, openReports, daily] =
      await Promise.all([
        User.countDocuments({ deletedAt: null }),
        User.countDocuments({ deletedAt: null, createdAt: { $gte: since7 } }),
        User.countDocuments({ deletedAt: null, blockedAt: { $ne: null } }),
        User.countDocuments({ deletedAt: null, 'stripe.payoutsEnabled': true }),
        Listing.countDocuments({ status: 'active' }),
        Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        Order.aggregate([
          { $match: { status: 'completed', completedAt: { $gte: since30 } } },
          { $group: { _id: null, count: { $sum: 1 }, volumeOre: { $sum: '$amounts.totalOre' }, feesOre: { $sum: '$amounts.platformFeeOre' } } },
        ]),
        Order.aggregate([
          { $match: { status: { $in: ON_HOLD } } },
          { $group: { _id: null, count: { $sum: 1 }, ore: { $sum: '$amounts.totalOre' } } },
        ]),
        Dispute.countDocuments({ status: 'open' }),
        Report.countDocuments({ status: 'open' }),
        // Paid orders per day, last 30 days (Oslo time)
        Order.aggregate([
          { $match: { paidAt: { $gte: since30 } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt', timezone: 'Europe/Oslo' } },
              orders: { $sum: 1 },
              volumeOre: { $sum: '$amounts.totalOre' },
            },
          },
        ]),
      ]);

    // Fill in days without orders so the chart has all 30 days
    const byDay = Object.fromEntries(daily.map((d) => [d._id, d]));
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(Date.now() - (29 - i) * DAY);
      const key = d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Oslo' }); // YYYY-MM-DD
      return { date: key, orders: byDay[key]?.orders || 0, volumeOre: byDay[key]?.volumeOre || 0 };
    });

    res.json({
      users: { total: users, new7d: newUsers, blocked: blockedUsers, sellers },
      listings: { active: activeListings },
      orders: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
      last30: {
        completed: completed30[0]?.count || 0,
        volumeOre: completed30[0]?.volumeOre || 0,
        feesOre: completed30[0]?.feesOre || 0,
      },
      onHold: { count: onHold[0]?.count || 0, ore: onHold[0]?.ore || 0 },
      open: { disputes: openDisputes, reports: openReports },
      days,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/orders?status=&q=&page=
export async function listOrders(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 30;
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const q = String(req.query.q || '').trim();
    if (q) {
      if (mongoose.isValidObjectId(q)) {
        filter._id = q;
      } else {
        const rx = new RegExp(escapeRegex(q), 'i');
        const users = await User.find({ $or: [{ name: rx }, { email: rx }] }).select('_id').limit(50);
        const ids = users.map((u) => u._id);
        filter.$or = [{ 'snapshot.title': rx }, { buyer: { $in: ids } }, { seller: { $in: ids } }];
      }
    }

    const [items, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('buyer', 'name email')
        .populate('seller', 'name email')
        .select('snapshot amounts status delivery createdAt paidAt completedAt buyer seller stripe.paymentIntentId'),
      Order.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/users?q=&filter=blocked|sellers&page=
export async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 30;
    const filter = { deletedAt: null };
    const q = String(req.query.q || '').trim();
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }
    if (req.query.filter === 'blocked') filter.blockedAt = { $ne: null };
    if (req.query.filter === 'sellers') filter['stripe.payoutsEnabled'] = true;
    if (req.query.filter === 'staff') filter.role = { $in: ['moderator', 'admin'] };

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      User.countDocuments(filter),
    ]);

    // Sales and purchases per user in one query
    const ids = users.map((u) => u._id);
    const [sales, buys] = await Promise.all([
      Order.aggregate([{ $match: { seller: { $in: ids }, status: 'completed' } }, { $group: { _id: '$seller', n: { $sum: 1 } } }]),
      Order.aggregate([{ $match: { buyer: { $in: ids }, status: 'completed' } }, { $group: { _id: '$buyer', n: { $sum: 1 } } }]),
    ]);
    const count = (rows, id) => rows.find((r) => r._id.toString() === id.toString())?.n || 0;

    res.json({
      items: users.map((u) => ({
        ...u.toJSON(),
        role: roleOf(u),
        sales: count(sales, u._id),
        purchases: count(buys, u._id),
      })),
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/users/:id
export async function getUser(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'User not found' });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const [listings, orders, reportsAgainst, disputes] = await Promise.all([
      Listing.find({ seller: user._id, status: { $ne: 'removed' } }).sort({ updatedAt: -1 }).limit(50).select('title priceOre status images updatedAt'),
      Order.find({ $or: [{ buyer: user._id }, { seller: user._id }] })
        .sort({ createdAt: -1 })
        .limit(50)
        .populate('buyer', 'name')
        .populate('seller', 'name')
        .select('snapshot amounts status createdAt buyer seller'),
      Report.countDocuments({ seller: user._id }),
      Dispute.countDocuments({ $or: [{ buyer: user._id }, { seller: user._id }] }),
    ]);

    res.json({
      user: { ...user.toJSON(), role: roleOf(user), roleLocked: isForcedAdmin(user) },
      listings,
      orders,
      reportsAgainst,
      disputes,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/listings?q=&status=&page=
export async function listListings(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 30;
    const filter = { status: req.query.status || { $ne: 'removed' } };
    const q = String(req.query.q || '').trim();
    if (q) filter.title = new RegExp(escapeRegex(q), 'i');

    const [items, total] = await Promise.all([
      Listing.find(filter)
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('seller', 'name email blockedAt')
        .select('title priceOre status images views publishedAt updatedAt seller'),
      Listing.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/listings/:id/remove
export async function removeListing(req, res, next) {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.status === 'reserved') {
      return res.status(409).json({ error: 'Someone is paying for this listing right now. Try again in 30 minutes.' });
    }
    if (listing.status === 'sold') return res.status(409).json({ error: 'Sold listings stay for order history' });

    const ids = listing.images.map((i) => i.publicId);
    listing.status = 'removed';
    listing.images = [];
    await listing.save();
    if (ids.length) deleteImages(ids).catch(() => {});
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/users/:id/role  { role }  (admins only)
export async function setRole(req, res, next) {
  try {
    const { role } = req.body || {};
    if (!ROLES.includes(role)) return res.status(400).json({ error: 'Role must be user, moderator or admin' });
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ error: "You can't change your own role" });
    }
    const user = await User.findById(req.params.id);
    if (!user || user.deletedAt) return res.status(404).json({ error: 'User not found' });
    if (isForcedAdmin(user)) {
      return res.status(409).json({ error: 'This email is in ADMIN_EMAILS, so it is always admin' });
    }
    user.role = role;
    await user.save();
    res.json({ user: { ...user.toJSON(), role: roleOf(user) } });
  } catch (err) {
    next(err);
  }
}
