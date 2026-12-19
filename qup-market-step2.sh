#!/usr/bin/env bash
# qup-market-step2.sh
# Step 2: Listings with Cloudinary photos
# Run from the folder that contains the qup-market repo (same place as step 1).
set -euo pipefail

ROOT="qup-market"
API="$ROOT/apps/api"

if [ ! -f "$API/src/app.js" ]; then
  echo "❌ $API/src/app.js not found. Run step 1 first, from the same folder." >&2
  exit 1
fi

mkdir -p "$API/src"/{config,models,controllers,routes,middleware,utils}

# ---------- env (rewritten with Cloudinary) ----------
cat > "$API/src/config/env.js" <<'EOF'
// apps/api/src/config/env.js
import 'dotenv/config';

const required = [
  'MONGODB_URI',
  'JWT_SECRET',
  'STRIPE_SECRET_KEY',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing env var: ${key}`);
}

if (!process.env.STRIPE_SECRET_KEY.startsWith('sk_test_')) {
  console.warn('⚠️  STRIPE_SECRET_KEY is not a test key. Qup Market should run in test mode.');
}

export const env = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeConnectWebhookSecret: process.env.STRIPE_CONNECT_WEBHOOK_SECRET,
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: process.env.CLOUDINARY_FOLDER || 'qup-market/listings',
  },
};
EOF

# Add Cloudinary vars to .env.example (and .env) if missing
for f in "$API/.env.example" "$API/.env"; do
  [ -f "$f" ] || continue
  if ! grep -q '^CLOUDINARY_CLOUD_NAME=' "$f"; then
    cat >> "$f" <<'EOF'

# Cloudinary (listing photos)
CLOUDINARY_CLOUD_NAME=your-cloud
CLOUDINARY_API_KEY=xxx
CLOUDINARY_API_SECRET=xxx
CLOUDINARY_FOLDER=qup-market/listings
EOF
  fi
done

# ---------- cloudinary ----------
cat > "$API/src/config/cloudinary.js" <<'EOF'
// apps/api/src/config/cloudinary.js
import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true,
});

export function uploadBuffer(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: env.cloudinary.folder,
        resource_type: 'image',
        // Cap size and strip EXIF (removes GPS location from phone photos)
        transformation: [{ width: 2000, height: 2000, crop: 'limit', quality: 'auto' }],
        ...options,
      },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });
}

export function deleteImages(publicIds = []) {
  if (!publicIds.length) return Promise.resolve();
  return cloudinary.api.delete_resources(publicIds, { resource_type: 'image' });
}

export default cloudinary;
EOF

# ---------- constants ----------
cat > "$API/src/utils/listingOptions.js" <<'EOF'
// apps/api/src/utils/listingOptions.js
export const CATEGORIES = [
  'electronics',
  'furniture',
  'clothing',
  'sports',
  'home-garden',
  'kids',
  'hobby',
  'vehicles-parts',
  'books-media',
  'other',
];

export const CONDITIONS = ['new', 'like-new', 'good', 'fair', 'for-parts'];

export const STATUSES = ['draft', 'active', 'reserved', 'sold', 'removed'];

export const MAX_IMAGES = 8;

// Prices are stored in øre (integer) to avoid floating-point errors. 100 øre = 1 NOK.
export const MIN_PRICE_ORE = 1000; // 10 NOK (Stripe needs a minimum charge)
export const MAX_PRICE_ORE = 10_000_000; // 100 000 NOK
EOF

# ---------- model ----------
cat > "$API/src/models/Listing.js" <<'EOF'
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

export default mongoose.model('Listing', listingSchema);
EOF

# ---------- middleware ----------
cat > "$API/src/middleware/optionalAuth.js" <<'EOF'
// apps/api/src/middleware/optionalAuth.js
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';

// Sets req.user if a valid token is sent, otherwise continues as a guest.
export async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
      const { sub } = jwt.verify(token, env.jwtSecret);
      req.user = await User.findById(sub);
    }
  } catch {
    // ignore bad tokens for public routes
  }
  next();
}
EOF

cat > "$API/src/middleware/upload.js" <<'EOF'
// apps/api/src/middleware/upload.js
import multer from 'multer';
import { MAX_IMAGES } from '../utils/listingOptions.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

export const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: MAX_IMAGES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    const err = new Error('Only JPG, PNG, WEBP or HEIC images are allowed');
    err.status = 400;
    err.expose = true;
    cb(err);
  },
}).array('images', MAX_IMAGES);
EOF

# Error handler: add multer errors
cat > "$API/src/middleware/errorHandler.js" <<'EOF'
// apps/api/src/middleware/errorHandler.js
export function notFound(req, res) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err.name === 'MulterError') {
    const messages = {
      LIMIT_FILE_SIZE: 'Each image can be at most 10 MB',
      LIMIT_FILE_COUNT: 'Too many images',
      LIMIT_UNEXPECTED_FILE: 'Too many images, or wrong field name (use "images")',
    };
    return res.status(400).json({ error: messages[err.code] || err.message });
  }
  if (err.type?.startsWith('Stripe')) {
    return res.status(err.statusCode || 400).json({ error: err.message, code: err.code });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Already exists' });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid id' });
  }
  console.error(err);
  res.status(err.status || 500).json({ error: err.expose ? err.message : 'Server error' });
}
EOF

# ---------- controllers ----------
cat > "$API/src/controllers/uploadController.js" <<'EOF'
// apps/api/src/controllers/uploadController.js
import { uploadBuffer, deleteImages } from '../config/cloudinary.js';

// POST /api/uploads/images  (multipart, field "images")
// Returns [{ url, publicId, width, height }] to put on a listing.
export async function uploadListingImages(req, res, next) {
  try {
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ error: 'No images sent' });

    const results = await Promise.all(
      files.map((f) =>
        uploadBuffer(f.buffer, {
          context: { uploadedBy: req.user._id.toString() },
        })
      )
    );

    res.status(201).json({
      images: results.map((r) => ({
        url: r.secure_url,
        publicId: r.public_id,
        width: r.width,
        height: r.height,
      })),
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/uploads/images  { publicIds: [] }
// For images uploaded but never saved on a listing (user removed them in the form).
export async function deleteUploadedImages(req, res, next) {
  try {
    const { publicIds = [] } = req.body;
    if (!Array.isArray(publicIds) || !publicIds.length) {
      return res.status(400).json({ error: 'publicIds required' });
    }
    // Only allow ids in our listings folder
    const safe = publicIds.filter((id) => typeof id === 'string' && id.startsWith('qup-market/'));
    await deleteImages(safe);
    res.json({ deleted: safe.length });
  } catch (err) {
    next(err);
  }
}
EOF

cat > "$API/src/controllers/listingController.js" <<'EOF'
// apps/api/src/controllers/listingController.js
import Listing from '../models/Listing.js';
import { deleteImages } from '../config/cloudinary.js';
import { CATEGORIES, CONDITIONS } from '../utils/listingOptions.js';

const EDITABLE = [
  'title',
  'description',
  'priceOre',
  'category',
  'condition',
  'images',
  'city',
  'shipping',
  'pickup',
];

function pick(body) {
  const out = {};
  for (const key of EDITABLE) if (body[key] !== undefined) out[key] = body[key];
  return out;
}

function sanitizeImages(images) {
  if (!Array.isArray(images)) return [];
  return images
    .filter((img) => img && typeof img.url === 'string' && typeof img.publicId === 'string')
    .filter((img) => img.url.startsWith('https://res.cloudinary.com/'))
    .map(({ url, publicId, width, height }) => ({ url, publicId, width, height }));
}

function isOwner(listing, user) {
  return user && listing.seller.toString() === user._id.toString();
}

async function findOwned(req, res) {
  const listing = await Listing.findById(req.params.id);
  if (!listing || listing.status === 'removed') {
    res.status(404).json({ error: 'Listing not found' });
    return null;
  }
  if (!isOwner(listing, req.user)) {
    res.status(403).json({ error: 'Not your listing' });
    return null;
  }
  return listing;
}

// GET /api/listings/options
export function getOptions(_req, res) {
  res.json({ categories: CATEGORIES, conditions: CONDITIONS });
}

// GET /api/listings?q=&category=&condition=&minPrice=&maxPrice=&city=&sort=&page=&limit=
// Prices in the query are in NOK; stored in øre.
export async function listListings(req, res, next) {
  try {
    const { q, category, condition, minPrice, maxPrice, city, sort = 'newest' } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 24));

    const filter = { status: 'active' };
    if (category && CATEGORIES.includes(category)) filter.category = category;
    if (condition && CONDITIONS.includes(condition)) filter.condition = condition;
    if (city) filter.city = new RegExp(`^${String(city).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
    if (minPrice || maxPrice) {
      filter.priceOre = {};
      if (minPrice) filter.priceOre.$gte = Math.round(Number(minPrice) * 100);
      if (maxPrice) filter.priceOre.$lte = Math.round(Number(maxPrice) * 100);
    }

    let projection = {};
    let sortBy = { publishedAt: -1 };
    if (q && String(q).trim()) {
      filter.$text = { $search: String(q).trim() };
      projection = { score: { $meta: 'textScore' } };
      if (sort === 'relevance') sortBy = { score: { $meta: 'textScore' } };
    }
    if (sort === 'price-asc') sortBy = { priceOre: 1 };
    if (sort === 'price-desc') sortBy = { priceOre: -1 };

    const [items, total] = await Promise.all([
      Listing.find(filter, projection)
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('seller', 'name ratingAvg ratingCount')
        .lean({ virtuals: true }),
      Listing.countDocuments(filter),
    ]);

    res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
}

// GET /api/listings/mine
export async function myListings(req, res, next) {
  try {
    const items = await Listing.find({ seller: req.user._id, status: { $ne: 'removed' } })
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ items });
  } catch (err) {
    next(err);
  }
}

// GET /api/listings/:id
export async function getListing(req, res, next) {
  try {
    const listing = await Listing.findById(req.params.id).populate(
      'seller',
      'name ratingAvg ratingCount createdAt'
    );
    if (!listing || listing.status === 'removed') {
      return res.status(404).json({ error: 'Listing not found' });
    }
    const owner = req.user && listing.seller._id.toString() === req.user._id.toString();
    if (listing.status === 'draft' && !owner) {
      return res.status(404).json({ error: 'Listing not found' });
    }
    if (!owner && listing.status === 'active') {
      Listing.updateOne({ _id: listing._id }, { $inc: { views: 1 } }).catch(() => {});
    }
    res.json({ listing, isOwner: Boolean(owner) });
  } catch (err) {
    next(err);
  }
}

// POST /api/listings  -> always created as draft
export async function createListing(req, res, next) {
  try {
    const data = pick(req.body);
    data.images = sanitizeImages(data.images);
    const listing = await Listing.create({ ...data, seller: req.user._id, status: 'draft' });
    res.status(201).json({ listing });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/listings/:id
export async function updateListing(req, res, next) {
  try {
    const listing = await findOwned(req, res);
    if (!listing) return;
    if (['reserved', 'sold'].includes(listing.status)) {
      return res.status(409).json({ error: 'A reserved or sold listing cannot be edited' });
    }

    const data = pick(req.body);
    let removedIds = [];
    if (data.images !== undefined) {
      data.images = sanitizeImages(data.images);
      const keep = new Set(data.images.map((i) => i.publicId));
      removedIds = listing.images.map((i) => i.publicId).filter((id) => !keep.has(id));
    }

    listing.set(data);
    if (listing.status === 'active' && !listing.images.length) {
      return res.status(400).json({ error: 'An active listing needs at least one image' });
    }
    await listing.save();
    if (removedIds.length) deleteImages(removedIds).catch((e) => console.error(e));

    res.json({ listing });
  } catch (err) {
    next(err);
  }
}

// POST /api/listings/:id/publish  -> seller must have finished Stripe onboarding
export async function publishListing(req, res, next) {
  try {
    const listing = await findOwned(req, res);
    if (!listing) return;

    if (!req.user.canSell) {
      return res.status(403).json({
        error: 'Finish seller setup with Stripe before publishing',
        code: 'SELLER_ONBOARDING_REQUIRED',
      });
    }
    if (!listing.images.length) {
      return res.status(400).json({ error: 'Add at least one image before publishing' });
    }
    if (!listing.shipping.offered && !listing.pickup) {
      return res.status(400).json({ error: 'Offer shipping, pickup, or both' });
    }
    if (listing.status !== 'draft') {
      return res.status(409).json({ error: `Listing is already ${listing.status}` });
    }

    listing.status = 'active';
    listing.publishedAt = new Date();
    await listing.save();
    res.json({ listing });
  } catch (err) {
    next(err);
  }
}

// POST /api/listings/:id/unpublish  -> back to draft
export async function unpublishListing(req, res, next) {
  try {
    const listing = await findOwned(req, res);
    if (!listing) return;
    if (listing.status !== 'active') {
      return res.status(409).json({ error: 'Only active listings can be unpublished' });
    }
    listing.status = 'draft';
    await listing.save();
    res.json({ listing });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/listings/:id  -> soft delete + remove photos
export async function deleteListing(req, res, next) {
  try {
    const listing = await findOwned(req, res);
    if (!listing) return;
    if (listing.status === 'reserved') {
      return res.status(409).json({ error: 'Listing has an order in progress' });
    }

    const ids = listing.images.map((i) => i.publicId);
    const wasSold = listing.status === 'sold';
    listing.status = 'removed';
    // Sold listings keep their photos for order history and disputes
    if (!wasSold) listing.images = [];
    await listing.save();
    if (!wasSold && ids.length) deleteImages(ids).catch((e) => console.error(e));

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
EOF

# ---------- routes ----------
cat > "$API/src/routes/uploadRoutes.js" <<'EOF'
// apps/api/src/routes/uploadRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { uploadImages } from '../middleware/upload.js';
import { uploadListingImages, deleteUploadedImages } from '../controllers/uploadController.js';

const router = Router();

router.post('/images', requireAuth, uploadImages, uploadListingImages);
router.delete('/images', requireAuth, deleteUploadedImages);

export default router;
EOF

cat > "$API/src/routes/listingRoutes.js" <<'EOF'
// apps/api/src/routes/listingRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { optionalAuth } from '../middleware/optionalAuth.js';
import {
  getOptions,
  listListings,
  myListings,
  getListing,
  createListing,
  updateListing,
  publishListing,
  unpublishListing,
  deleteListing,
} from '../controllers/listingController.js';

const router = Router();

router.get('/options', getOptions);
router.get('/mine', requireAuth, myListings);
router.get('/', listListings);
router.get('/:id', optionalAuth, getListing);

router.post('/', requireAuth, createListing);
router.patch('/:id', requireAuth, updateListing);
router.post('/:id/publish', requireAuth, publishListing);
router.post('/:id/unpublish', requireAuth, unpublishListing);
router.delete('/:id', requireAuth, deleteListing);

export default router;
EOF

# ---------- app (rewritten with new routes) ----------
cat > "$API/src/app.js" <<'EOF'
// apps/api/src/app.js
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import webhookRoutes from './routes/webhookRoutes.js';
import authRoutes from './routes/authRoutes.js';
import connectRoutes from './routes/connectRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import listingRoutes from './routes/listingRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: [env.clientUrl], credentials: true }));

// Webhooks BEFORE express.json() so they keep the raw body
app.use('/api/webhooks', webhookRoutes);

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'qup-market-api' }));
app.use('/api/auth', authRoutes);
app.use('/api/connect', connectRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/listings', listingRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
EOF

# ---------- install ----------
cd "$API"
npm install cloudinary multer
cd - >/dev/null

echo ""
echo "✅ Step 2 done. Next:"
echo "  1. Fill in the CLOUDINARY_* values in $API/.env"
echo "  2. cd $ROOT && npm run dev:api"
