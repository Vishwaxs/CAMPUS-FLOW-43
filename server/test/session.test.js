const { test } = require('node:test');
const assert = require('node:assert');
const {
  SESSION_TTL_MS,
  sessionExpiry,
  isSessionExpired,
  toSqlUtc,
} = require('../src/lib/session');

const DAY_MS = 24 * 60 * 60 * 1000;

test('SESSION_TTL_MS is seven days', () => {
  assert.strictEqual(SESSION_TTL_MS, 7 * DAY_MS);
});

test('toSqlUtc formats a timestamp as YYYY-MM-DD HH:MM:SS in UTC', () => {
  // 2026-08-04T12:34:56.789Z
  const ms = Date.UTC(2026, 7, 4, 12, 34, 56, 789);
  assert.strictEqual(toSqlUtc(ms), '2026-08-04 12:34:56');
});

test('sessionExpiry returns now + TTL in SQL UTC format', () => {
  const now = Date.UTC(2026, 0, 1, 0, 0, 0);
  assert.strictEqual(sessionExpiry(now), toSqlUtc(now + SESSION_TTL_MS));
  assert.match(sessionExpiry(now), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
});

test('a freshly issued session is not expired', () => {
  const now = Date.now();
  assert.strictEqual(isSessionExpired(sessionExpiry(now), now), false);
});

test('a session is expired once the TTL has elapsed', () => {
  const now = Date.UTC(2026, 0, 1, 0, 0, 0);
  const expiresAt = sessionExpiry(now);
  // One second after expiry → expired.
  assert.strictEqual(isSessionExpired(expiresAt, now + SESSION_TTL_MS + 1000), true);
  // One second before expiry → still valid.
  assert.strictEqual(isSessionExpired(expiresAt, now + SESSION_TTL_MS - 1000), false);
});

test('isSessionExpired fails closed on missing or malformed expiry', () => {
  const now = Date.now();
  assert.strictEqual(isSessionExpired(null, now), true);
  assert.strictEqual(isSessionExpired(undefined, now), true);
  assert.strictEqual(isSessionExpired('', now), true);
  assert.strictEqual(isSessionExpired(12345, now), true);
});

test('string comparison of two SQL UTC expiries is chronological', () => {
  const earlier = toSqlUtc(Date.UTC(2026, 0, 1, 0, 0, 0));
  const later = toSqlUtc(Date.UTC(2026, 11, 31, 23, 59, 59));
  assert.ok(earlier < later);
});
