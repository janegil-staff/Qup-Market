// apps/api/src/config/env.js
import 'dotenv/config';

const required = [
  'MONGODB_URI',
  'JWT_SECRET',
  'STRIPE_SECRET_KEY',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing env var: ${key}`);
}

const isProd = process.env.NODE_ENV === 'production';

if (!process.env.STRIPE_SECRET_KEY.startsWith('sk_test_')) {
  console.warn('⚠️  STRIPE_SECRET_KEY is not a test key. Qup Market is meant to run in test mode.');
}
if (isProd && (!process.env.STRIPE_WEBHOOK_SECRET || !process.env.STRIPE_CONNECT_WEBHOOK_SECRET)) {
  throw new Error('Both STRIPE_WEBHOOK_SECRET and STRIPE_CONNECT_WEBHOOK_SECRET are required in production');
}
if (isProd && process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production');
}

const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';

export const env = {
  isProd,
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  // Main website (used for Stripe onboarding return links)
  clientUrl,
  // Every website origin allowed to call the API (comma-separated)
  clientUrls: (process.env.CLIENT_URLS || clientUrl)
    .split(',')
    .map((u) => u.trim().replace(/\/$/, ''))
    .filter(Boolean),
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  stripeConnectWebhookSecret: process.env.STRIPE_CONNECT_WEBHOOK_SECRET,
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: process.env.CLOUDINARY_FOLDER || 'qup-market/listings',
  },
  orders: {
    platformFeePercent: Number(process.env.PLATFORM_FEE_PERCENT ?? 5),
    paymentWindowMinutes: Number(process.env.PAYMENT_WINDOW_MINUTES ?? 30),
    autoReleaseDays: Number(process.env.AUTO_RELEASE_DAYS ?? 7),
    notShippedDays: Number(process.env.NOT_SHIPPED_DAYS ?? 5),
    sellerResponseDays: Number(process.env.SELLER_RESPONSE_DAYS ?? 3),
  },
  adminEmails: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
};
