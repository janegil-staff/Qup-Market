// apps/api/src/controllers/authController.js
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { layout, sendEmail } from '../services/email.js';
import { isAdmin, isStaff, roleOf } from '../middleware/requireAdmin.js';

// The user as the website and app see it (role flags drive the admin menu)
function publicUser(user) {
  return { ...user.toJSON(), role: roleOf(user), isAdmin: isAdmin(user), isStaff: isStaff(user) };
}

const RESET_MINUTES = 60;
const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');

function signToken(user) {
  return jwt.sign({ sub: user._id.toString() }, env.jwtSecret, { expiresIn: '30d' });
}

export async function register(req, res, next) {
  try {
    const { name, email, password, country } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }
    const user = await User.create({ name, email, password, country });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || '').toLowerCase().trim(), deletedAt: null }).select('+password');
    if (!user || !(await user.checkPassword(password || ''))) {
      return res.status(401).json({ error: 'Wrong email or password' });
    }
    if (user.blockedAt) {
      return res.status(403).json({ error: 'This account has been blocked. Contact support.', code: 'ACCOUNT_BLOCKED' });
    }
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}

// POST /api/auth/forgot-password  { email }
// Always answers the same, so nobody can check which emails have accounts.
export async function forgotPassword(req, res, next) {
  try {
    const email = String(req.body?.email || '').toLowerCase().trim();
    const user = email ? await User.findOne({ email, deletedAt: null, blockedAt: null }) : null;

    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      user.passwordResetHash = hashToken(token);
      user.passwordResetExpires = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
      await user.save();

      const url = `${env.clientUrl}/reset-password?token=${token}`;
      await sendEmail({
        to: user.email,
        subject: 'Reset your Qup Market password',
        html: layout({
          heading: 'Reset your password',
          paragraphs: [
            `Hi ${user.name.replace(/[<>&]/g, '')},`,
            `Someone asked to reset the password for your Qup Market account. The link works for ${RESET_MINUTES} minutes.`,
          ],
          button: { label: 'Choose a new password', url },
          footnote: "If you didn't ask for this, ignore this email. Your password stays the same.",
        }),
        text: `Reset your Qup Market password (valid for ${RESET_MINUTES} minutes): ${url}\n\nIf you didn't ask for this, ignore this email.`,
      });
    }

    res.json({ ok: true, message: 'If there is an account with that email, we have sent a reset link.' });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/reset-password  { token, password }
export async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body || {};
    if (!token || typeof token !== 'string') return res.status(400).json({ error: 'The reset link is incomplete' });
    if (!password || String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const user = await User.findOne({
      passwordResetHash: hashToken(token),
      passwordResetExpires: { $gt: new Date() },
      deletedAt: null,
    }).select('+passwordResetHash +passwordResetExpires');
    if (!user) {
      return res.status(400).json({ error: 'This reset link has expired or was already used. Ask for a new one.' });
    }

    user.password = password; // hashed by the model; also logs out all other devices
    user.passwordResetHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}
