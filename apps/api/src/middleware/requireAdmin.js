// apps/api/src/middleware/requireAdmin.js
import { env } from '../config/env.js';

export function isAdmin(user) {
  return Boolean(user && env.adminEmails.includes(user.email.toLowerCase()));
}

// Use after requireAuth
export function requireAdmin(req, res, next) {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Admins only' });
  next();
}
