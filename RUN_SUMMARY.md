# Autonomous Run Summary

## 2026-07-16 — Enforce authorization on event-management endpoints

### What changed & why
Four event-management endpoints in `server/src/routes/events.js` had **no
authorization checks** — any caller, including unauthenticated ones, could:

- `PATCH /api/events/:slug` — edit **any** event (title, status, theme, etc.)
- `POST /api/events/:slug/announcements` — post announcements to any event
- `POST /api/events/:slug/schedule` — add schedule items to any event
- `GET  /api/events/:slug/registrations` — read the full registrant list,
  **including names and email addresses** (PII disclosure)

(The `POST /api/events` create route already checked roles; these four did not.)

This run adds a single, cohesive authorization layer:

- **`server/src/lib/eventAuth.js`** (new) — pure `canManageEvent(user, event, roleUserIds)`
  predicate. A user may manage an event iff they are an **admin**, the event's
  **owning organizer** (`events.organizer_id`), or hold an **`event_roles`**
  entry for it (head/coordinator/volunteer). Kept DB-free so it is unit-testable.
- **`server/src/routes/events.js`** — added `ensureCanManageEvent(req, res, event)`
  (looks up the event's `event_roles` user IDs, delegates to the predicate,
  writes `401` when unauthenticated / `403` when authenticated-but-unauthorized)
  and applied it to the four endpoints above.
- **`server/test/eventAuth.test.js`** (new) — 8 `node:test` cases for the predicate.
- **`server/package.json`** — added `"test": "node --test"` (server had no test script).

The web client (`client/src/api.js`) already attaches the Bearer token to every
request, so legitimate organizer/admin flows in `ManageEvent.jsx` are unaffected.

### Commands run
- `cd server && npm install` → ok
- `npm test` (server) → **8 passed / 0 failed**
- `node -e "require('./src/routes/events')"` → loads cleanly
- End-to-end (real server + seeded DB, on a throwaway port; original DB restored afterwards):
  - anon `GET .../registrations` → **401** (previously `200`, leaking PII)
  - owner organizer `GET .../registrations` → **200**
  - non-owner organizer `PATCH .../:slug` → **403**
  - anon `POST .../announcements` → **401**
  - owner organizer `PATCH` own event → **200**

### What is ready
Broken-access-control / PII-disclosure on the event-management endpoints is
closed, with regression coverage for the authorization predicate. No behavior
change for authorized users.

### Next smallest step
Extend the same `ensureCanManageEvent` guard to any future event-mutating
routes (e.g. team/voting management if added), and consider a DB-backed
integration test once a `DB_PATH` override lands (proposed in another open PR).
