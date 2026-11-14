'use strict';

process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const env = require('../src/config/env');
const { createApp } = require('../src/app');
const { validatePortalConfig } = require('../src/validators/portalValidator');
const { safeEqual } = require('../src/middleware/auth');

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
});
