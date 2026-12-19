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

const router = Router();

router.post('/checkout', requireAuth, checkout);
router.get('/', requireAuth, listOrders);
router.get('/:id', requireAuth, getOrder);
router.post('/:id/cancel', requireAuth, cancelOrder);
router.post('/:id/ship', requireAuth, markShipped);

export default router;
