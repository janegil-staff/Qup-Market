// apps/api/src/models/Dispute.js
import mongoose from 'mongoose';

export const DISPUTE_REASONS = [
  'not_received',
  'not_as_described',
  'damaged',
  'wrong_item',
  'other',
];

export const RESOLUTIONS = [
  'refund_full',
  'refund_partial',
  'release_to_seller',
  'withdrawn',
  'chargeback_won',
  'chargeback_lost',
];

const imageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, publicId: String },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['buyer', 'seller', 'admin', 'system'], required: true },
    text: { type: String, trim: true, maxlength: 3000, default: '' },
    images: { type: [imageSchema], default: [] },
    at: { type: Date, default: Date.now },
  },
  { _id: true }
);

const disputeSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    reason: { type: String, enum: DISPUTE_REASONS, required: true },
    source: { type: String, enum: ['buyer', 'chargeback'], default: 'buyer' },
    status: { type: String, enum: ['open', 'resolved'], default: 'open', index: true },

    // Order status before the dispute froze it (to go back on withdraw / release)
    previousOrderStatus: { type: String, enum: ['paid', 'shipped'], required: true },

    sellerRespondBy: Date,
    sellerRespondedAt: Date,
    messages: { type: [messageSchema], default: [] },

    resolution: { type: String, enum: RESOLUTIONS },
    refundOre: { type: Number, default: 0 },
    sellerPaidOre: { type: Number, default: 0 },
    resolvedBy: { type: String, enum: ['buyer', 'seller', 'admin'] },
    resolutionNote: { type: String, trim: true, maxlength: 2000 },
    resolvedAt: Date,
  },
  { timestamps: true }
);

disputeSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

// Push notification for new messages in a case
disputeSchema.pre('save', function markNewMessage() {
  this.$locals.newMessage = !this.isNew && this.isModified('messages');
});
disputeSchema.post('save', function notifyNewMessage(doc) {
  if (!doc.$locals.newMessage) return;
  const last = doc.messages[doc.messages.length - 1];
  import('../services/notify.js').then((m) => m.onDisputeMessage(doc, last)).catch(() => {});
});

// Demo data from the admin panel (removed again with "Remove demo data")
disputeSchema.add({ isSeed: { type: Boolean, index: true } });

export default mongoose.model('Dispute', disputeSchema);
