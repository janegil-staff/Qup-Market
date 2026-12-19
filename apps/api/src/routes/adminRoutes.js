// apps/api/src/routes/adminRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { listDisputes, adminResolve } from '../controllers/adminDisputeController.js';
import { adminHideReview } from '../controllers/reviewController.js';

const router = Router();

router.use(requireAuth, requireAdmin);
router.get('/disputes', listDisputes);
router.post('/disputes/:id/resolve', adminResolve);
router.delete('/reviews/:id', adminHideReview);

export default router;
