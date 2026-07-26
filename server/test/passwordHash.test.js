const { test } = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const { hashPassword, verifyPassword } = require('../src/lib/passwordHash');

function legacySha256(password) {
  return crypto.createHash('sha256').update(String(password)).digest('hex');
}

test('hashPassword produces a salted scrypt string, not the plaintext or a bare SHA-256', () => {
  const hash = hashPassword('correct horse battery staple');
  assert.match(hash, /^scrypt\$16384\$8\$1\$[a-f0-9]+\$[a-f0-9]+$/);
  assert.notStrictEqual(hash, 'correct horse battery staple');
  assert.notStrictEqual(hash, legacySha256('correct horse battery staple'));
});

test('hashPassword is salted: same password hashes differently each time', () => {
  const a = hashPassword('samePassword');
  const b = hashPassword('samePassword');
  assert.notStrictEqual(a, b);
  // ...yet both verify.
  assert.strictEqual(verifyPassword('samePassword', a).valid, true);
  assert.strictEqual(verifyPassword('samePassword', b).valid, true);
});

test('verifyPassword accepts the correct password and rejects a wrong one', () => {
  const hash = hashPassword('s3cret!');
  assert.strictEqual(verifyPassword('s3cret!', hash).valid, true);
  assert.strictEqual(verifyPassword('s3cret', hash).valid, false);
  assert.strictEqual(verifyPassword('S3cret!', hash).valid, false);
});

test('scrypt hashes are not flagged for upgrade', () => {
  const hash = hashPassword('whatever');
  const result = verifyPassword('whatever', hash);
  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.needsUpgrade, false);
});

test('legacy unsalted SHA-256 hashes still verify and are flagged for upgrade', () => {
  const legacy = legacySha256('demo123');
  const result = verifyPassword('demo123', legacy);
  assert.strictEqual(result.valid, true);
  assert.strictEqual(result.needsUpgrade, true);
});

test('legacy hash rejects the wrong password and does not flag upgrade', () => {
  const legacy = legacySha256('demo123');
  const result = verifyPassword('wrong', legacy);
  assert.strictEqual(result.valid, false);
  assert.strictEqual(result.needsUpgrade, false);
});

test('verifyPassword safely rejects malformed or empty stored hashes', () => {
  for (const bad of [null, undefined, '', 'not-a-hash', 'scrypt$only$three', 'scrypt$16384$8$1$zz$zz']) {
    const result = verifyPassword('anything', bad);
    assert.strictEqual(result.valid, false, `expected invalid for ${JSON.stringify(bad)}`);
    assert.strictEqual(result.needsUpgrade, false);
  }
});
