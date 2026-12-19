// apps/api/src/controllers/reviewController.js
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import {
  REVIEW_WINDOW_DAYS,
  revealIfBothDone,
  recalcRating,
} from '../services/reviewService.js';

const DAY = 24 * 60 * 60 * 1000;

function windowEnd(order) {
  const base = order.completedAt || order.updatedAt;
  return new Date(base.getTime() + REVIEW_WINDOW_DAYS * DAY);
}

// Partial refunds end as "completed"; full refunds can't be reviewed
function reviewable(order) {
  return order.status === 'completed';
}

// GET /api/orders/:id/review  -> what I can do + what I can see
export async function getOrderReviewStatus(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    const role = order?.roleOf(req.user);
    if (!role) return res.status(404).json({ error: 'Order not found' });

    const reviews = await Review.find({ order: order._id });
    const mine = reviews.find((r) => r.reviewer.toString() === req.user._id.toString()) || null;
    const theirs = reviews.find((r) => r.reviewer.toString() !== req.user._id.toString()) || null;
    const closesAt = reviewable(order) ? windowEnd(order) : null;

    res.json({
      role,
      canReview: Boolean(reviewable(order) && !mine && closesAt > new Date()),
      closesAt,
      myReview: mine,
      // Blind: only shown once visible
      theirReview: theirs?.visible && !theirs.hidden ? theirs : null,
      theyHaveReviewed: Boolean(theirs),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/orders/:id/review  { rating: 1-5, text? }
export async function createReview(req, res, next) {
  try {
    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be a whole number from 1 to 5' });
    }

    const order = await Order.findById(req.params.id);
    const role = order?.roleOf(req.user);
    if (!role) return res.status(404).json({ error: 'Order not found' });
    if (!reviewable(order)) {
      return res.status(409).json({ error: 'You can review once the order is completed' });
    }
    const closesAt = windowEnd(order);
    if (closesAt < new Date()) {
      return res.status(409).json({ error: 'The review period for this order has ended' });
    }

    const review = await Review.create({
      order: order._id,
      reviewer: req.user._id,
      reviewee: role === 'buyer' ? order.seller : order.buyer,
      role,
      rating,
      text: String(req.body.text || '').trim(),
      revealAt: closesAt,
      snapshot: { title: order.snapshot?.title, imageUrl: order.snapshot?.imageUrl },
    });

    order.log('reviewed', role, `${rating}/5`);
    await order.save();
    await revealIfBothDone(order._id);

    res.status(201).json({ review: await Review.findById(review._id) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'You already reviewed this order' });
    next(err);
  }
}

// POST /api/reviews/:id/reply  { text }  (the person who was reviewed, once)
export async function replyToReview(req, res, next) {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Write a reply' });

    const review = await Review.findById(req.params.id);
    if (!review || review.reviewee.toString() !== req.user._id.toString()) {
      return res.status(404).json({ error: 'Review not found' });
    }
    if (!review.visible) return res.status(409).json({ error: 'Review is not visible yet' });
    if (review.reply?.text) return res.status(409).json({ error: 'You already replied' });

    review.reply = { text, at: new Date() };
    await review.save();
    res.json({ review });
  } catch (err) {
    next(err);
  }
}

// GET /api/users/:id/reviews?as=seller|buyer&page=
export async function listUserReviews(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'User not found' });
    }
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 20;
    const filter = { reviewee: req.params.id, visible: true, hidden: false };
    // "as seller" = reviews written by buyers
    if (req.query.as === 'seller') filter.role = 'buyer';
    if (req.query.as === 'buyer') filter.role = 'seller';

    const [items, total, breakdown] = await Promise.all([
      Review.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('reviewer', 'name'),
      Review.countDocuments(filter),
      Review.aggregate([
        { $match: { ...filter, reviewee: new mongoose.Types.ObjectId(req.params.id) } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
    ]);

    const stars = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const b of breakdown) stars[b._id] = b.count;

    res.json({ items, total, page, pages: Math.ceil(total / limit), stars });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admin/reviews/:id  { reason }  (hide, keeps the record)
export async function adminHideReview(req, res, next) {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ error: 'Review not found' });
    review.hidden = true;
    review.hiddenReason = String(req.body?.reason || 'Removed by admin').slice(0, 300);
    await review.save();
    await recalcRating(review.reviewee);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
