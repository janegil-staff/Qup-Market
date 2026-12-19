// apps/api/src/routes/adminRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { listDisputes, adminResolve } from '../controllers/adminDisputeController.js';

const router = Router();

router.use(requireAuth, requireAdmin);
router.get('/disputes', listDisputes);
router.post('/disputes/:id/resolve', adminResolve);

export default router;
