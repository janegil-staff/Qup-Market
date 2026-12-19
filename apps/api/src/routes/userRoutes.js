// apps/api/src/routes/userRoutes.js
import { Router } from 'express';
import { getPublicProfile } from '../controllers/userController.js';
import { listUserReviews } from '../controllers/reviewController.js';

const router = Router();

router.get('/:id', getPublicProfile);
router.get('/:id/reviews', listUserReviews);

export default router;
