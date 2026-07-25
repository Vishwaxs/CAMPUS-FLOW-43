'use strict';

const { test } = require('node:test');
const assert = require('node:assert');

const { notFoundHandler, errorHandler } = require('../src/middleware/errorHandler');

function mockRes() {
  return {
    statusCode: 200,
    headersSent: false,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

// Run `fn`, swallowing anything it writes to console.error, and return what
// was captured — keeps the 5xx-logging path from polluting test output.
function withSilencedErrorLog(fn) {
  const original = console.error;
  const captured = [];
  console.error = (...args) => captured.push(args);
  try {
    fn();
  } finally {
    console.error = original;
  }
  return captured;
}

test('notFoundHandler responds 404 with JSON and the requested path', () => {
  const res = mockRes();
  notFoundHandler({ originalUrl: '/api/does-not-exist' }, res);
  assert.strictEqual(res.statusCode, 404);
  assert.deepStrictEqual(res.body, { error: 'Not found', path: '/api/does-not-exist' });
});

test('errorHandler maps malformed JSON bodies to a clean 400', () => {
  const res = mockRes();
  const err = new SyntaxError('Unexpected token } in JSON');
  err.type = 'entity.parse.failed';
  err.body = '{bad json}';
  errorHandler(err, {}, res, () => {});
  assert.strictEqual(res.statusCode, 400);
  assert.deepStrictEqual(res.body, { error: 'Invalid JSON in request body' });
});

test('errorHandler surfaces the message for 4xx errors', () => {
  const res = mockRes();
  const err = new Error('You may not do that');
  err.status = 403;
  errorHandler(err, {}, res, () => {});
  assert.strictEqual(res.statusCode, 403);
  assert.deepStrictEqual(res.body, { error: 'You may not do that' });
});

test('errorHandler honors err.statusCode as well as err.status', () => {
  const res = mockRes();
  const err = new Error('Unprocessable');
  err.statusCode = 422;
  errorHandler(err, {}, res, () => {});
  assert.strictEqual(res.statusCode, 422);
  assert.deepStrictEqual(res.body, { error: 'Unprocessable' });
});

test('errorHandler hides internal detail for 5xx errors and logs it', () => {
  const res = mockRes();
  const err = new Error('secret DB connection string leaked here');
  const logged = withSilencedErrorLog(() => {
    errorHandler(err, {}, res, () => {});
  });
  assert.strictEqual(res.statusCode, 500);
  assert.deepStrictEqual(res.body, { error: 'Internal server error' });
  // The real error is logged server-side, never returned to the client.
  assert.strictEqual(logged.length, 1);
  assert.strictEqual(logged[0][0], err);
});

test('errorHandler defaults to 500 when no status is provided', () => {
  const res = mockRes();
  withSilencedErrorLog(() => {
    errorHandler(new Error('boom'), {}, res, () => {});
  });
  assert.strictEqual(res.statusCode, 500);
  assert.deepStrictEqual(res.body, { error: 'Internal server error' });
});

test('errorHandler delegates to next when the response has already started', () => {
  const res = mockRes();
  res.headersSent = true;
  const err = new Error('too late');
  let passed;
  errorHandler(err, {}, res, (e) => {
    passed = e;
  });
  assert.strictEqual(passed, err);
  assert.strictEqual(res.body, undefined);
});
