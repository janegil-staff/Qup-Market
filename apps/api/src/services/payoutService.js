// apps/api/src/services/payoutService.js
import Order from '../models/Order.js';
import User from '../models/User.js';
import { stripe } from '../config/stripe.js';

const MAX_ATTEMPTS = 8;

// Wait longer after each failed attempt: 5 min, 10, 20, 40 ... (max 12 h)
function backoff(attempts) {
  const minutes = Math.min(5 * 2 ** (attempts - 1), 12 * 60);
  return new Date(Date.now() + minutes * 60 * 1000);
}

/**
 * Send the seller's share to their Stripe connected account.
 * Safe to call more than once: the idempotency key makes Stripe return the same transfer.
 * @param {string} orderId
 * @param {'buyer'|'system'|'admin'} by
 */
export async function releaseFunds(orderId, by) {
  // Claim the order so two calls don't both work on it
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: 'shipped', 'release.nextAttemptAt': { $not: { $gt: new Date() } } },
    { $set: { 'release.nextAttemptAt': new Date(Date.now() + 2 * 60 * 1000) } },
    { returnDocument: 'after' }
  );
  if (!order) {
    const current = await Order.findById(orderId);
    if (current?.status === 'completed') return { order: current, alreadyDone: true };
    let message = 'Order not found';
    if (current?.status === 'shipped') message = 'Payout is already in progress, try again shortly';
    else if (current) message = `Order is ${current.status}, money can't be released now`;
    const err = new Error(message);
    err.status = current ? 409 : 404;
    err.expose = true;
    throw err;
  }

  // Demo orders (Admin → Demo data) complete without touching Stripe
  if (order.isSeed) {
    order.status = 'completed';
    order.completedAt = new Date();
    order.release.by = by;
    order.release.nextAttemptAt = undefined;
    order.log('released', by, 'Demo order – no money moved');
    await order.save();
    return { order };
  }

  const seller = await User.findById(order.seller);
  if (!seller?.stripe?.accountId) {
    return failRelease(order, by, 'Seller has no Stripe account');
  }

  try {
    const transfer = await stripe.transfers.create(
      {
        amount: order.amounts.sellerPayoutOre,
        currency: order.amounts.currency || 'nok',
        destination: seller.stripe.accountId,
        transfer_group: `order_${order._id}`,
        // Ties the transfer to the buyer's charge, so it works even before the money is "available"
        source_transaction: order.stripe.chargeId,
        description: `Qup Market order ${order._id}`,
        metadata: { orderId: order._id.toString(), releasedBy: by },
      },
      { idempotencyKey: `release-${order._id}` }
    );

    order.stripe.transferId = transfer.id;
    order.status = 'completed';
    order.completedAt = new Date();
    order.release.by = by;
    order.release.lastError = undefined;
    order.release.nextAttemptAt = undefined;
    order.log('released', by, `Transfer ${transfer.id}`);
    await order.save();

    return { order };
  } catch (err) {
    return failRelease(order, by, err.message);
  }
}

async function failRelease(order, by, message) {
  order.release.attempts = (order.release.attempts || 0) + 1;
  order.release.lastError = message;
  order.release.nextAttemptAt =
    order.release.attempts >= MAX_ATTEMPTS ? new Date('2999-01-01') : backoff(order.release.attempts);
  order.log('release_failed', by === 'buyer' ? 'system' : by, message);
  await order.save();
  console.error(`Release failed for order ${order._id}: ${message}`);

  // Buyer still gets a success: their part is done, we retry the payout in the background
  if (by === 'buyer') {
    return { order, pendingPayout: true };
  }
  const e = new Error(`Payout failed: ${message}`);
  e.status = 502;
  e.expose = true;
  throw e;
}

// Run on a timer: release orders whose buyer never answered
export async function autoReleaseDueOrders() {
  const due = await Order.find({
    status: 'shipped',
    isSeed: { $ne: true },
    autoReleaseAt: { $lte: new Date() },
    'release.nextAttemptAt': { $not: { $gt: new Date() } },
  })
    .select('_id')
    .limit(50);

  for (const { _id } of due) {
    try {
      await releaseFunds(_id, 'system');
    } catch (err) {
      // already logged on the order
    }
  }
  return due.length;
}
