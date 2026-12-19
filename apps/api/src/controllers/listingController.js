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
    if (req.user.isSeed) {
      return res.status(403).json({ error: 'Demo accounts can’t publish listings or pay. Create your own account to try it.', code: 'DEMO_ACCOUNT' });
    }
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
    if (req.user.isSeed) {
      return res.status(403).json({ error: 'Demo accounts can’t publish listings or pay. Create your own account to try it.', code: 'DEMO_ACCOUNT' });
    }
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
