// Authorization helpers for event-management endpoints.
//
// Managing an event (editing it, posting announcements/schedule items, or
// viewing its registrant list — which contains PII) is restricted to:
//   - platform admins
//   - the event's owning organizer (events.organizer_id)
//   - any user assigned an event_roles entry for that event
//     (head / coordinator / volunteer)
//
// The predicate is kept pure (no DB access) so it can be unit-tested in
// isolation; callers pass in the set of user IDs that hold an event_roles
// entry for the event.

/**
 * @param {{ id: string, role: string } | null | undefined} user   The authenticated user (req.user), or null.
 * @param {{ organizer_id: string } | null | undefined} event       The event row being acted on.
 * @param {string[]} [roleUserIds]                                   user_ids with an event_roles entry for this event.
 * @returns {boolean} Whether the user may manage the event.
 */
function canManageEvent(user, event, roleUserIds = []) {
  if (!user || !user.id) return false;
  if (user.role === 'admin') return true;
  if (event && event.organizer_id === user.id) return true;
  return Array.isArray(roleUserIds) && roleUserIds.includes(user.id);
}

module.exports = { canManageEvent };
