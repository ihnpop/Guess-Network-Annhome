'use strict';

const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const env = require('../config/env');
const logger = require('../utils/logger');
const { validatePortalConfig } = require('../validators/portalValidator');

const CONFIG_FILE = path.join(env.DATA_DIR, 'portal-config.json');
const DEFAULT_FILE = path.join(env.DATA_DIR, 'default-config.json');

class ConfigService {
  constructor() {
    this.cache = null;
    this.defaultConfig = null;
    this.initSync();
  }

  /**
   * Ensures directories and initial configuration files exist at startup.
   */
  initSync() {
    fs.mkdirSync(env.DATA_DIR, { recursive: true });
    fs.mkdirSync(env.UPLOADS_DIR, { recursive: true });

    if (fs.existsSync(DEFAULT_FILE)) {
      this.defaultConfig = JSON.parse(fs.readFileSync(DEFAULT_FILE, 'utf-8'));
    } else {
      throw new Error(`Missing default configuration file at ${DEFAULT_FILE}`);
    }

    if (!fs.existsSync(CONFIG_FILE)) {
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(this.defaultConfig, null, 2), 'utf-8');
      this.cache = this.defaultConfig;
    } else {
      try {
        this.cache = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      } catch (err) {
        logger.warn('Corrupted portal-config.json detected, falling back to default', { error: err.message });
        this.cache = this.defaultConfig;
      }
    }
  }

  /**
   * Returns current active portal configuration (served from memory cache for fast response).
   */
  async getConfig() {
    if (this.cache) return this.cache;
    try {
      const raw = await fsp.readFile(CONFIG_FILE, 'utf-8');
      this.cache = JSON.parse(raw);
      return this.cache;
    } catch (err) {
      logger.error('Failed to read portal-config.json, returning default', { error: err.message });
      return this.defaultConfig;
    }
  }

  /**
   * Returns factory default configuration.
   */
  getDefaultConfig() {
    return JSON.parse(JSON.stringify(this.defaultConfig));
  }

  /**
   * Validates, sanitizes, and atomically persists new configuration to disk and memory cache.
   */
  async saveConfig(rawPayload) {
    const cleanConfig = validatePortalConfig(rawPayload);
    const tmpFile = `${CONFIG_FILE}.${process.pid}.${Date.now()}.tmp`;

    try {
      await fsp.writeFile(tmpFile, JSON.stringify(cleanConfig, null, 2), 'utf-8');
      await fsp.rename(tmpFile, CONFIG_FILE);
      this.cache = cleanConfig;
      return {
        success: true,
        savedAt: new Date().toISOString()
      };
    } catch (err) {
      await fsp.unlink(tmpFile).catch(() => {});
      throw err;
    }
  }
}

module.exports = new ConfigService();

