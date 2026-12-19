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

if (!process.env.STRIPE_SECRET_KEY.startsWith('sk_test_')) {
  console.warn('⚠️  STRIPE_SECRET_KEY is not a test key. Qup Market should run in test mode.');
}

export const env = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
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
    // Buyer may report "not received" if a paid order isn't shipped after this many days
    notShippedDays: Number(process.env.NOT_SHIPPED_DAYS ?? 5),
    // Seller has this many days to answer a dispute (shown to both sides)
    sellerResponseDays: Number(process.env.SELLER_RESPONSE_DAYS ?? 3),
  },
  // Comma-separated emails that can resolve disputes
  adminEmails: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
};
