'use strict';

const crypto = require('crypto');
const env = require('../config/env');

/**
 * Constant-time string comparison to prevent timing attacks on credentials and API keys.
 */
function safeEqual(a, b) {
  const bufA = Buffer.from(String(a), 'utf-8');
  const bufB = Buffer.from(String(b), 'utf-8');
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Authenticates admin requests via either:
 * 1. X-API-Key header or Bearer token matching env.API_KEY (from .env)
 * 2. HTTP Basic Authentication matching env.ADMIN_USER & env.ADMIN_PASS (from .env)
 */
function requireAdmin(req, res, next) {
  // 1. Check X-API-Key header or ?key= query param (convenient for MikroTik /tool fetch)
  const apiKeyHeader = req.headers['x-api-key'] || (req.query && req.query.key);
  if (apiKeyHeader && safeEqual(apiKeyHeader, env.API_KEY)) {
    return next();
  }

  // 2. Check Authorization header (Basic or Bearer API_KEY)
  const header = req.headers.authorization || '';
  const [scheme, encoded] = header.split(' ');

  if (scheme === 'Bearer' && encoded && safeEqual(encoded, env.API_KEY)) {
    return next();
  }

  if (scheme === 'Basic' && encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString('utf-8');
    const sepIndex = decoded.indexOf(':');
    if (sepIndex !== -1) {
      const user = decoded.slice(0, sepIndex);
      const pass = decoded.slice(sepIndex + 1);

      const userOk = safeEqual(user, env.ADMIN_USER);
      const passOk = safeEqual(pass, env.ADMIN_PASS);

      if (userOk && passOk) {
        return next();
      }
    }
  }

  res.set('WWW-Authenticate', 'Basic realm="Portal Studio", charset="UTF-8"');
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({
      error: 'Yêu cầu đăng nhập quản trị hoặc API Key hợp lệ',
      code: 'UNAUTHORIZED'
    });
  }
  return res.status(401).send('Yêu cầu đăng nhập quản trị');
}

module.exports = { requireAdmin, safeEqual };
