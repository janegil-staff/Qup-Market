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

  if (order.isSeed) {
    order.stripe.refundId = 'demo';
    order.log(amount === order.amounts.totalOre ? 'refunded' : 'partially_refunded', by, note || 'Demo order – no money moved');
    return { id: 'demo' };
  }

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
  if (order.isSeed) {
    order.stripe.transferId = 'demo';
    return { id: 'demo' };
  }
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

// Stripe chargeback (buyer disputed the card payment with their bank)
export async function handleChargeback(stripeDispute) {
  const order = await Order.findOne({
    $or: [
      { 'stripe.chargeId': stripeDispute.charge },
      { 'stripe.paymentIntentId': stripeDispute.payment_intent },
    ],
  });
  if (!order) return null;

  order.stripe.chargebackId = stripeDispute.id;
  order.log('chargeback_opened', 'stripe', `${stripeDispute.reason} (${stripeDispute.id})`);

  // Not paid out yet: freeze the order and open a case
  if (['paid', 'shipped'].includes(order.status)) {
    const existing = await Dispute.findOne({ order: order._id });
    if (!existing) {
      return openDispute({
        order,
        reason: 'other',
        text: `The buyer disputed the card payment with their bank (${stripeDispute.reason}). The money is on hold until the bank decides.`,
        source: 'chargeback',
        days: 0,
      });
    }
  }

  // Already paid out: take the seller's share back while the bank decides.
  // Qup Market is liable for chargebacks, so this protects the platform's balance.
  if (order.status === 'completed' && order.stripe.transferId && !order.stripe.reversalId) {
    const amount = order.amounts.sellerPayoutOre;
    try {
      const reversal = await stripe.transfers.createReversal(
        order.stripe.transferId,
        { amount, description: `Chargeback ${stripeDispute.id}`, metadata: { orderId: order._id.toString() } },
        { idempotencyKey: `chargeback-reversal-${stripeDispute.id}` }
      );
      order.stripe.reversalId = reversal.id;
      order.stripe.reversedOre = amount;
      order.log('transfer_reversed', 'system', `Seller payout taken back while the card dispute is open (${reversal.id})`);
    } catch (err) {
      order.log('transfer_reversal_failed', 'system', err.message);
      console.error(`Reversal failed for order ${order._id}: ${err.message}`);
    }
  }

  await order.save();
  return null;
}

// The bank decided the card dispute
export async function handleChargebackClosed(stripeDispute) {
  const order = await Order.findOne({
    $or: [
      { 'stripe.chargebackId': stripeDispute.id },
      { 'stripe.chargeId': stripeDispute.charge },
      { 'stripe.paymentIntentId': stripeDispute.payment_intent },
    ],
  });
  if (!order) return null;

  const won = stripeDispute.status === 'won';
  order.log(won ? 'chargeback_won' : 'chargeback_lost', 'stripe', stripeDispute.id);

  // Paid-out order: give the seller their money back if we won
  if (order.status === 'completed' && order.stripe.reversedOre > 0 && won) {
    const seller = await User.findById(order.seller);
    if (seller?.stripe?.accountId) {
      try {
        const transfer = await stripe.transfers.create(
          {
            amount: order.stripe.reversedOre,
            currency: order.amounts.currency || 'nok',
            destination: seller.stripe.accountId,
            transfer_group: `order_${order._id}`,
            description: `Qup Market order ${order._id} (card dispute won)`,
            metadata: { orderId: order._id.toString(), reason: 'chargeback_won' },
          },
          { idempotencyKey: `chargeback-won-${stripeDispute.id}` }
        );
        order.log('payout_restored', 'system', transfer.id);
        order.stripe.reversedOre = 0;
      } catch (err) {
        order.log('payout_restore_failed', 'system', err.message);
      }
    }
    await order.save();
    return order;
  }

  // Frozen order with a chargeback case: close it with the bank's decision
  const dispute = await Dispute.findOne({ order: order._id, source: 'chargeback', status: 'open' });
  if (dispute && order.status === 'disputed') {
    if (won) {
      order.status = dispute.previousOrderStatus;
      if (order.status === 'shipped') {
        const minRelease = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
        if (!order.autoReleaseAt || order.autoReleaseAt < minRelease) order.autoReleaseAt = minRelease;
      }
    } else {
      order.status = 'refunded';
      order.completedAt = new Date();
      await returnListingToSeller(order);
    }
    await order.save();

    dispute.status = 'resolved';
    dispute.resolution = won ? 'chargeback_won' : 'chargeback_lost';
    dispute.resolvedBy = 'admin';
    dispute.resolvedAt = new Date();
    dispute.refundOre = won ? 0 : order.amounts.totalOre;
    dispute.messages.push({
      role: 'system',
      text: won
        ? 'The bank decided in the seller’s favour. The order continues as normal.'
        : 'The bank refunded the buyer. The order is closed.',
    });
    await dispute.save();
    return order;
  }

  await order.save();
  return order;
}
