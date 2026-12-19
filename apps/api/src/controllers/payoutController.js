// apps/api/src/controllers/payoutController.js
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import { stripe } from '../config/stripe.js';
import { releaseFunds } from '../services/payoutService.js';

// POST /api/orders/:id/confirm  (buyer: "Received, all OK")
export async function confirmReceived(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order || order.roleOf(req.user) !== 'buyer') {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (order.status === 'completed') {
      return res.json({ order, alreadyDone: true });
    }
    if (order.status !== 'shipped') {
      return res.status(409).json({
        error:
          order.status === 'paid'
            ? 'The seller has not shipped or handed over the item yet'
            : `Order is ${order.status}`,
      });
    }

    order.log('confirmed_received', 'buyer');
    await order.save();

    const result = await releaseFunds(order._id, 'buyer');
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// GET /api/orders/earnings  (seller overview)
export async function earnings(req, res, next) {
  try {
    const sellerId = new mongoose.Types.ObjectId(req.user._id);

    const rows = await Order.aggregate([
      { $match: { seller: sellerId, status: { $in: ['paid', 'shipped', 'disputed', 'completed'] } } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          payoutOre: { $sum: '$amounts.sellerPayoutOre' },
          feeOre: { $sum: '$amounts.platformFeeOre' },
        },
      },
    ]);

    const by = Object.fromEntries(rows.map((r) => [r._id, r]));
    const sum = (keys, field) => keys.reduce((s, k) => s + (by[k]?.[field] || 0), 0);

    const summary = {
      // Money held by Qup Market, waiting for the buyer / auto-release
      onHoldOre: sum(['paid', 'shipped', 'disputed'], 'payoutOre'),
      onHoldCount: sum(['paid', 'shipped', 'disputed'], 'count'),
      // Already sent to the seller's Stripe account
      releasedOre: sum(['completed'], 'payoutOre'),
      releasedCount: sum(['completed'], 'count'),
      feesPaidOre: sum(['completed'], 'feeOre'),
      currency: 'nok',
    };

    // Seller's own Stripe balance (what Stripe will pay out to their bank)
    let stripeBalance = null;
    if (req.user.stripe?.accountId) {
      try {
        const bal = await stripe.balance.retrieve({}, { stripeAccount: req.user.stripe.accountId });
        const nok = (list) => list.find((b) => b.currency === 'nok')?.amount || 0;
        stripeBalance = { availableOre: nok(bal.available), pendingOre: nok(bal.pending) };
      } catch {
        stripeBalance = null;
      }
    }

    const upcoming = await Order.find({ seller: sellerId, status: 'shipped' })
      .sort({ autoReleaseAt: 1 })
      .limit(20)
      .select('snapshot.title amounts.sellerPayoutOre autoReleaseAt release.lastError');

    res.json({ summary, stripeBalance, upcoming });
  } catch (err) {
    next(err);
  }
}
