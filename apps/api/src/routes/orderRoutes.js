// apps/api/src/routes/orderRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  checkout,
  listOrders,
  getOrder,
  cancelOrder,
  markShipped,
} from '../controllers/orderController.js';
import { confirmReceived, earnings } from '../controllers/payoutController.js';
import { createDispute, sellerCancel } from '../controllers/disputeController.js';
import { getOrderReviewStatus, createReview } from '../controllers/reviewController.js';

const router = Router();

router.post('/checkout', requireAuth, checkout);
router.get('/earnings', requireAuth, earnings);
router.get('/', requireAuth, listOrders);
router.get('/:id', requireAuth, getOrder);
router.post('/:id/cancel', requireAuth, cancelOrder);
router.post('/:id/ship', requireAuth, markShipped);
router.post('/:id/confirm', requireAuth, confirmReceived);
router.post('/:id/dispute', requireAuth, createDispute);
router.post('/:id/seller-cancel', requireAuth, sellerCancel);
router.get('/:id/review', requireAuth, getOrderReviewStatus);
router.post('/:id/review', requireAuth, createReview);

export default router;
