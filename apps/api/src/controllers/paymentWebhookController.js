// apps/api/src/controllers/paymentWebhookController.js
import { stripe } from '../config/stripe.js';
import { env } from '../config/env.js';
import Order from '../models/Order.js';
import { markOrderPaid } from '../services/orderService.js';

// POST /api/webhooks/stripe  (raw body) – platform events
export async function paymentWebhook(req, res) {
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      env.stripeWebhookSecret
    );
  } catch (err) {
    console.error('Payment webhook signature failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    const pi = event.data.object;

    switch (event.type) {
      case 'payment_intent.succeeded':
        await markOrderPaid(pi);
        break;

      case 'payment_intent.payment_failed': {
        const order = await Order.findOne({ 'stripe.paymentIntentId': pi.id });
        if (order && order.status === 'pending_payment') {
          order.log('payment_failed', 'stripe', pi.last_payment_error?.message);
          await order.save(); // buyer can try again until the window closes
        }
        break;
      }

      default:
        break;
    }

    res.json({ received: true });
  } catch (err) {
    console.error('Payment webhook handler error:', err);
    res.status(500).json({ error: 'Handler failed' }); // Stripe will retry
  }
}
