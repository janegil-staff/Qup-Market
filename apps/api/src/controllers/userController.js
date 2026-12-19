// apps/api/src/controllers/userController.js
import mongoose from 'mongoose';
import User from '../models/User.js';
import Listing from '../models/Listing.js';
import Order from '../models/Order.js';

// GET /api/users/:id  (public profile)
export async function getPublicProfile(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = await User.findById(req.params.id).select('name ratingAvg ratingCount createdAt');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const [activeListings, soldCount] = await Promise.all([
      Listing.find({ seller: user._id, status: 'active' })
        .sort({ publishedAt: -1 })
        .limit(24)
        .select('title priceOre images city condition publishedAt'),
      Order.countDocuments({ seller: user._id, status: 'completed' }),
    ]);

    res.json({
      user: {
        id: user._id,
        name: user.name,
        ratingAvg: user.ratingAvg,
        ratingCount: user.ratingCount,
        memberSince: user.createdAt,
        soldCount,
      },
      activeListings,
    });
  } catch (err) {
    next(err);
  }
}
