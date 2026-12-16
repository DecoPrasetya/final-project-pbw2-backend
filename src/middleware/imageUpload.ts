import multer from 'multer';
import { AppError } from '../utils/AppError';

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new AppError(400, 'Format gambar harus JPEG, PNG, WebP, atau GIF.'));
      return;
    }
    callback(null, true);
  },
});
