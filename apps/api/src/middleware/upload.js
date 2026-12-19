// apps/api/src/middleware/upload.js
import multer from 'multer';
import { MAX_IMAGES } from '../utils/listingOptions.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

export const uploadImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: MAX_IMAGES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    const err = new Error('Only JPG, PNG, WEBP or HEIC images are allowed');
    err.status = 400;
    err.expose = true;
    cb(err);
  },
}).array('images', MAX_IMAGES);
