// apps/api/src/middleware/auth.js
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Not signed in' });

    const { sub, iat } = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(sub);
    if (!user || user.deletedAt) return res.status(401).json({ error: 'User not found' });

    // Logged out everywhere when the password changes
    if (user.passwordChangedAt && iat * 1000 < user.passwordChangedAt.getTime()) {
      return res.status(401).json({ error: 'Your password was changed. Log in again.' });
    }
    if (user.blockedAt) {
      return res.status(403).json({ error: 'This account has been blocked. Contact support.', code: 'ACCOUNT_BLOCKED' });
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}
