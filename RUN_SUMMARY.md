# Deep-work run summary — 2026-07-28

## Change this run
**Enforce authorization on the `/api/users` endpoints (broken-access-control / PII fix).**

`server/src/routes/users.js` exposed every account's data with **no auth guard**:
- `GET /api/users` (commented "admin") returned the full user directory **including email addresses** to any anonymous caller.
- `GET /api/users/:id` leaked any single user's email (account enumeration).
- `GET /api/users/:id/registrations` and `/participation` leaked any user's activity history.

None of these were guarded, and none are called by the client except the
`registrations`/`participation` endpoints — which the client only ever calls
for the **logged-in user's own id**. This mirrors the events.js authorization
fix (PR #6) but in a file no open PR touches.

### Files changed
- `server/src/lib/userAccess.js` *(new)* — pure, dependency-free `canAccessUser(requester, targetUserId)` predicate (admin or account owner).
- `server/src/routes/users.js` — `GET /api/users` now requires the `admin` role; the three per-user endpoints require the requester to be the owner or an admin (401 unauthenticated / 403 unauthorized).
- `server/test/userAccess.test.js` *(new)* — 6 `node:test` cases for the predicate (no new dependencies).
- `server/package.json` — added `"test": "node --test"` (server had no test script).

### Verification
- `node --check` on `userAccess.js` and `users.js` → OK
- `npm test` (in `server/`) → **6 passed / 0 failed**
- End-to-end (real server on a throwaway port; tracked `campus_flow.db` backed up and restored **byte-identical**, checksums verified):
  - anonymous `GET /api/users`, `/:id`, `/:id/registrations`, `/:id/participation` → **401** (were `200`, leaking emails/activity)
  - admin token → `GET /api/users` **200**, any user **200**
  - student token → `/api/users` **403**, own profile/registrations **200**, another user's **403**

## Repo state
All four tracked repos remain merge-gridlocked — nothing has merged to `master`
for months, so verified draft PRs keep stacking (here: #3–#7, #10, #12, #13,
plus this one). This change is a genuinely new, non-overlapping increment: no
other open PR touches `users.js` or its authorization.

## Next smallest step
Session tokens never expire — `sessions` has a `created_at` but no `expires_at`,
and `middleware/auth.js` accepts any stored token forever. Add a TTL column +
expiry check (and prune expired rows on logout/login) as its own small change.
