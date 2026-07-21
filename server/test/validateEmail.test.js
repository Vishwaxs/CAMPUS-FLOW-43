const { test } = require('node:test');
const assert = require('node:assert');
const { isValidEmail, MAX_EMAIL_LENGTH } = require('../src/lib/validateEmail');

test('accepts a plain address', () => {
  assert.strictEqual(isValidEmail('user@example.com'), true);
});

test('accepts plus-tagged, dotted, and subdomain addresses', () => {
  assert.strictEqual(isValidEmail('first.last+tag@mail.example.co.in'), true);
  assert.strictEqual(isValidEmail('a@b.co'), true);
});

test('rejects a missing @', () => {
  assert.strictEqual(isValidEmail('userexample.com'), false);
});

test('rejects a missing domain', () => {
  assert.strictEqual(isValidEmail('user@'), false);
});

test('rejects a missing local part', () => {
  assert.strictEqual(isValidEmail('@example.com'), false);
});

test('rejects a domain without a dot / TLD', () => {
  assert.strictEqual(isValidEmail('user@localhost'), false);
});

test('rejects embedded whitespace', () => {
  assert.strictEqual(isValidEmail('user @example.com'), false);
  assert.strictEqual(isValidEmail(' user@example.com'), false);
  assert.strictEqual(isValidEmail('user@example.com '), false);
});

test('rejects a double @', () => {
  assert.strictEqual(isValidEmail('user@@example.com'), false);
  assert.strictEqual(isValidEmail('a@b@c.com'), false);
});

test('rejects the empty string', () => {
  assert.strictEqual(isValidEmail(''), false);
});

test('rejects non-string input', () => {
  assert.strictEqual(isValidEmail(undefined), false);
  assert.strictEqual(isValidEmail(null), false);
  assert.strictEqual(isValidEmail(12345), false);
  assert.strictEqual(isValidEmail({}), false);
});

test('rejects an over-length address', () => {
  const longLocal = 'a'.repeat(MAX_EMAIL_LENGTH);
  assert.strictEqual(isValidEmail(`${longLocal}@example.com`), false);
});

test('accepts an address exactly at the length limit', () => {
  const domain = '@example.com';
  const local = 'a'.repeat(MAX_EMAIL_LENGTH - domain.length);
  const email = `${local}${domain}`;
  assert.strictEqual(email.length, MAX_EMAIL_LENGTH);
  assert.strictEqual(isValidEmail(email), true);
});
