// apps/api/src/routes/listingRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { optionalAuth } from '../middleware/optionalAuth.js';
import {
  getOptions,
  listListings,
  myListings,
  getListing,
  createListing,
  updateListing,
  publishListing,
  unpublishListing,
  deleteListing,
} from '../controllers/listingController.js';
import { reportListing } from '../controllers/reportController.js';
import { reportLimiter } from '../middleware/rateLimits.js';

const router = Router();

router.get('/options', getOptions);
router.get('/mine', requireAuth, myListings);
router.get('/', listListings);
router.get('/:id', optionalAuth, getListing);

router.post('/', requireAuth, createListing);
router.patch('/:id', requireAuth, updateListing);
router.post('/:id/publish', requireAuth, publishListing);
router.post('/:id/unpublish', requireAuth, unpublishListing);
router.delete('/:id', requireAuth, deleteListing);
router.post('/:id/report', requireAuth, reportLimiter, reportListing);

export default router;
