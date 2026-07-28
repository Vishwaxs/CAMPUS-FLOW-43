const { test } = require('node:test');
const assert = require('node:assert');
const { canAccessUser } = require('../src/lib/userAccess');

const admin = { id: 'admin-1', role: 'admin' };
const student = { id: 'stu-1', role: 'student' };
const organizer = { id: 'org-1', role: 'organizer' };

test('admin can access any account', () => {
  assert.strictEqual(canAccessUser(admin, 'stu-1'), true);
  assert.strictEqual(canAccessUser(admin, 'anyone-else'), true);
  assert.strictEqual(canAccessUser(admin, 'admin-1'), true);
});

test('a user can access their own account', () => {
  assert.strictEqual(canAccessUser(student, 'stu-1'), true);
  assert.strictEqual(canAccessUser(organizer, 'org-1'), true);
});

test('a non-admin cannot access another account', () => {
  assert.strictEqual(canAccessUser(student, 'stu-2'), false);
  assert.strictEqual(canAccessUser(organizer, 'stu-1'), false);
});

test('missing or malformed requester is denied', () => {
  assert.strictEqual(canAccessUser(null, 'stu-1'), false);
  assert.strictEqual(canAccessUser(undefined, 'stu-1'), false);
  assert.strictEqual(canAccessUser('stu-1', 'stu-1'), false);
  assert.strictEqual(canAccessUser({ role: 'student' }, 'stu-1'), false); // no id
});

test('missing or malformed target id is denied (even for admin)', () => {
  assert.strictEqual(canAccessUser(admin, ''), false);
  assert.strictEqual(canAccessUser(admin, null), false);
  assert.strictEqual(canAccessUser(admin, undefined), false);
  assert.strictEqual(canAccessUser(student, ''), false);
});

test('an unknown role is treated as non-admin', () => {
  const rogue = { id: 'x-1', role: 'superuser' };
  assert.strictEqual(canAccessUser(rogue, 'x-1'), true); // still own account
  assert.strictEqual(canAccessUser(rogue, 'x-2'), false); // not others
});
