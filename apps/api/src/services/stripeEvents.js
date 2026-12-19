// apps/api/src/services/stripeEvents.js
import StripeEvent from '../models/StripeEvent.js';

/**
 * Run `handler` once per Stripe event id. Returns false if the event was already handled.
 * If the handler throws, the record is removed so Stripe's retry can try again.
 */
export async function handleOnce(event, handler) {
  try {
    await StripeEvent.create({ _id: event.id, type: event.type });
  } catch (err) {
    if (err.code === 11000) return false; // duplicate delivery
    throw err;
  }
  try {
    await handler();
    return true;
  } catch (err) {
    await StripeEvent.deleteOne({ _id: event.id }).catch(() => {});
    throw err;
  }
}
