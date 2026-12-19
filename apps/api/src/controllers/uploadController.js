// apps/api/src/controllers/uploadController.js
import { uploadBuffer, deleteImages } from '../config/cloudinary.js';

// POST /api/uploads/images  (multipart, field "images")
// Returns [{ url, publicId, width, height }] to put on a listing.
export async function uploadListingImages(req, res, next) {
  try {
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ error: 'No images sent' });

    const results = await Promise.all(
      files.map((f) =>
        uploadBuffer(f.buffer, {
          context: { uploadedBy: req.user._id.toString() },
        })
      )
    );

    res.status(201).json({
      images: results.map((r) => ({
        url: r.secure_url,
        publicId: r.public_id,
        width: r.width,
        height: r.height,
      })),
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/uploads/images  { publicIds: [] }
// For images uploaded but never saved on a listing (user removed them in the form).
export async function deleteUploadedImages(req, res, next) {
  try {
    const { publicIds = [] } = req.body;
    if (!Array.isArray(publicIds) || !publicIds.length) {
      return res.status(400).json({ error: 'publicIds required' });
    }
    // Only allow ids in our listings folder
    const safe = publicIds.filter((id) => typeof id === 'string' && id.startsWith('qup-market/'));
    await deleteImages(safe);
    res.json({ deleted: safe.length });
  } catch (err) {
    next(err);
  }
}
