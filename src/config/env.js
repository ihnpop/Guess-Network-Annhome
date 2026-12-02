'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const ENV_PATH = path.join(ROOT_DIR, '.env');

/**
 * Loads variables from .env file into process.env without external dependencies.
 * Existing environment variables take precedence over .env file values.
 */
function loadDotEnv(filePath) {
  if (typeof process.loadEnvFile === 'function' && fs.existsSync(filePath)) {
    try {
      process.loadEnvFile(filePath);
      return;
    } catch (_) {
      // Fallback to manual parser below
    }
  }

  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf-8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadDotEnv(ENV_PATH);

// Validate required credentials/keys so no hardcoded secrets exist in source code
const REQUIRED_SECRETS = ['ADMIN_USER', 'ADMIN_PASS', 'API_KEY'];
const missing = REQUIRED_SECRETS.filter((key) => !process.env[key] || !String(process.env[key]).trim());

if (missing.length > 0) {
  throw new Error(
    `[Security Error] Thiếu biến môi trường bảo mật bắt buộc trong file .env: ${missing.join(', ')}. ` +
      'Tuyệt đối không hardcode thông tin nhạy cảm trong mã nguồn!'
  );
}

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3000', 10),
  HOST: process.env.HOST || '0.0.0.0',

  // Secrets & Credentials loaded strictly from .env (Zero hardcoded fallbacks)
  ADMIN_USER: process.env.ADMIN_USER,
  ADMIN_PASS: process.env.ADMIN_PASS,
  API_KEY: process.env.API_KEY,

  // Paths
  ROOT_DIR,
  DATA_DIR: process.env.DATA_DIR || path.join(ROOT_DIR, 'data'),
  PUBLIC_DIR: path.join(ROOT_DIR, 'public'),
  UPLOADS_DIR: process.env.UPLOADS_DIR || path.join(ROOT_DIR, 'public', 'uploads'),
  VIEWS_DIR: path.join(ROOT_DIR, 'views'),
  FONTS_DIR: path.join(ROOT_DIR, 'node_modules', '@fontsource'),

  // Upload constraints
  MAX_UPLOAD_BYTES: parseInt(process.env.MAX_UPLOAD_BYTES || '5242880', 10),
  JSON_LIMIT: process.env.JSON_LIMIT || '2mb',

  // Rate limit settings
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
  RATE_LIMIT_MAX_WRITE: parseInt(process.env.RATE_LIMIT_MAX_WRITE || '40', 10),

  // MikroTik Guest Log & Syslog UDP Receiver
  SYSLOG_PORT: parseInt(process.env.SYSLOG_PORT || '5514', 10),
  MAX_GUEST_LOGS: parseInt(process.env.MAX_GUEST_LOGS || '2000', 10)
};

module.exports = Object.freeze(env);
