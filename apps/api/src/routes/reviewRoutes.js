// apps/api/src/routes/reviewRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { replyToReview } from '../controllers/reviewController.js';

const router = Router();

router.post('/:id/reply', requireAuth, replyToReview);

export default router;
