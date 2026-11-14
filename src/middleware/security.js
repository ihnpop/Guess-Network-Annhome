'use strict';

const env = require('../config/env');
const { AppError } = require('../utils/errors');

/**
 * Sets defensive HTTP headers suitable for an offline/LAN captive portal.
 */
function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  next();
}

/**
 * Lightweight in-memory sliding window rate limiter for admin write APIs.
 */
function createRateLimiter({ windowMs = env.RATE_LIMIT_WINDOW_MS, max = env.RATE_LIMIT_MAX_WRITE } = {}) {
  const hits = new Map();

  // Periodic cleanup to prevent memory leaks
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of hits.entries()) {
      if (now - record.start > windowMs) hits.delete(ip);
    }
  }, windowMs);
  timer.unref?.();

  return function rateLimiter(req, res, next) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(ip);

    if (!record || now - record.start > windowMs) {
      hits.set(ip, { start: now, count: 1 });
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      return next(
        new AppError('Quá nhiều yêu cầu trong thời gian ngắn, vui lòng thử lại sau.', 429, 'RATE_LIMITED')
      );
    }

    return next();
  };
}

module.exports = {
  securityHeaders,
  createRateLimiter
};

