'use strict';

const fs = require('fs');
const path = require('path');
const dgram = require('dgram');
const env = require('../config/env');
const logger = require('../utils/logger');

const LOG_FILE = path.join(env.DATA_DIR, 'guest-logs.json');
const VALID_EVENTS = new Set([
  'GUEST-IN',
  'GUEST-OUT',
  'GUEST-TO-STAFF',
  'GUEST-TO-ROUTER',
  'GUEST-BAD-PORT'
]);
const FIREWALL_EVENTS = new Set([
  'GUEST-TO-STAFF',
  'GUEST-TO-ROUTER',
  'GUEST-BAD-PORT'
]);

let cache = null;
let syslogSocket = null;

function ensureLoaded() {
  if (cache !== null) return cache;
  try {
    fs.mkdirSync(env.DATA_DIR, { recursive: true });
    if (fs.existsSync(LOG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LOG_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        cache = parsed;
        return cache;
      }
    }
  } catch (err) {
    logger.warn('Failed to load guest-logs.json, starting empty', { message: err.message });
  }
  cache = [];
  return cache;
}

function persist() {
  try {
    fs.mkdirSync(env.DATA_DIR, { recursive: true });
    const tmp = `${LOG_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(cache, null, 2), 'utf-8');
    fs.renameSync(tmp, LOG_FILE);
  } catch (err) {
    logger.error('Failed to persist guest-logs.json', { message: err.message });
  }
}

function normalizeMac(val) {
  return String(val || '').trim().toUpperCase();
}

function formatLocalTimestamp(date) {
  const d = date instanceof Date && !isNaN(date.getTime()) ? date : new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const tzMin = -d.getTimezoneOffset();
  const sign = tzMin >= 0 ? '+' : '-';
  const tzH = pad(Math.floor(Math.abs(tzMin) / 60));
  const tzM = pad(Math.abs(tzMin) % 60);
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${tzH}:${tzM}`
  );
}

/**
 * Parse a raw MikroTik log line (from Syslog or /tool fetch) into the 6 standard fields.
 * Supports:
 * - GUEST-IN: user=T-88:D8:2E:27:3A:9E ip=10.2.20.197 mac=88:D8:2E:27:3A:9E
 * - GUEST-OUT: user=T-42:63:BC:A9:F9:C5 ip=10.2.20.196 mac=42:63:BC:A9:F9:C5 cause=keepalive timeout
 * - GUEST-TO-STAFF / GUEST-TO-ROUTER / GUEST-BAD-PORT:
 *   forward: in:VLAN20_Guest out:VLAN10_Staff, src-mac 96:d7:e5:4a:c8:35, proto TCP (SYN), 10.2.20.199:46858->10.2.10.145:445
 */
function parseRawMikrotikLog(rawLine) {
  const line = String(rawLine || '').replace(/^<\d+>/, '').trim();
  if (!line) return null;

  const prefixMatch = line.match(/\b(GUEST-IN|GUEST-OUT|GUEST-TO-STAFF|GUEST-TO-ROUTER|GUEST-BAD-PORT):/);
  if (!prefixMatch) return null;

  const eventType = prefixMatch[1];
  const timeMatch = line.match(/\b(\d{2}:\d{2}:\d{2})\b/);
  let timestamp = formatLocalTimestamp(new Date());
  if (timeMatch) {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const [hh, mm, ss] = timeMatch[1].split(':');
    const tzMin = -now.getTimezoneOffset();
    const sign = tzMin >= 0 ? '+' : '-';
    const tzH = pad(Math.floor(Math.abs(tzMin) / 60));
    const tzM = pad(Math.abs(tzMin) % 60);
    timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${hh}:${mm}:${ss}${sign}${tzH}:${tzM}`;
  }

  let mac = '';
  let ip = '';
  let user = '';
  let cause = '';
  let target = '';

  if (eventType === 'GUEST-IN' || eventType === 'GUEST-OUT') {
    const userM = line.match(/\buser=([^\s]+)/i);
    const ipM = line.match(/\bip=([0-9.]+)/i);
    const macM = line.match(/\bmac=([0-9a-fA-F:]{11,17})/i);
    const causeM = line.match(/\bcause=(.+)$/i);

    user = userM ? userM[1].trim() : '';
    ip = ipM ? ipM[1].trim() : '';
    mac = macM ? normalizeMac(macM[1]) : '';
    cause = causeM ? causeM[1].trim() : '';
  } else {
    // Firewall event: src-mac, proto, srcIP:srcPort->dstIP:dstPort
    const macM = line.match(/\bsrc-mac\s+([0-9a-fA-F:]{11,17})/i);
    const protoM = line.match(/\bproto\s+([A-Z0-9-]+)/i);
    const flowM = line.match(/(\d{1,3}(?:\.\d{1,3}){3})(?::(\d+))?\s*->\s*(\d{1,3}(?:\.\d{1,3}){3})(?::(\d+))?/);

    mac = macM ? normalizeMac(macM[1]) : '';
    if (flowM) {
      ip = flowM[1];
      const dstIp = flowM[3];
      const dstPort = flowM[4] ? `:${flowM[4]}` : '';
      const proto = protoM ? ` (${protoM[1].toUpperCase()})` : '';
      target = `${dstIp}${dstPort}${proto}`;
    }
  }

  return {
    id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    event_type: eventType,
    user,
    mac,
    ip,
    cause,
    target
  };
}

/**
 * Normalize a structured JSON payload or raw log into a stored event record.
 */
function normalizeEvent(input) {
  if (!input) return null;

  if (typeof input === 'string') {
    return parseRawMikrotikLog(input);
  }
  if (typeof input === 'object' && typeof input.raw === 'string' && !input.event_type) {
    return parseRawMikrotikLog(input.raw);
  }
  if (typeof input !== 'object') return null;

  const eventType = String(input.event_type || input.eventType || '').trim().toUpperCase();
  if (!VALID_EVENTS.has(eventType)) return null;

  let target = String(input.target || '').trim();
  if (!target && input.dst_ip) {
    const portPart = input.dst_port ? `:${input.dst_port}` : '';
    const protoPart = input.proto ? ` (${String(input.proto).toUpperCase()})` : '';
    target = `${input.dst_ip}${portPart}${protoPart}`;
  }

  return {
    id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: String(input.timestamp || formatLocalTimestamp(new Date())).trim(),
    event_type: eventType,
    user: String(input.user || '').trim(),
    mac: normalizeMac(input.mac || input.src_mac || ''),
    ip: String(input.ip || input.src_ip || '').trim(),
    cause: String(input.cause || '').trim(),
    target
  };
}

function addEvent(input) {
  const list = ensureLoaded();
  const normalized = normalizeEvent(input);
  if (!normalized) return null;

  list.unshift(normalized);
  if (list.length > env.MAX_GUEST_LOGS) {
    list.length = env.MAX_GUEST_LOGS;
  }
  persist();
  return normalized;
}

function listEvents({ event_type = '', q = '', limit = 200 } = {}) {
  const list = ensureLoaded();
  const stats = { total: list.length, in: 0, out: 0, alerts: 0 };
  for (const item of list) {
    if (item.event_type === 'GUEST-IN') stats.in += 1;
    else if (item.event_type === 'GUEST-OUT') stats.out += 1;
    else if (FIREWALL_EVENTS.has(item.event_type)) stats.alerts += 1;
  }

  const filterType = String(event_type || '').trim().toUpperCase();
  const search = String(q || '').trim().toLowerCase();
  const maxItems = Math.min(Math.max(parseInt(limit, 10) || 200, 1), 1000);

  let filtered = list;
  if (filterType === 'FIREWALL') {
    filtered = filtered.filter((e) => FIREWALL_EVENTS.has(e.event_type));
  } else if (filterType && VALID_EVENTS.has(filterType)) {
    filtered = filtered.filter((e) => e.event_type === filterType);
  }

  if (search) {
    filtered = filtered.filter((e) =>
      (e.mac && e.mac.toLowerCase().includes(search)) ||
      (e.ip && e.ip.toLowerCase().includes(search)) ||
      (e.user && e.user.toLowerCase().includes(search)) ||
      (e.cause && e.cause.toLowerCase().includes(search)) ||
      (e.target && e.target.toLowerCase().includes(search)) ||
      (e.event_type && e.event_type.toLowerCase().includes(search))
    );
  }

  return {
    items: filtered.slice(0, maxItems),
    matched: filtered.length,
    stats,
    syslogPort: env.SYSLOG_PORT
  };
}

function clearEvents() {
  cache = [];
  persist();
  return { cleared: true };
}

function startSyslogServer() {
  if (!env.SYSLOG_PORT || env.SYSLOG_PORT <= 0) return null;
  if (syslogSocket) return syslogSocket;

  const sock = dgram.createSocket('udp4');
  sock.on('message', (msg) => {
    const text = msg.toString('utf-8');
    const saved = addEvent(text);
    if (saved) {
      logger.info('Syslog guest event recorded', {
        event_type: saved.event_type,
        mac: saved.mac,
        ip: saved.ip
      });
    }
  });
  sock.on('error', (err) => {
    logger.warn('Syslog UDP listener error', { port: env.SYSLOG_PORT, message: err.message });
    try { sock.close(); } catch (_) {}
    syslogSocket = null;
  });
  sock.bind(env.SYSLOG_PORT, env.HOST, () => {
    logger.info('Syslog UDP listener started for MikroTik Guest Logs', {
      port: env.SYSLOG_PORT
    });
  });

  syslogSocket = sock;
  return sock;
}

function stopSyslogServer() {
  if (syslogSocket) {
    try { syslogSocket.close(); } catch (_) {}
    syslogSocket = null;
  }
}

module.exports = {
  parseRawMikrotikLog,
  normalizeEvent,
  addEvent,
  listEvents,
  clearEvents,
  startSyslogServer,
  stopSyslogServer
};
