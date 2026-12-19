// apps/api/src/controllers/configController.js
import { env } from '../config/env.js';

// GET /api/config  (public) – what the website and app need to show prices correctly
export function getConfig(_req, res) {
  res.set('Cache-Control', 'public, max-age=300');
  res.json({
    stripeMode: env.stripeMode,
    currency: 'nok',
    fees: {
      buyerPercent: env.fees.buyerPercent,
      buyerFixedOre: env.fees.buyerFixedOre,
      sellerPercent: env.fees.sellerPercent,
    },
    orders: {
      paymentWindowMinutes: env.orders.paymentWindowMinutes,
      autoReleaseDays: env.orders.autoReleaseDays,
    },
  });
}
