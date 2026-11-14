'use strict';

const express = require('express');
const configService = require('../services/configService');
const { requireAdmin } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/security');
const { uploadSingleImage } = require('../middleware/upload');
const { AppError } = require('../utils/errors');

const router = express.Router();
const writeLimiter = createRateLimiter();

/**
 * Health check endpoint for monitoring / Docker / reverse proxy.
 */
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

/**
 * Get current active portal configuration (publicly accessible by guests).
 */
router.get('/config', async (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    const cfg = await configService.getConfig();
    res.json(cfg);
  } catch (err) {
    next(err);
  }
});

/**
 * Get factory default configuration (Admin only).
 */
router.get('/config/default', requireAdmin, (req, res) => {
  res.json(configService.getDefaultConfig());
});

/**
 * Save and publish updated portal configuration (Admin only + rate limited).
 */
router.post('/config', requireAdmin, writeLimiter, async (req, res, next) => {
  try {
    const result = await configService.saveConfig(req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * Upload an image asset (Admin only + rate limited).
 */
router.post('/upload', requireAdmin, writeLimiter, uploadSingleImage, (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Không tìm thấy file ảnh', 400, 'MISSING_FILE'));
  }
  return res.json({
    success: true,
    url: `/uploads/${req.file.filename}`
  });
});

module.exports = router;

