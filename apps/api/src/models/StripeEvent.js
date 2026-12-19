// apps/api/src/models/StripeEvent.js
import mongoose from 'mongoose';

// Stripe can deliver the same webhook event more than once. We store each event id
// so it's handled only once. Records are deleted automatically after 30 days.
const stripeEventSchema = new mongoose.Schema({
  _id: { type: String }, // Stripe event id (evt_…)
  type: String,
  receivedAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
});

export default mongoose.model('StripeEvent', stripeEventSchema);
