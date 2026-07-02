// Smoke test for the Campus Flow API health endpoint.
// Uses Node's built-in test runner + assert (no extra dependencies).
// The app is imported (it does not auto-listen when required) and bound
// to an ephemeral port so the test never collides with a running server.

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const app = require('../src/index');

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/health returns ok status', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);

  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.name, 'Campus Flow API');
  assert.match(body.version, /^\d+\.\d+\.\d+$/);
});

test('unknown route returns 404', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
});
