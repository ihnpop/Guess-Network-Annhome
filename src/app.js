'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');
const env = require('./config/env');
const { securityHeaders } = require('./middleware/security');
const { requireAdmin } = require('./middleware/auth');
const apiRoutes = require('./routes/apiRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();
  app.disable('x-powered-by');

  // Security & core middleware
  app.use(securityHeaders);
  app.use(cors());
  app.use(express.json({ limit: env.JSON_LIMIT }));

  // Protected Admin Studio route (served from non-public views/ directory)
  app.get(['/admin', '/admin/', '/admin.html'], requireAdmin, (req, res) => {
    res.sendFile(path.join(env.VIEWS_DIR, 'admin.html'));
  });

  // REST API routes
  app.use('/api', apiRoutes);

  // Self-hosted fonts (vital for offline / pre-login captive portal guests)
  app.use('/fonts', express.static(env.FONTS_DIR, { maxAge: '30d', immutable: true }));

  // Guest Captive Portal route alias (/portal -> public/index.html)
  app.get(['/portal', '/portal/'], (req, res) => {
    res.sendFile(path.join(env.PUBLIC_DIR, 'index.html'));
  });

  // Static guest portal assets
  app.use(express.static(env.PUBLIC_DIR, { index: 'index.html' }));

  // Fallbacks & centralized error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

