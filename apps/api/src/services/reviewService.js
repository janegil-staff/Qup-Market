// apps/api/src/services/reviewService.js
import mongoose from 'mongoose';
import Review from '../models/Review.js';
import User from '../models/User.js';

export const REVIEW_WINDOW_DAYS = Number(process.env.REVIEW_WINDOW_DAYS ?? 14);

// Recalculate a user's rating from visible, non-hidden reviews
export async function recalcRating(userId) {
  const [row] = await Review.aggregate([
    {
      $match: {
        reviewee: new mongoose.Types.ObjectId(userId),
        visible: true,
        hidden: false,
      },
    },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await User.updateOne(
    { _id: userId },
    {
      $set: {
        ratingAvg: row ? Math.round(row.avg * 10) / 10 : 0,
        ratingCount: row?.count || 0,
      },
    }
  );
}

async function reveal(reviews) {
  const now = new Date();
  const ids = reviews.map((r) => r._id);
  if (!ids.length) return;
  await Review.updateMany({ _id: { $in: ids }, visible: false }, { $set: { visible: true, visibleAt: now } });
  const people = [...new Set(reviews.map((r) => r.reviewee.toString()))];
  await Promise.all(people.map(recalcRating));
}

// When the second side reviews, show both at once
export async function revealIfBothDone(orderId) {
  const both = await Review.find({ order: orderId });
  if (both.length >= 2) await reveal(both.filter((r) => !r.visible));
}

// Job: show single reviews once the window has closed
export async function revealDueReviews() {
  const due = await Review.find({ visible: false, revealAt: { $lte: new Date() } }).limit(200);
  await reveal(due);
  return due.length;
}
