// Session expiry helpers — pure and dependency-free so they can be unit-tested
// in isolation and shared by the auth routes and the auth middleware.
//
// Sessions previously never expired: the `sessions` table only stored
// `created_at`, and the auth middleware accepted any stored token forever.
// A stolen or leaked token would therefore stay valid indefinitely. These
// helpers give every session a bounded lifetime (a TTL) so tokens age out.

// How long a freshly issued session stays valid. 7 days is a reasonable
// default for a campus platform: long enough to avoid nagging re-logins,
// short enough to bound the blast radius of a leaked token.
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Format a millisecond timestamp as a UTC `YYYY-MM-DD HH:MM:SS` string —
// exactly the shape SQLite's `datetime('now')` produces. Storing expiries in
// this canonical format means string comparison is also chronological
// comparison, so no timezone-sensitive date parsing is ever needed.
function toSqlUtc(ms) {
  return new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
}

// The expiry timestamp for a session created `now` (defaults to the current
// instant). Returns a `YYYY-MM-DD HH:MM:SS` UTC string.
function sessionExpiry(now = Date.now()) {
  return toSqlUtc(now + SESSION_TTL_MS);
}

// Whether a session with the given `expiresAt` (a `YYYY-MM-DD HH:MM:SS` UTC
// string) is no longer valid as of `now`. Fails closed: a missing/blank
// expiry is treated as expired so legacy or malformed rows can't grant
// indefinite access.
function isSessionExpired(expiresAt, now = Date.now()) {
  if (!expiresAt || typeof expiresAt !== 'string') return true;
  return expiresAt <= toSqlUtc(now);
}

module.exports = { SESSION_TTL_MS, sessionExpiry, isSessionExpired, toSqlUtc };
