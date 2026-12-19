// apps/api/src/routes/uploadRoutes.js
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { uploadImages } from '../middleware/upload.js';
import { uploadListingImages, deleteUploadedImages } from '../controllers/uploadController.js';

const router = Router();

router.post('/images', requireAuth, uploadImages, uploadListingImages);
router.delete('/images', requireAuth, deleteUploadedImages);

export default router;
