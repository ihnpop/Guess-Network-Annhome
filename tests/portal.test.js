'use strict';

process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const env = require('../src/config/env');
const { createApp } = require('../src/app');
const { validatePortalConfig } = require('../src/validators/portalValidator');
const { safeEqual } = require('../src/middleware/auth');
const { buildSessions } = require('../src/services/guestLogService');

let server;
let baseUrl;

function request(path, { method = 'GET', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const req = http.request(url, { method, headers }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch (_) {}
        resolve({ status: res.statusCode, headers: res.headers, text: data, json });
      });
    });
    req.on('error', reject);
    if (body) req.write(typeof body === 'string' ? body : JSON.stringify(body));
    req.end();
  });
}

// Loaded strictly from .env via src/config/env.js (zero hardcoded credentials)
const adminAuthHeader = 'Basic ' + Buffer.from(`${env.ADMIN_USER}:${env.ADMIN_PASS}`).toString('base64');

describe('Senior Architect Suite — Portal API & Security', () => {
  before(async () => {
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
  });

  it('GET /api/health returns 200 and uptime', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.json.status, 'ok');
    assert.equal(typeof res.json.uptime, 'number');
  });

  it('GET /api/config returns valid portal configuration with security headers', async () => {
    const res = await request('/api/config');
    assert.equal(res.status, 200);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.ok(Array.isArray(res.json.elements));
    assert.equal(typeof res.json.pageSettings, 'object');
  });

  it('GET /admin blocks unauthenticated access with 401', async () => {
    const res = await request('/admin');
    assert.equal(res.status, 401);
  });

  it('GET /admin allows authenticated admin via Basic Auth from .env', async () => {
    const res = await request('/admin', {
      headers: { Authorization: adminAuthHeader }
    });
    assert.equal(res.status, 200);
    assert.match(res.text, /Portal Studio/);
  });

  it('GET /api/config/default allows authenticated access via X-API-Key from .env', async () => {
    const res = await request('/api/config/default', {
      headers: { 'X-API-Key': env.API_KEY }
    });
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.json.elements));
  });

  it('POST /api/config rejects unauthenticated requests', async () => {
    const res = await request('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { pageSettings: {}, elements: [] }
    });
    assert.equal(res.status, 401);
  });

  it('POST /api/config rejects unsafe javascript: URLs in elements', async () => {
    const malicious = {
      pageSettings: { title: 'Test' },
      elements: [
        { id: '1', type: 'link_button', label: 'XSS', href: 'javascript:alert(1)' }
      ]
    };
    const res = await request('/api/config', {
      method: 'POST',
      headers: {
        Authorization: adminAuthHeader,
        'Content-Type': 'application/json'
      },
      body: malicious
    });
    assert.equal(res.status, 400);
    assert.equal(res.json.code, 'UNSAFE_URL');
  });

  it('validatePortalConfig clamps out-of-range numbers and sanitizes elements', () => {
    const cleaned = validatePortalConfig({
      pageSettings: {
        title: 'Custom Portal',
        overlay: 5,
        maxWidth: 9999
      },
      elements: [
        { id: 't1', type: 'text', content: 'Hello', fontSize: 500 }
      ]
    });
    assert.equal(cleaned.pageSettings.overlay, 1);
    assert.equal(cleaned.pageSettings.maxWidth, 800);
    assert.equal(cleaned.elements[0].fontSize, 96);
  });

  it('safeEqual performs constant-time comparison accurately', () => {
    assert.equal(safeEqual('secret_a', 'secret_a'), true);
    assert.equal(safeEqual('secret_a', 'secret_b'), false);
    assert.equal(safeEqual('secret_a', 'short'), false);
  });

  it('buildSessions pairs GUEST-IN/OUT into Connected/Out sessions and attaches firewall alerts', () => {
    // Stored newest-first (same order as guest-logs.json)
    const raw = [
      { id: 'e5', timestamp: '2026-12-07T10:15:00+07:00', event_type: 'GUEST-BAD-PORT', mac: 'AA:BB:CC:DD:EE:01', ip: '10.2.20.11', target: '8.8.8.8:853 (TCP)' },
      { id: 'e4', timestamp: '2026-12-07T10:10:00+07:00', event_type: 'GUEST-IN', mac: 'AA:BB:CC:DD:EE:01', ip: '10.2.20.11', user: 'T-AA:BB:CC:DD:EE:01' },
      { id: 'e3', timestamp: '2026-12-07T09:05:30+07:00', event_type: 'GUEST-OUT', mac: 'AA:BB:CC:DD:EE:01', ip: '10.2.20.11', cause: 'keepalive timeout' },
      { id: 'e2', timestamp: '2026-12-07T09:02:00+07:00', event_type: 'GUEST-TO-ROUTER', mac: 'AA:BB:CC:DD:EE:01', ip: '10.2.20.11', target: '10.2.20.1 (ICMP)' },
      { id: 'e1', timestamp: '2026-12-07T09:00:00+07:00', event_type: 'GUEST-IN', mac: 'AA:BB:CC:DD:EE:01', ip: '10.2.20.11', user: 'T-AA:BB:CC:DD:EE:01' }
    ];
    const sessions = buildSessions(raw);
    assert.equal(sessions.length, 2);

    // Newest session (still Connected)
    assert.equal(sessions[0].status, 'Connected');
    assert.equal(sessions[0].mac, 'AA:BB:CC:DD:EE:01');
    assert.equal(sessions[0].durationSec, null);
    assert.equal(sessions[0].firewallCounts.total, 1);
    assert.equal(sessions[0].firewallCounts['GUEST-BAD-PORT'], 1);

    // Earlier session (closed as Out with exact duration 330s)
    assert.equal(sessions[1].status, 'Out');
    assert.equal(sessions[1].durationSec, 330);
    assert.equal(sessions[1].cause, 'keepalive timeout');
    assert.equal(sessions[1].firewallCounts.total, 1);
    assert.equal(sessions[1].firewallCounts['GUEST-TO-ROUTER'], 1);
  });

  it('GET /api/wifi/guest-sessions enforces auth and returns sessions payload', async () => {
    const unauth = await request('/api/wifi/guest-sessions');
    assert.equal(unauth.status, 401);

    const auth = await request('/api/wifi/guest-sessions', {
      headers: { Authorization: adminAuthHeader }
    });
    assert.equal(auth.status, 200);
    assert.ok(Array.isArray(auth.json.sessions));
    assert.equal(typeof auth.json.serverNow, 'string');
    assert.equal(typeof auth.json.stats.connected, 'number');
  });
});
