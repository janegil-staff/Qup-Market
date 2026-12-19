// apps/api/src/models/Order.js
import mongoose from 'mongoose';

export const ORDER_STATUSES = [
  'pending_payment', // listing reserved, buyer is paying
  'paid', // money held by the platform, seller must ship / hand over
  'shipped', // seller shipped (or handed over for pickup)
  'completed', // buyer confirmed or auto-release – money sent to seller
  'disputed', // buyer opened a dispute (step 5)
  'refunded', // money returned to buyer (step 5)
  'canceled', // canceled before payment
  'expired', // payment window ran out
];

const addressSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 100 },
    line1: { type: String, trim: true, maxlength: 200 },
    line2: { type: String, trim: true, maxlength: 200 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    city: { type: String, trim: true, maxlength: 80 },
    country: { type: String, trim: true, uppercase: true, default: 'NO', maxlength: 2 },
    phone: { type: String, trim: true, maxlength: 30 },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    by: { type: String, enum: ['buyer', 'seller', 'system', 'stripe', 'admin'], required: true },
    note: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true, index: true },

    // Copy of the listing at purchase time (the listing can change later)
    snapshot: {
      title: String,
      imageUrl: String,
      priceOre: Number,
      condition: String,
    },

    delivery: { type: String, enum: ['shipping', 'pickup'], required: true },
    shippingAddress: addressSchema,

    amounts: {
      itemOre: { type: Number, required: true },
      shippingOre: { type: Number, default: 0 },
      buyerFeeOre: { type: Number, default: 0 },
      sellerFeeOre: { type: Number, default: 0 },
      totalOre: { type: Number, required: true },
      platformFeeOre: { type: Number, required: true },
      sellerPayoutOre: { type: Number, required: true },
      currency: { type: String, default: 'nok' },
    },

    status: { type: String, enum: ORDER_STATUSES, default: 'pending_payment', index: true },

    stripe: {
      paymentIntentId: { type: String, index: true },
      chargeId: String,
      transferId: String,
      refundId: String,
      reversalId: String, // transfer reversal after a chargeback
      reversedOre: { type: Number, default: 0 },
      chargebackId: String,
    },

    tracking: {
      carrier: { type: String, trim: true, maxlength: 50 },
      number: { type: String, trim: true, maxlength: 100 },
      url: { type: String, trim: true, maxlength: 500 },
    },

    // Payout to seller
    release: {
      by: { type: String, enum: ['buyer', 'system', 'admin'] },
      attempts: { type: Number, default: 0 },
      lastError: String,
      nextAttemptAt: Date,
    },

    expiresAt: Date, // end of payment window
    paidAt: Date,
    shippedAt: Date,
    autoReleaseAt: { type: Date, index: true },
    completedAt: Date,
    canceledAt: Date,

    events: { type: [eventSchema], default: [] },
  },
  { timestamps: true }
);

orderSchema.index({ status: 1, expiresAt: 1 });
orderSchema.index({ status: 1, autoReleaseAt: 1 });

orderSchema.methods.log = function log(type, by, note) {
  this.events.push({ type, by, note });
};

function idOf(ref) {
  return (ref?._id ?? ref)?.toString();
}

orderSchema.methods.roleOf = function roleOf(user) {
  if (!user) return null;
  const id = user._id.toString();
  if (idOf(this.buyer) === id) return 'buyer';
  if (idOf(this.seller) === id) return 'seller';
  return null;
};

orderSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

// Push notification whenever the status changes (never blocks saving)
orderSchema.pre('save', function markStatusChange() {
  this.$locals.statusChanged = !this.isNew && this.isModified('status');
});
orderSchema.post('save', function notifyStatusChange(doc) {
  if (!doc.$locals.statusChanged) return;
  import('../services/notify.js').then((m) => m.onOrderStatus(doc)).catch(() => {});
});

// Demo data from the admin panel (removed again with "Remove demo data")
orderSchema.add({ isSeed: { type: Boolean, index: true } });

export default mongoose.model('Order', orderSchema);
