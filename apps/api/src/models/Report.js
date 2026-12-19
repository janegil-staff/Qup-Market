// apps/api/src/models/Report.js
import mongoose from 'mongoose';

export const REPORT_REASONS = ['prohibited', 'scam', 'counterfeit', 'wrong_category', 'offensive', 'other'];

const reportSchema = new mongoose.Schema(
  {
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true, index: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    text: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: ['open', 'resolved'], default: 'open', index: true },
    action: { type: String, enum: ['dismissed', 'listing_removed', 'seller_blocked'] },
    note: { type: String, trim: true, maxlength: 500 },
    resolvedAt: Date,
  },
  { timestamps: true }
);

// One open report per person per listing
reportSchema.index({ listing: 1, reporter: 1 }, { unique: true });

// Demo data from the admin panel (removed again with "Remove demo data")
reportSchema.add({ isSeed: { type: Boolean, index: true } });

export default mongoose.model('Report', reportSchema);
