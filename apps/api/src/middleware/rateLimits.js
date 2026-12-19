// apps/api/src/middleware/rateLimits.js
import { rateLimit } from 'express-rate-limit';

const limiter = (windowMinutes, limit, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: message },
  });

// Per IP address (DigitalOcean's proxy is trusted in app.js)
export const loginLimiter = limiter(15, 10, 'Too many login attempts. Try again in 15 minutes.');
export const registerLimiter = limiter(60, 5, 'Too many new accounts from this network. Try again later.');
export const passwordResetLimiter = limiter(60, 5, 'Too many password reset requests. Try again in an hour.');
export const reportLimiter = limiter(60, 20, 'Too many reports. Try again later.');
export const apiLimiter = limiter(1, 300, 'Too many requests. Slow down a little.');
