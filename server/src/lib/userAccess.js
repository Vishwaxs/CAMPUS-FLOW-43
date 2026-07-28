// Pure, dependency-free authorization predicate for user-scoped resources.
//
// A requester may read another account's profile / registrations /
// participation history only if they are an admin or the owner of that
// account. Kept DB-free so it is unit-testable in isolation and reusable by
// any future user-scoped route.
function canAccessUser(requester, targetUserId) {
  if (!requester || typeof requester !== 'object') return false;
  if (!requester.id || typeof targetUserId !== 'string' || targetUserId.length === 0) {
    return false;
  }
  if (requester.role === 'admin') return true;
  return requester.id === targetUserId;
}

module.exports = { canAccessUser };
