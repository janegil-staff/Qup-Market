// apps/api/src/services/accountService.js
import crypto from 'node:crypto';
import Listing from '../models/Listing.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import { stripe } from '../config/stripe.js';
import { deleteImages } from '../config/cloudinary.js';

const ACTIVE = ['pending_payment', 'paid', 'shipped', 'disputed'];

export async function activeOrderCount(userId) {
  return Order.countDocuments({ $or: [{ buyer: userId }, { seller: userId }], status: { $in: ACTIVE } });
}

// Take a user's listings off the market. Removed = gone for good, draft = can come back.
export async function hideListings(userId, mode) {
  const listings = await Listing.find({ seller: userId, status: { $in: ['draft', 'active'] } });
  for (const l of listings) {
    if (mode === 'remove') {
      const ids = l.images.map((i) => i.publicId);
      l.status = 'removed';
      l.images = [];
      await l.save();
      if (ids.length) deleteImages(ids).catch(() => {});
    } else if (l.status === 'active') {
      l.status = 'draft';
      await l.save();
    }
  }
  return listings.length;
}

/**
 * Delete an account: anonymise the user, remove listings and photos, close the Stripe account.
 * Orders and payments are kept (Bookkeeping Act), now pointing at "Deleted user".
 */
export async function deleteAccount(user) {
  await hideListings(user._id, 'remove');

  if (user.stripe?.accountId) {
    try {
      await stripe.accounts.del(user.stripe.accountId);
    } catch (err) {
      // E.g. money still on the account – Stripe keeps it until paid out
      console.error(`Could not delete Stripe account ${user.stripe.accountId}: ${err.message}`);
    }
  }

  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        name: 'Deleted user',
        email: `deleted-${user._id}@deleted.invalid`,
        password: crypto.randomBytes(32).toString('hex'), // never usable (not a bcrypt hash)
        deletedAt: new Date(),
        passwordChangedAt: new Date(),
        pushTokens: [],
      },
      $unset: { passwordResetHash: 1, passwordResetExpires: 1 },
    }
  );
}
