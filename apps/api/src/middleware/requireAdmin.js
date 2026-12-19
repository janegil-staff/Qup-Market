// apps/api/src/middleware/requireAdmin.js
import { env } from '../config/env.js';

export const ROLES = ['user', 'moderator', 'admin'];

// Emails in ADMIN_EMAILS are always admin – a safety net so you can't lock yourself out
export function roleOf(user) {
  if (!user) return 'user';
  if (env.adminEmails.includes(String(user.email).toLowerCase())) return 'admin';
  return user.role || 'user';
}

export function isAdmin(user) {
  return roleOf(user) === 'admin';
}

// Moderators and admins: the admin dashboard
export function isStaff(user) {
  return ['moderator', 'admin'].includes(roleOf(user));
}

export function isForcedAdmin(user) {
  return Boolean(user && env.adminEmails.includes(String(user.email).toLowerCase()));
}

// Use after requireAuth
export function requireStaff(req, res, next) {
  if (!isStaff(req.user)) return res.status(403).json({ error: 'Admins and moderators only' });
  next();
}

export function requireAdmin(req, res, next) {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'Admins only' });
  next();
}
