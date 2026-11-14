'use strict';

const multer = require('multer');
const path = require('path');
const env = require('../config/env');
const { AppError } = require('../utils/errors');

// SVG intentionally excluded from uploads to prevent Stored XSS via embedded <script> tags
const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const ALLOWED_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, env.UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `img_${Date.now()}_${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, safeName);
  }
});

const uploader = multer({
  storage,
  limits: { fileSize: env.MAX_UPLOAD_BYTES },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const valid = ALLOWED_EXTENSIONS.has(ext) && ALLOWED_MIMES.has(file.mimetype);
    if (!valid) {
      return cb(new AppError('Chỉ chấp nhận file ảnh (PNG, JPG, WEBP, GIF)', 400, 'INVALID_FILE_TYPE'), false);
    }
    return cb(null, true);
  }
});

function uploadSingleImage(req, res, next) {
  uploader.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError('Ảnh vượt quá dung lượng tối đa 5MB', 400, 'FILE_TOO_LARGE'));
    }
    if (err instanceof AppError) return next(err);
    return next(new AppError(err.message || 'Lỗi tải ảnh lên', 400, 'UPLOAD_ERROR'));
  });
}

module.exports = { uploadSingleImage };

