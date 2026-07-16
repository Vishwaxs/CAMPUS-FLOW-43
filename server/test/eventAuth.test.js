const { test } = require('node:test');
const assert = require('node:assert');
const { canManageEvent } = require('../src/lib/eventAuth');

const event = { id: 'e1', organizer_id: 'owner-1' };

test('rejects an unauthenticated user', () => {
  assert.strictEqual(canManageEvent(null, event), false);
  assert.strictEqual(canManageEvent(undefined, event), false);
  assert.strictEqual(canManageEvent({ role: 'student' }, event), false); // no id
});

test('admins can manage any event', () => {
  assert.strictEqual(canManageEvent({ id: 'x', role: 'admin' }, event), true);
});

test('the owning organizer can manage their event', () => {
  assert.strictEqual(canManageEvent({ id: 'owner-1', role: 'organizer' }, event), true);
});

test('an unrelated organizer cannot manage someone else\'s event', () => {
  assert.strictEqual(canManageEvent({ id: 'owner-2', role: 'organizer' }, event), false);
});

test('a student cannot manage an event they do not own', () => {
  assert.strictEqual(canManageEvent({ id: 'stu-1', role: 'student' }, event), false);
});

test('a user with an event_roles entry can manage the event', () => {
  const roleUserIds = ['coord-1', 'vol-2'];
  assert.strictEqual(canManageEvent({ id: 'coord-1', role: 'student' }, event, roleUserIds), true);
  assert.strictEqual(canManageEvent({ id: 'vol-2', role: 'organizer' }, event, roleUserIds), true);
});

test('a user NOT in the event_roles list is still rejected', () => {
  assert.strictEqual(canManageEvent({ id: 'nobody', role: 'organizer' }, event, ['coord-1']), false);
});

test('tolerates a missing/invalid roleUserIds argument', () => {
  assert.strictEqual(canManageEvent({ id: 'owner-2', role: 'organizer' }, event), false);
  assert.strictEqual(canManageEvent({ id: 'owner-2', role: 'organizer' }, event, null), false);
  assert.strictEqual(canManageEvent({ id: 'owner-1', role: 'organizer' }, event, null), true);
});
