// apps/api/src/services/disputeService.js
import Order from '../models/Order.js';
import Listing from '../models/Listing.js';
import User from '../models/User.js';
import Dispute from '../models/Dispute.js';
import { stripe } from '../config/stripe.js';
import { releaseFunds } from './payoutService.js';

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  err.expose = true;
  return err;
}

// Refund (part of) the buyer's payment. Nothing has been sent to the seller yet.
export async function refundBuyer(order, amountOre, by, note) {
  if (order.stripe.transferId) {
    throw httpError(409, 'Seller has already been paid for this order');
  }
  const amount = Math.min(amountOre, order.amounts.totalOre);
  if (amount <= 0) throw httpError(400, 'Refund amount must be more than 0');

  const refund = await stripe.refunds.create(
    {
      payment_intent: order.stripe.paymentIntentId,
      amount,
      reason: 'requested_by_customer',
      metadata: { orderId: order._id.toString(), by },
    },
    { idempotencyKey: `refund-${order._id}-${amount}` }
  );
  order.stripe.refundId = refund.id;
  order.log(amount === order.amounts.totalOre ? 'refunded' : 'partially_refunded', by, note);
  return refund;
}

// Pay the seller a reduced amount after a partial refund
async function paySellerPart(order, amountOre) {
  if (amountOre <= 0) return null;
  const seller = await User.findById(order.seller);
  if (!seller?.stripe?.accountId) throw httpError(409, 'Seller has no Stripe account');

  const transfer = await stripe.transfers.create(
    {
      amount: amountOre,
      currency: order.amounts.currency || 'nok',
      destination: seller.stripe.accountId,
      transfer_group: `order_${order._id}`,
      source_transaction: order.stripe.chargeId,
      description: `Qup Market order ${order._id} (after partial refund)`,
      metadata: { orderId: order._id.toString(), releasedBy: 'admin' },
    },
    { idempotencyKey: `dispute-release-${order._id}-${amountOre}` }
  );
  order.stripe.transferId = transfer.id;
  return transfer;
}

// Item goes back to the seller as a draft they can publish again
async function returnListingToSeller(order) {
  await Listing.updateOne(
    { _id: order.listing, reservedOrder: order._id },
    { $set: { status: 'draft', reservedOrder: null } }
  );
}

export async function openDispute({ order, buyer, reason, text, images = [], source = 'buyer', days }) {
  const existing = await Dispute.findOne({ order: order._id });
  if (existing) throw httpError(409, 'This order already has a dispute');

  const dispute = await Dispute.create({
    order: order._id,
    buyer: order.buyer,
    seller: order.seller,
    reason,
    source,
    previousOrderStatus: order.status,
    sellerRespondBy: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
    messages: [
      {
        author: buyer?._id,
        role: source === 'chargeback' ? 'system' : 'buyer',
        text,
        images,
      },
    ],
  });

  order.status = 'disputed';
  order.log('dispute_opened', source === 'chargeback' ? 'stripe' : 'buyer', reason);
  await order.save();
  return dispute;
}

/**
 * Close a dispute.
 * @param {'refund_full'|'refund_partial'|'release_to_seller'|'withdrawn'} resolution
 */
export async function resolveDispute(dispute, { resolution, refundOre = 0, by, note }) {
  if (dispute.status !== 'open') throw httpError(409, 'Dispute is already resolved');

  const order = await Order.findById(dispute.order);
  if (!order || order.status !== 'disputed') throw httpError(409, 'Order is not in dispute');

  if (resolution === 'release_to_seller' && dispute.previousOrderStatus !== 'shipped') {
    throw httpError(409, 'Item was never shipped, so money cannot go to the seller');
  }

  if (resolution === 'withdrawn' || resolution === 'release_to_seller') {
    // Unfreeze, then let the normal flow continue
    order.status = dispute.previousOrderStatus;
    if (order.status === 'shipped') {
      // Give the buyer at least 2 more days before auto-release kicks in
      const minRelease = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
      if (!order.autoReleaseAt || order.autoReleaseAt < minRelease) order.autoReleaseAt = minRelease;
    }
    order.log(resolution === 'withdrawn' ? 'dispute_withdrawn' : 'dispute_closed_for_seller', by);
    await order.save();

    if (resolution === 'release_to_seller') {
      await releaseFunds(order._id, 'admin');
      dispute.sellerPaidOre = order.amounts.sellerPayoutOre;
    }
  } else if (resolution === 'refund_full') {
    await refundBuyer(order, order.amounts.totalOre, by, note);
    order.status = 'refunded';
    order.completedAt = new Date();
    await order.save();
    await returnListingToSeller(order);
    dispute.refundOre = order.amounts.totalOre;
  } else if (resolution === 'refund_partial') {
    const amount = Math.round(Number(refundOre));
    if (!amount || amount <= 0 || amount >= order.amounts.totalOre) {
      throw httpError(400, 'Partial refund must be more than 0 and less than the total');
    }
    await refundBuyer(order, amount, by, note);
    // Seller gets what's left of their share; platform keeps its fee
    const sellerPart = Math.max(0, order.amounts.sellerPayoutOre - amount);
    await paySellerPart(order, sellerPart);
    order.status = 'completed';
    order.completedAt = new Date();
    await order.save();
    dispute.refundOre = amount;
    dispute.sellerPaidOre = sellerPart;
  } else {
    throw httpError(400, 'Unknown resolution');
  }

  dispute.status = 'resolved';
  dispute.resolution = resolution;
  dispute.resolvedBy = by;
  dispute.resolutionNote = note;
  dispute.resolvedAt = new Date();
  dispute.messages.push({
    role: 'system',
    text: `Dispute resolved: ${resolution.replace(/_/g, ' ')}${note ? ` – ${note}` : ''}`,
  });
  await dispute.save();
  return { dispute, order: await Order.findById(order._id) };
}

// Seller can't ship: full refund and the listing goes back on sale
export async function sellerCancelPaidOrder(order, note) {
  if (order.status !== 'paid') throw httpError(409, 'Only paid, unshipped orders can be canceled');
  await refundBuyer(order, order.amounts.totalOre, 'seller', note || 'Seller canceled');
  order.status = 'refunded';
  order.canceledAt = new Date();
  await order.save();
  await Listing.updateOne(
    { _id: order.listing, reservedOrder: order._id },
    { $set: { status: 'active', reservedOrder: null } }
  );
  return order;
}

// Stripe chargeback (buyer disputed with their bank): freeze the order
export async function handleChargeback(stripeDispute) {
  const order = await Order.findOne({
    $or: [
      { 'stripe.chargeId': stripeDispute.charge },
      { 'stripe.paymentIntentId': stripeDispute.payment_intent },
    ],
  });
  if (!order) return null;

  order.log('chargeback_opened', 'stripe', `${stripeDispute.reason} (${stripeDispute.id})`);
  if (['paid', 'shipped'].includes(order.status)) {
    const existing = await Dispute.findOne({ order: order._id });
    if (!existing) {
      return openDispute({
        order,
        reason: 'other',
        text: `Buyer opened a chargeback with their bank: ${stripeDispute.reason}. Stripe dispute ${stripeDispute.id}.`,
        source: 'chargeback',
        days: 0,
      });
    }
  }
  await order.save();
  return null;
}
