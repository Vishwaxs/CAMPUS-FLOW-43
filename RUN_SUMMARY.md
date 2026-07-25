# Autonomous run summary

## 2026-07-25 — Centralized JSON error handling for the API

**Change (one increment):** Added a dedicated Express error-handling layer so the
API never falls back to Express's default HTML error pages.

- `server/src/middleware/errorHandler.js` *(new)* — `notFoundHandler` (JSON 404 for
  unmatched routes) and `errorHandler` (JSON for every thrown error). The error
  handler maps malformed JSON request bodies to `400`, relays 4xx messages, and
  hides internal detail behind a generic `500` (full error logged server-side only).
- `server/src/index.js` — wired both handlers in after the routes (error handler last).
- `server/test/errorHandler.test.js` *(new)* — 7 dependency-free `node:test` cases.
- `server/package.json` — added `"test": "node --test"` (server had no test script).

**Verification**
- `node --check` on `errorHandler.js` and `index.js` → OK
- `node --test` (in `server/`) → **7 passed / 0 failed**
- End-to-end (booted on a throwaway port + `DB_PATH`): unknown route → JSON `404`
  (was HTML); `POST /api/auth/login` with a malformed body → JSON `400` (was an
  HTML `500` leaking a stack trace); `/api/health` unchanged.

No production behavior changed for valid requests. Additive; no overlap with the
other open PRs on this repo (#3 db-untrack, #4 health test, #5 email normalize,
#6 event authz, #7 email validation).

**Next smallest step**
Apply salted password hashing in `server/src/routes/auth.js` (currently unsalted
SHA-256) — a real weakness, but it needs a migration path for existing hashes, so
it deserves its own deliberate change.

---

## Standing note for the maintainer (whole account)

All four tracked repos are gridlocked: nothing has merged to any default branch for
months, so verified, non-duplicate draft PRs are accumulating (campus-flow-43 alone
has #3–#7 ready). The bottleneck is the merge backlog, not a lack of fixes — each
automated run can only add another unmerged PR. Merging the ready PRs (or closing
the ones you don't want) is the highest-value action here.
