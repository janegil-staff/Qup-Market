// apps/api/src/controllers/userController.js
import mongoose from 'mongoose';
import User from '../models/User.js';
import Listing from '../models/Listing.js';
import Order from '../models/Order.js';
import { activeOrderCount, deleteAccount } from '../services/accountService.js';

// GET /api/users/:id  (public profile)
export async function getPublicProfile(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = await User.findById(req.params.id).select('name ratingAvg ratingCount createdAt deletedAt blockedAt');
    if (!user || user.deletedAt || user.blockedAt) return res.status(404).json({ error: 'User not found' });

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

const EXPO_TOKEN = /^Expo(nent)?PushToken\[[^\]]+\]$/;

// POST /api/users/me/push-token  { token }
export async function savePushToken(req, res, next) {
  try {
    const { token } = req.body || {};
    if (!EXPO_TOKEN.test(String(token || ''))) return res.status(400).json({ error: 'Invalid push token' });
    // One device belongs to one account at a time
    await User.updateMany({ pushTokens: token }, { $pull: { pushTokens: token } });
    await User.updateOne({ _id: req.user._id }, { $addToSet: { pushTokens: token } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/users/me/push-token  { token }  (on log out)
export async function removePushToken(req, res, next) {
  try {
    const { token } = req.body || {};
    await User.updateOne({ _id: req.user._id }, { $pull: { pushTokens: token } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/users/me  { password }
export async function deleteMe(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.checkPassword(String(req.body?.password || '')))) {
      return res.status(401).json({ error: 'Wrong password' });
    }
    const active = await activeOrderCount(user._id);
    if (active > 0) {
      return res.status(409).json({
        error: `You have ${active} order${active === 1 ? '' : 's'} in progress. Finish or cancel ${active === 1 ? 'it' : 'them'} first.`,
        code: 'ACTIVE_ORDERS',
      });
    }
    await deleteAccount(user);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
