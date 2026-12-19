// apps/api/src/models/Listing.js
import mongoose from 'mongoose';
import {
  CATEGORIES,
  CONDITIONS,
  STATUSES,
  MAX_IMAGES,
  MIN_PRICE_ORE,
  MAX_PRICE_ORE,
} from '../utils/listingOptions.js';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    width: Number,
    height: Number,
  },
  { _id: false }
);

const listingSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    priceOre: { type: Number, required: true, min: MIN_PRICE_ORE, max: MAX_PRICE_ORE },
    currency: { type: String, default: 'nok', enum: ['nok'] },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    condition: { type: String, enum: CONDITIONS, required: true },
    images: {
      type: [imageSchema],
      validate: [(arr) => arr.length <= MAX_IMAGES, `Max ${MAX_IMAGES} images`],
      default: [],
    },
    city: { type: String, trim: true, maxlength: 80, default: '' },
    shipping: {
      offered: { type: Boolean, default: true },
      priceOre: { type: Number, min: 0, max: 100_000, default: 0 },
    },
    pickup: { type: Boolean, default: false },
    status: { type: String, enum: STATUSES, default: 'draft', index: true },
    // The order currently holding this listing (while reserved or sold)
    reservedOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    publishedAt: Date,
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

listingSchema.index({ title: 'text', description: 'text' }, { weights: { title: 5, description: 1 } });
listingSchema.index({ status: 1, publishedAt: -1 });
listingSchema.index({ status: 1, category: 1, priceOre: 1 });

listingSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

// Demo data from the admin panel (removed again with "Remove demo data")
listingSchema.add({ isSeed: { type: Boolean, index: true } });

export default mongoose.model('Listing', listingSchema);
