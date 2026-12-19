// apps/api/src/config/cloudinary.js
import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true,
});

export function uploadBuffer(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: env.cloudinary.folder,
        resource_type: 'image',
        // Cap size and strip EXIF (removes GPS location from phone photos)
        transformation: [{ width: 2000, height: 2000, crop: 'limit', quality: 'auto' }],
        ...options,
      },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });
}

export function deleteImages(publicIds = []) {
  if (!publicIds.length) return Promise.resolve();
  return cloudinary.api.delete_resources(publicIds, { resource_type: 'image' });
}

export default cloudinary;
