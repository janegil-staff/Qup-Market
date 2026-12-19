// apps/api/src/routes/webhookRoutes.js
import express, { Router } from 'express';
import { connectWebhook } from '../controllers/connectController.js';

const router = Router();

// Stripe needs the raw body to verify the signature
router.post('/stripe-connect', express.raw({ type: 'application/json' }), connectWebhook);

export default router;
