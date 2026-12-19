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
