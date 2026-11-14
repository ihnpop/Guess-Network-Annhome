'use strict';

const env = require('../config/env');

function formatMessage(level, message, meta = {}) {
  const timestamp = new Date().toISOString();
  if (env.NODE_ENV === 'production') {
    return JSON.stringify({ timestamp, level, message, ...meta });
  }
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `[${timestamp}] ${level.toUpperCase()}: ${message}${metaStr}`;
}

const logger = {
  info(msg, meta) {
    if (env.NODE_ENV !== 'test') console.log(formatMessage('info', msg, meta));
  },
  warn(msg, meta) {
    if (env.NODE_ENV !== 'test') console.warn(formatMessage('warn', msg, meta));
  },
  error(msg, meta) {
    if (env.NODE_ENV !== 'test') console.error(formatMessage('error', msg, meta));
  }
};

module.exports = logger;

