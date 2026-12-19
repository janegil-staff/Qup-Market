// apps/api/src/models/Review.js
import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Which side wrote it
    role: { type: String, enum: ['buyer', 'seller'], required: true },

    rating: { type: Number, required: true, min: 1, max: 5 },
    text: { type: String, trim: true, maxlength: 1000, default: '' },
    reply: {
      text: { type: String, trim: true, maxlength: 1000 },
      at: Date,
    },

    // Blind reviews: hidden until both sides reviewed, or the window closed
    visible: { type: Boolean, default: false, index: true },
    visibleAt: Date,
    revealAt: { type: Date, required: true, index: true },

    hidden: { type: Boolean, default: false }, // removed by admin
    hiddenReason: String,

    snapshot: { title: String, imageUrl: String },
  },
  { timestamps: true }
);

reviewSchema.index({ order: 1, reviewer: 1 }, { unique: true });
reviewSchema.index({ reviewee: 1, visible: 1, hidden: 1, createdAt: -1 });

reviewSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

// Demo data from the admin panel (removed again with "Remove demo data")
reviewSchema.add({ isSeed: { type: Boolean, index: true } });

export default mongoose.model('Review', reviewSchema);
