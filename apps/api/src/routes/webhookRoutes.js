// apps/api/src/routes/webhookRoutes.js
import express, { Router } from 'express';
import { connectWebhook } from '../controllers/connectController.js';
import { paymentWebhook } from '../controllers/paymentWebhookController.js';

const router = Router();
const raw = express.raw({ type: 'application/json' });

// Stripe needs the raw body to verify the signature
router.post('/stripe', raw, paymentWebhook);
router.post('/stripe-connect', raw, connectWebhook);

export default router;
