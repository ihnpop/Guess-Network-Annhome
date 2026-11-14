'use strict';

const logger = require('../utils/logger');
const { AppError } = require('../utils/errors');

function notFoundHandler(req, res, next) {
  if (req.path.startsWith('/api/')) {
    return next(new AppError(`Không tìm thấy đường dẫn API: ${req.originalUrl}`, 404, 'NOT_FOUND'));
  }
  return res.status(404).send('404 - Không tìm thấy trang');
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || (err.type === 'entity.too.large' ? 413 : 500);
  const code = err.code || 'INTERNAL_ERROR';
  const message =
    statusCode === 413
      ? 'Dữ liệu gửi lên vượt quá giới hạn cho phép'
      : err.message || 'Lỗi máy chủ nội bộ';

  if (statusCode >= 500) {
    logger.error('Unhandled request error', {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      error: err.message,
      stack: err.stack
    });
  } else {
    logger.warn('Client request error', {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      code,
      error: message
    });
  }

  return res.status(statusCode).json({
    error: message,
    code
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};

