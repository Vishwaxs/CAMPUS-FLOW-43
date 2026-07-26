const crypto = require('crypto');

// Salted, computationally-hard password hashing using Node's built-in scrypt.
//
// Stored format (all fields '$'-separated so params travel with the hash and
// old hashes stay verifiable after a future cost bump):
//
//   scrypt$<N>$<r>$<p>$<saltHex>$<keyHex>
//
// Legacy hashes written by earlier versions were a bare, unsalted SHA-256 hex
// digest (64 hex chars, no '$'). verifyPassword() still accepts those so
// existing/seeded accounts keep working, and reports needsUpgrade=true so the
// caller can transparently re-hash them with scrypt on the next successful login.

const SCRYPT_N = 16384; // CPU/memory cost (2^14)
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;
const SALT_BYTES = 16;

const LEGACY_SHA256_RE = /^[a-f0-9]{64}$/i;

function legacySha256(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

// Produce a fresh salted scrypt hash string for a plaintext password.
function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES);
  const key = crypto.scryptSync(String(password), salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${key.toString('hex')}`;
}

// Constant-time comparison of two hex strings. Compares decoded byte lengths
// (Buffer.from silently drops invalid hex, so string length alone is unsafe).
function timingSafeEqualHex(aHex, bHex) {
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Verify a plaintext password against a stored hash.
// Returns { valid, needsUpgrade }:
//   - valid: whether the password matches.
//   - needsUpgrade: true when the stored hash is a legacy unsalted SHA-256 and
//     the caller should re-hash with hashPassword() after a successful check.
function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || stored.length === 0) {
    return { valid: false, needsUpgrade: false };
  }

  // Legacy unsalted SHA-256 hash.
  if (LEGACY_SHA256_RE.test(stored)) {
    const valid = timingSafeEqualHex(legacySha256(password), stored);
    return { valid, needsUpgrade: valid };
  }

  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    return { valid: false, needsUpgrade: false };
  }

  const N = parseInt(parts[1], 10);
  const r = parseInt(parts[2], 10);
  const p = parseInt(parts[3], 10);
  const saltHex = parts[4];
  const keyHex = parts[5];

  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p) || !saltHex || !keyHex) {
    return { valid: false, needsUpgrade: false };
  }

  let derived;
  try {
    derived = crypto.scryptSync(String(password), Buffer.from(saltHex, 'hex'), keyHex.length / 2, {
      N,
      r,
      p,
    });
  } catch {
    return { valid: false, needsUpgrade: false };
  }

  const valid = timingSafeEqualHex(derived.toString('hex'), keyHex);
  return { valid, needsUpgrade: false };
}

module.exports = { hashPassword, verifyPassword };
