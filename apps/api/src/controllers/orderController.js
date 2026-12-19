// apps/api/src/controllers/orderController.js
import Order from '../models/Order.js';
import Listing from '../models/Listing.js';
import User from '../models/User.js';
import { stripe } from '../config/stripe.js';
import { env } from '../config/env.js';
import { calcAmounts } from '../utils/money.js';
import { releaseListing, markOrderPaid } from '../services/orderService.js';

function validAddress(a) {
  return a && a.name && a.line1 && a.postalCode && a.city;
}

function publicOrder(order, role) {
  const json = order.toJSON();
  // Buyer does not need to see the platform fee split; seller does
  if (role === 'buyer') {
    delete json.amounts.platformFeeOre;
    delete json.amounts.sellerPayoutOre;
    delete json.amounts.sellerFeeOre;
  }
  return { ...json, role };
}

// POST /api/orders/checkout  { listingId, delivery: 'shipping'|'pickup', shippingAddress? }
// Reserves the listing and returns a PaymentIntent client secret.
export async function checkout(req, res, next) {
  try {
    const { listingId, delivery, shippingAddress } = req.body;
    const buyer = req.user;
    if (buyer.isSeed) {
      return res.status(403).json({ error: 'Demo accounts can’t pay. Create your own account to try it.', code: 'DEMO_ACCOUNT' });
    }

    if (!['shipping', 'pickup'].includes(delivery)) {
      return res.status(400).json({ error: 'delivery must be "shipping" or "pickup"' });
    }

    let listing = await Listing.findById(listingId);
    if (!listing || listing.status === 'removed' || listing.status === 'draft') {
      return res.status(404).json({ error: 'Listing not found' });
    }
    if (listing.isSeed) {
      return res.status(409).json({ error: 'This is a demo listing, so it can’t be bought.', code: 'DEMO_LISTING' });
    }
    if (listing.seller.toString() === buyer._id.toString()) {
      return res.status(400).json({ error: "You can't buy your own listing" });
    }

    // Same buyer coming back to an open checkout: reuse it
    if (listing.status === 'reserved' && listing.reservedOrder) {
      const existing = await Order.findById(listing.reservedOrder);
      if (
        existing &&
        existing.status === 'pending_payment' &&
        existing.buyer.toString() === buyer._id.toString()
      ) {
        const pi = await stripe.paymentIntents.retrieve(existing.stripe.paymentIntentId);

        // Paid already (e.g. the webhook was missed): record it and send the buyer to the order
        if (pi.status === 'succeeded') {
          await markOrderPaid(pi);
          return res.status(409).json({ error: 'You’ve already paid for this item.', code: 'ALREADY_PAID', orderId: existing._id });
        }
        if (pi.status === 'processing') {
          return res.status(409).json({ error: 'Your payment is being processed.', code: 'PAYMENT_PROCESSING', orderId: existing._id });
        }

        // Still payable: reuse it
        if (pi.status !== 'canceled') {
          return res.json({ order: publicOrder(existing, 'buyer'), clientSecret: pi.client_secret, reused: true });
        }

        // Cancelled payment: close the old checkout and start a fresh one below
        existing.status = 'canceled';
        existing.canceledAt = new Date();
        existing.log('canceled', 'system', 'Payment was cancelled; buyer started a new checkout');
        await existing.save();
        await releaseListing(existing);
        listing = await Listing.findById(listing._id);
      }
    }
    if (listing.status !== 'active') {
      return res.status(409).json({ error: 'This item is no longer available' });
    }

    if (delivery === 'shipping') {
      if (!listing.shipping.offered) return res.status(400).json({ error: 'Seller does not ship this item' });
      if (!validAddress(shippingAddress)) {
        return res.status(400).json({ error: 'Shipping address needs name, line1, postalCode and city' });
      }
    }
    if (delivery === 'pickup' && !listing.pickup) {
      return res.status(400).json({ error: 'Pickup is not offered for this item' });
    }

    const seller = await User.findById(listing.seller);
    if (!seller?.canSell) {
      return res.status(409).json({ error: 'Seller cannot receive payments right now' });
    }

    const amounts = calcAmounts({
      itemOre: listing.priceOre,
      shippingOre: delivery === 'shipping' ? listing.shipping.priceOre : 0,
    });

    const order = new Order({
      buyer: buyer._id,
      seller: seller._id,
      listing: listing._id,
      snapshot: {
        title: listing.title,
        imageUrl: listing.images[0]?.url,
        priceOre: listing.priceOre,
        condition: listing.condition,
      },
      delivery,
      shippingAddress: delivery === 'shipping' ? shippingAddress : undefined,
      amounts,
      expiresAt: new Date(Date.now() + env.orders.paymentWindowMinutes * 60 * 1000),
    });

    // Reserve atomically – only one buyer can win
    const reserved = await Listing.findOneAndUpdate(
      { _id: listing._id, status: 'active' },
      { $set: { status: 'reserved', reservedOrder: order._id } },
      { returnDocument: 'after' }
    );
    if (!reserved) {
      return res.status(409).json({ error: 'Someone else just started buying this item' });
    }

    try {
      // Separate charges and transfers: money lands on the platform, transfer to seller later (step 4)
      const pi = await stripe.paymentIntents.create(
        {
          amount: amounts.totalOre,
          currency: 'nok',
          automatic_payment_methods: { enabled: true },
          transfer_group: `order_${order._id}`,
          description: `Qup Market: ${listing.title}`.slice(0, 200),
          receipt_email: buyer.email,
          statement_descriptor_suffix: 'MARKET',
          metadata: {
            orderId: order._id.toString(),
            listingId: listing._id.toString(),
            buyerId: buyer._id.toString(),
            sellerId: seller._id.toString(),
          },
        },
        { idempotencyKey: `checkout-${order._id}` }
      );

      order.stripe.paymentIntentId = pi.id;
      order.log('created', 'buyer');
      await order.save();

      res.status(201).json({ order: publicOrder(order, 'buyer'), clientSecret: pi.client_secret });
    } catch (err) {
      await Listing.updateOne(
        { _id: listing._id, reservedOrder: order._id },
        { $set: { status: 'active', reservedOrder: null } }
      );
      throw err;
    }
  } catch (err) {
    next(err);
  }
}

// GET /api/orders?role=buyer|seller&status=
export async function listOrders(req, res, next) {
  try {
    const role = req.query.role === 'seller' ? 'seller' : 'buyer';
    const filter = { [role]: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate(role === 'buyer' ? 'seller' : 'buyer', 'name ratingAvg ratingCount');

    res.json({ items: orders.map((o) => publicOrder(o, role)) });
  } catch (err) {
    next(err);
  }
}

// If the webhook hasn't arrived (e.g. `stripe listen` isn't running), ask Stripe directly
async function syncPaymentFromStripe(order) {
  if (order.status !== 'pending_payment' || !order.stripe?.paymentIntentId) return false;
  try {
    const pi = await stripe.paymentIntents.retrieve(order.stripe.paymentIntentId);
    if (pi.status !== 'succeeded') return false;
    await markOrderPaid(pi);
    return true;
  } catch (err) {
    console.warn('Stripe sync failed for order', String(order._id), err.message);
    return false;
  }
}

// GET /api/orders/:id
export async function getOrder(req, res, next) {
  try {
    let order = await Order.findById(req.params.id)
      .populate('buyer', 'name')
      .populate('seller', 'name ratingAvg ratingCount');
    const role = order?.roleOf(req.user);
    if (!order || !role) return res.status(404).json({ error: 'Order not found' });

    if (role === 'buyer' && (await syncPaymentFromStripe(order))) {
      order = await Order.findById(order._id)
        .populate('buyer', 'name')
        .populate('seller', 'name ratingAvg ratingCount');
    }

    // Seller only sees the address once paid
    const out = publicOrder(order, role);
    if (role === 'seller' && order.status === 'pending_payment') delete out.shippingAddress;
    res.json({ order: out });
  } catch (err) {
    next(err);
  }
}

// POST /api/orders/:id/cancel  (buyer, before payment)
export async function cancelOrder(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order || order.roleOf(req.user) !== 'buyer') {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (order.status !== 'pending_payment') {
      return res.status(409).json({ error: 'Only unpaid orders can be canceled here' });
    }

    if (order.stripe.paymentIntentId) {
      const pi = await stripe.paymentIntents.retrieve(order.stripe.paymentIntentId);
      if (pi.status === 'succeeded' || pi.status === 'processing') {
        return res.status(409).json({ error: 'Payment is already going through' });
      }
      if (pi.status !== 'canceled') await stripe.paymentIntents.cancel(pi.id);
    }

    order.status = 'canceled';
    order.canceledAt = new Date();
    order.log('canceled', 'buyer');
    await order.save();
    await releaseListing(order);

    res.json({ order: publicOrder(order, 'buyer') });
  } catch (err) {
    next(err);
  }
}

// POST /api/orders/:id/ship  (seller)  { carrier?, number?, url? }
// For pickup orders this means "handed over".
export async function markShipped(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order || order.roleOf(req.user) !== 'seller') {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (order.status !== 'paid') {
      return res.status(409).json({ error: `Order is ${order.status}, not paid` });
    }

    const { carrier, number, url } = req.body || {};
    if (order.delivery === 'shipping' && !number) {
      return res.status(400).json({ error: 'Tracking number is required for shipped orders' });
    }
    if (url && !/^https:\/\//.test(url)) {
      return res.status(400).json({ error: 'Tracking link must start with https://' });
    }

    order.tracking = { carrier, number, url };
    order.status = 'shipped';
    order.shippedAt = new Date();
    order.autoReleaseAt = new Date(Date.now() + env.orders.autoReleaseDays * 24 * 60 * 60 * 1000);
    order.log(order.delivery === 'pickup' ? 'handed_over' : 'shipped', 'seller');
    await order.save();

    res.json({ order: publicOrder(order, 'seller') });
  } catch (err) {
    next(err);
  }
}
