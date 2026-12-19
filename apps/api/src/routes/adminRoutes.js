// apps/api/src/routes/adminRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin, requireStaff } from '../middleware/requireAdmin.js';
import { listDisputes, adminResolve } from '../controllers/adminDisputeController.js';
import { adminHideReview } from '../controllers/reviewController.js';
import { listReports, resolveReport, blockUser, unblockUser } from '../controllers/reportController.js';
import { overview, listOrders, listUsers, getUser, listListings, removeListing, setRole } from '../controllers/adminController.js';
import { getSeed, postSeed, deleteSeed } from '../controllers/seedController.js';

const router = Router();

// Moderators and admins; role changes are admins only
router.use(requireAuth, requireStaff);

router.get('/overview', overview);
router.get('/orders', listOrders);
router.get('/users', listUsers);
router.get('/users/:id', getUser);
router.post('/users/:id/block', blockUser);
router.post('/users/:id/unblock', unblockUser);
router.patch('/users/:id/role', requireAdmin, setRole);
router.get('/listings', listListings);
router.post('/listings/:id/remove', removeListing);
router.get('/disputes', listDisputes);
router.post('/disputes/:id/resolve', adminResolve);
router.get('/reports', listReports);
router.post('/reports/:id/resolve', resolveReport);
router.delete('/reviews/:id', adminHideReview);

// Demo data – admins only
router.get('/seed', requireAdmin, getSeed);
router.post('/seed', requireAdmin, postSeed);
router.delete('/seed', requireAdmin, deleteSeed);

export default router;
