// Verifies that authentication treats emails case- and whitespace-insensitively.
// Uses Node's built-in test runner (node:test) — no extra dependencies.
const test = require('node:test');
const assert = require('node:assert');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

// Point the DB at a throwaway file BEFORE any module opens it.
const tmpDb = path.join(os.tmpdir(), `campus_flow_test_${process.pid}.db`);
process.env.DB_PATH = tmpDb;

const express = require('express');
const authRouter = require('../src/routes/auth');

function makeApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRouter);
  return app;
}

// Minimal fetch-based helper against an ephemeral listener.
async function withServer(fn) {
  const server = makeApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  try {
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    server.close();
  }
}

function post(base, route, body) {
  return fetch(`${base}${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test.after(() => {
  for (const suffix of ['', '-wal', '-shm']) {
    fs.rmSync(tmpDb + suffix, { force: true });
  }
});

test('login succeeds with different email casing than signup', async () => {
  await withServer(async (base) => {
    const signup = await post(base, '/api/auth/signup', {
      email: '  MixedCase@Example.COM ',
      password: 'secret',
      name: 'Case Tester',
    });
    assert.strictEqual(signup.status, 201);

    const login = await post(base, '/api/auth/login', {
      email: 'mixedcase@example.com',
      password: 'secret',
    });
    assert.strictEqual(login.status, 200);
    const { user } = await login.json();
    // Stored email is normalized to lowercase, trimmed form.
    assert.strictEqual(user.email, 'mixedcase@example.com');
  });
});

test('signup rejects a case-variant of an existing email as duplicate', async () => {
  await withServer(async (base) => {
    const first = await post(base, '/api/auth/signup', {
      email: 'dup@example.com',
      password: 'secret',
      name: 'First',
    });
    assert.strictEqual(first.status, 201);

    const second = await post(base, '/api/auth/signup', {
      email: 'DUP@Example.com',
      password: 'secret',
      name: 'Second',
    });
    assert.strictEqual(second.status, 409);
  });
});
