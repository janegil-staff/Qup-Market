// apps/api/src/controllers/reportController.js
import Listing from '../models/Listing.js';
import Report, { REPORT_REASONS } from '../models/Report.js';
import User from '../models/User.js';
import { hideListings } from '../services/accountService.js';
import { deleteImages } from '../config/cloudinary.js';
import { isAdmin, isStaff } from '../middleware/requireAdmin.js';

// POST /api/listings/:id/report  { reason, text? }
export async function reportListing(req, res, next) {
  try {
    const { reason, text } = req.body || {};
    if (!REPORT_REASONS.includes(reason)) return res.status(400).json({ error: 'Choose a reason' });

    const listing = await Listing.findById(req.params.id);
    if (!listing || listing.status === 'removed') return res.status(404).json({ error: 'Listing not found' });
    if (listing.seller.toString() === req.user._id.toString()) {
      return res.status(400).json({ error: "You can't report your own listing" });
    }

    await Report.create({
      listing: listing._id,
      seller: listing.seller,
      reporter: req.user._id,
      reason,
      text: String(text || '').slice(0, 1000),
    });
    res.status(201).json({ ok: true });
  } catch (err) {
    if (err.code === 11000) return res.json({ ok: true, already: true }); // already reported – fine
    next(err);
  }
}

// GET /api/admin/reports?status=open|resolved
export async function listReports(req, res, next) {
  try {
    const status = req.query.status === 'resolved' ? 'resolved' : 'open';
    const items = await Report.find({ status })
      .sort({ createdAt: status === 'open' ? 1 : -1 })
      .limit(200)
      .populate('listing', 'title priceOre images status')
      .populate('seller', 'name email blockedAt')
      .populate('reporter', 'name email');
    res.json({ items });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/reports/:id/resolve  { action: 'dismiss'|'remove_listing'|'block_seller', note? }
export async function resolveReport(req, res, next) {
  try {
    const { action, note } = req.body || {};
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });
    if (report.status === 'resolved') return res.status(409).json({ error: 'Already resolved' });

    let outcome;
    if (action === 'dismiss') {
      outcome = 'dismissed';
    } else if (action === 'remove_listing') {
      const listing = await Listing.findById(report.listing);
      if (listing && ['draft', 'active'].includes(listing.status)) {
        const ids = listing.images.map((i) => i.publicId);
        listing.status = 'removed';
        listing.images = [];
        await listing.save();
        if (ids.length) deleteImages(ids).catch(() => {});
      } else if (listing?.status === 'reserved') {
        return res.status(409).json({ error: 'Someone is paying for this listing right now. Try again in 30 minutes.' });
      }
      outcome = 'listing_removed';
    } else if (action === 'block_seller') {
      await checkCanBlock(req.user, report.seller);
      await blockUserById(report.seller, note || `Report ${report._id}`);
      outcome = 'seller_blocked';
    } else {
      return res.status(400).json({ error: 'Unknown action' });
    }

    // Close every open report about the same listing with the same outcome
    await Report.updateMany(
      { listing: report.listing, status: 'open' },
      { $set: { status: 'resolved', action: outcome, note: String(note || '').slice(0, 500), resolvedAt: new Date() } }
    );
    res.json({ ok: true, action: outcome });
  } catch (err) {
    next(err);
  }
}

// Moderators can't block staff, nobody can block themselves
async function checkCanBlock(actor, userId) {
  if (actor._id.toString() === userId.toString()) {
    const err = new Error("You can't block yourself");
    err.status = 400;
    err.expose = true;
    throw err;
  }
  const target = await User.findById(userId);
  if (target && isStaff(target) && !isAdmin(actor)) {
    const err = new Error('Only admins can block admins and moderators');
    err.status = 403;
    err.expose = true;
    throw err;
  }
}

async function blockUserById(userId, reason) {
  await User.updateOne({ _id: userId }, { $set: { blockedAt: new Date(), blockedReason: String(reason).slice(0, 300), pushTokens: [] } });
  await hideListings(userId, 'hide');
}

// POST /api/admin/users/:id/block  { reason }
export async function blockUser(req, res, next) {
  try {
    await checkCanBlock(req.user, req.params.id);
    await blockUserById(req.params.id, req.body?.reason || 'Blocked by admin');
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

// POST /api/admin/users/:id/unblock
export async function unblockUser(req, res, next) {
  try {
    await User.updateOne({ _id: req.params.id }, { $unset: { blockedAt: 1, blockedReason: 1 } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
