'use strict';

const express = require('express');
const configService = require('../services/configService');
const guestLogService = require('../services/guestLogService');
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

/**
 * List aggregated Wi-Fi Guest connection sessions (Connected / Out + attached Firewall alerts).
 * Supports ?status=Connected|Out&q=...&limit=200
 */
router.get('/wifi/guest-sessions', requireAdmin, (req, res) => {
  res.set('Cache-Control', 'no-store');
  const data = guestLogService.listSessions({
    status: req.query.status,
    q: req.query.q,
    limit: req.query.limit
  });
  res.json(data);
});

/**
 * List Wi-Fi Guest system logs (Admin only).
 * Supports ?event_type=GUEST-IN|GUEST-OUT|FIREWALL|GUEST-TO-STAFF|...&q=...&limit=200
 */
router.get('/wifi/guest-events', requireAdmin, (req, res) => {
  res.set('Cache-Control', 'no-store');
  const data = guestLogService.listEvents({
    event_type: req.query.event_type,
    q: req.query.q,
    limit: req.query.limit
  });
  res.json(data);
});

/**
 * Ingest Wi-Fi Guest events from MikroTik (/tool fetch webhook JSON or raw log line).
 * Protected via X-API-Key, Bearer token, Basic Auth, or ?key=<API_KEY>.
 */
router.post('/wifi/guest-events', requireAdmin, (req, res, next) => {
  const payload = req.body;
  if (Array.isArray(payload)) {
    const saved = [];
    for (const entry of payload) {
      const rec = guestLogService.addEvent(entry);
      if (rec) saved.push(rec);
    }
    return res.status(201).json({ success: true, count: saved.length, items: saved });
  }

  const saved = guestLogService.addEvent(payload);
  if (!saved) {
    return next(
      new AppError(
        'Dữ liệu log không hợp lệ (cần event_type thuộc GUEST-IN, GUEST-OUT, GUEST-TO-STAFF, GUEST-TO-ROUTER, GUEST-BAD-PORT hoặc chuỗi raw log hợp lệ)',
        400,
        'INVALID_GUEST_EVENT'
      )
    );
  }
  return res.status(201).json({ success: true, item: saved });
});

/**
 * Clear all stored Wi-Fi Guest logs (Admin only).
 */
router.delete('/wifi/guest-events', requireAdmin, (req, res) => {
  res.json(guestLogService.clearEvents());
});

module.exports = router;

