// apps/api/src/routes/connectRoutes.js
import { Router } from 'express';
import { startOnboarding, getStatus, dashboardLink } from '../controllers/connectController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/onboard', requireAuth, startOnboarding);
router.get('/status', requireAuth, getStatus);
router.post('/dashboard', requireAuth, dashboardLink);

export default router;
