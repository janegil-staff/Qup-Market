// apps/api/src/controllers/paymentWebhookController.js
import { stripe } from '../config/stripe.js';
import { env } from '../config/env.js';
import Order from '../models/Order.js';
import { markOrderPaid } from '../services/orderService.js';
import { handleChargeback, handleChargebackClosed } from '../services/disputeService.js';
import { handleOnce } from '../services/stripeEvents.js';

// POST /api/webhooks/stripe  (raw body) – platform events
export async function paymentWebhook(req, res) {
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], env.stripeWebhookSecret);
  } catch (err) {
    console.error('Payment webhook signature failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Ignore events from the other mode (e.g. test events hitting the live API)
  if ((env.stripeMode === 'live') !== event.livemode) {
    return res.json({ received: true, ignored: 'mode mismatch' });
  }

  try {
    const handled = await handleOnce(event, async () => {
      const obj = event.data.object;
      switch (event.type) {
        case 'payment_intent.succeeded':
          await markOrderPaid(obj);
          break;

        case 'payment_intent.payment_failed': {
          const order = await Order.findOne({ 'stripe.paymentIntentId': obj.id });
          if (order && order.status === 'pending_payment') {
            order.log('payment_failed', 'stripe', obj.last_payment_error?.message);
            await order.save();
          }
          break;
        }

        case 'charge.dispute.created':
          await handleChargeback(obj);
          break;

        case 'charge.dispute.closed':
          await handleChargebackClosed(obj);
          break;

        default:
          break;
      }
    });
    res.json({ received: true, duplicate: !handled });
  } catch (err) {
    console.error('Payment webhook handler error:', err);
    res.status(500).json({ error: 'Handler failed' }); // Stripe will retry
  }
}
