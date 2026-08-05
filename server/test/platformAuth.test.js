'use strict';

// Authorization coverage for the platform routes.
//
// `GET /api/platform/stats` exposes platform-wide analytics (total users,
// event counts, per-department breakdown) and is only ever requested by the
// admin console in the client. It must therefore reject anonymous and
// non-admin callers. These cases are exercised end-to-end through the real
// router: `requireRole('admin')` runs before the handler, so the 401/403
// paths short-circuit before any database access — no DB needed. The public
// `/themes` endpoint is also asserted to stay open, guarding against an
// over-broad lockdown.

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');

const platformRouter = require('../src/routes/platform');

// Build a minimal app that mounts the real platform router. A tiny shim reads
// an `x-test-role` header and populates `req.user` exactly the way the real
// auth middleware would, so we can drive the authorization branches without a
// database or real session tokens.
function buildApp() {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    const role = req.headers['x-test-role'];
    req.user = role ? { id: 'test-user', role } : null;
    next();
  });
  app.use('/api/platform', platformRouter);
  return app;
}

// Start the app on an ephemeral port, run one request, then close.
function request(app, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      const req = http.request({ port, path, method: 'GET', headers }, (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
          server.close(() => resolve({ status: res.statusCode, body }));
        });
      });
      req.on('error', (err) => server.close(() => reject(err)));
      req.end();
    });
    server.on('error', reject);
  });
}

test('GET /api/platform/stats rejects anonymous callers with 401', async () => {
  const res = await request(buildApp(), '/api/platform/stats');
  assert.equal(res.status, 401);
});

test('GET /api/platform/stats rejects a student with 403', async () => {
  const res = await request(buildApp(), '/api/platform/stats', { 'x-test-role': 'student' });
  assert.equal(res.status, 403);
});

test('GET /api/platform/stats rejects an organizer with 403', async () => {
  const res = await request(buildApp(), '/api/platform/stats', { 'x-test-role': 'organizer' });
  assert.equal(res.status, 403);
});

test('GET /api/platform/themes stays public (no auth required)', async () => {
  const res = await request(buildApp(), '/api/platform/themes');
  assert.equal(res.status, 200);
  const themes = JSON.parse(res.body);
  assert.ok(themes && typeof themes === 'object');
});
