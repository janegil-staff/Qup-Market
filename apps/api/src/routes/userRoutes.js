// apps/api/src/routes/userRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getPublicProfile, savePushToken, removePushToken, deleteMe } from '../controllers/userController.js';
import { listUserReviews } from '../controllers/reviewController.js';

const router = Router();

router.delete('/me', requireAuth, deleteMe);
router.post('/me/push-token', requireAuth, savePushToken);
router.delete('/me/push-token', requireAuth, removePushToken);
router.get('/:id', getPublicProfile);
router.get('/:id/reviews', listUserReviews);

export default router;
