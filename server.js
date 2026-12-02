'use strict';

const env = require('./src/config/env');
const logger = require('./src/utils/logger');
const { createApp } = require('./src/app');
const guestLogService = require('./src/services/guestLogService');

const app = createApp();

const server = app.listen(env.PORT, env.HOST, () => {
  logger.info('MikroTik External Captive Portal Server started', {
    guestUrl: `http://localhost:${env.PORT}`,
    adminUrl: `http://localhost:${env.PORT}/admin`,
    authConfiguredFromEnv: true
  });
  guestLogService.startSyslogServer();
});

function shutdown(signal) {
  logger.info(`Received ${signal}, shutting down gracefully...`);
  guestLogService.stopSyslogServer();
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

module.exports = server;
