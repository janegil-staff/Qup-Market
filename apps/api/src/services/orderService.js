// apps/api/src/services/orderService.js
import Order from '../models/Order.js';
import Listing from '../models/Listing.js';
import { stripe } from '../config/stripe.js';
import { env } from '../config/env.js';

// Put the listing back on sale if this order was holding it
export async function releaseListing(order) {
  await Listing.updateOne(
    { _id: order.listing, reservedOrder: order._id, status: 'reserved' },
    { $set: { status: 'active', reservedOrder: null } }
  );
}

// Payment succeeded (from webhook). Safe to call more than once.
export async function markOrderPaid(paymentIntent) {
  const order = await Order.findOne({ 'stripe.paymentIntentId': paymentIntent.id });
  if (!order) {
    console.warn('Paid PaymentIntent with no order:', paymentIntent.id);
    return null;
  }
  if (order.status !== 'pending_payment' && order.status !== 'expired' && order.status !== 'canceled') {
    return order; // already handled
  }

  const chargeId =
    typeof paymentIntent.latest_charge === 'string'
      ? paymentIntent.latest_charge
      : paymentIntent.latest_charge?.id;

  // Paid after the window closed or after cancel: only keep it if the listing is still free for us
  if (order.status !== 'pending_payment') {
    const claimed = await Listing.findOneAndUpdate(
      { _id: order.listing, $or: [{ status: 'active' }, { reservedOrder: order._id }] },
      { $set: { status: 'sold', reservedOrder: order._id } }
    );
    if (!claimed) {
      const refund = await stripe.refunds.create(
        { payment_intent: paymentIntent.id, reason: 'requested_by_customer' },
        { idempotencyKey: `late-refund-${order._id}` }
      );
      order.stripe.chargeId = chargeId;
      order.stripe.refundId = refund.id;
      order.status = 'refunded';
      order.log('refunded', 'system', 'Paid after the item was taken; refunded automatically');
      await order.save();
      return order;
    }
  } else {
    await Listing.updateOne(
      { _id: order.listing, reservedOrder: order._id },
      { $set: { status: 'sold' } }
    );
  }

  order.status = 'paid';
  order.paidAt = new Date();
  order.stripe.chargeId = chargeId;
  order.log('paid', 'stripe');
  await order.save();
  return order;
}

// Cancel orders whose payment window ran out. Runs on a timer.
export async function expireStaleOrders() {
  const stale = await Order.find({ status: 'pending_payment', expiresAt: { $lt: new Date() }, isSeed: { $ne: true } }).limit(100);
  for (const order of stale) {
    try {
      if (order.stripe.paymentIntentId) {
        const pi = await stripe.paymentIntents.retrieve(order.stripe.paymentIntentId);
        if (pi.status === 'succeeded') {
          await markOrderPaid(pi); // webhook was late; treat as paid
          continue;
        }
        if (pi.status === 'processing') continue; // wait for the result
        if (pi.status !== 'canceled') {
          await stripe.paymentIntents.cancel(pi.id).catch(() => {});
        }
      }
      order.status = 'expired';
      order.canceledAt = new Date();
      order.log('expired', 'system', `No payment within ${env.orders.paymentWindowMinutes} minutes`);
      await order.save();
      await releaseListing(order);
    } catch (err) {
      console.error('Expire order failed', order._id.toString(), err.message);
    }
  }
  return stale.length;
}

export function startOrderJobs() {
  const run = () => expireStaleOrders().catch((e) => console.error('expireStaleOrders', e));
  run();
  return setInterval(run, 60 * 1000);
}
