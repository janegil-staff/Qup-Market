// apps/api/src/routes/disputeRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getReasons,
  listMyDisputes,
  getDispute,
  addMessage,
  withdrawDispute,
  sellerAcceptRefund,
} from '../controllers/disputeController.js';

const router = Router();

router.get('/reasons', getReasons);
router.get('/', requireAuth, listMyDisputes);
router.get('/:id', requireAuth, getDispute);
router.post('/:id/messages', requireAuth, addMessage);
router.post('/:id/withdraw', requireAuth, withdrawDispute);
router.post('/:id/accept-refund', requireAuth, sellerAcceptRefund);

export default router;
