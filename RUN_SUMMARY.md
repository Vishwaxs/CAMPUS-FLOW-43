# Autonomous run summary

## This run (2026-07-21)

**Change:** Added email-format validation to the signup endpoint.

Previously `POST /api/auth/signup` accepted any non-empty string as an email
(only presence was checked), so malformed values like `userexample.com` or
`user@localhost` were stored and later rejected the user at login. This adds a
proper format check at the auth boundary.

### Files changed
- `server/src/lib/validateEmail.js` *(new)* — pure, dependency-free
  `isValidEmail(email)` predicate (+ `MAX_EMAIL_LENGTH`). Rejects missing `@`,
  missing local/domain/TLD, embedded whitespace, double `@`, non-strings, and
  over-length (> 254 char) input; accepts `+`-tags, subdomains, and dotted
  local parts.
- `server/src/routes/auth.js` — import the helper and return `400 { error:
  'Please provide a valid email address' }` when signup email is malformed
  (placed right after the required-fields check, before password/DB work).
- `server/test/validateEmail.test.js` *(new)* — 12 `node:test` cases covering
  the predicate (no new dependencies).
- `server/package.json` — added `"test": "node --test"` (the server had no test
  script).

### Verification
- `npm test` (in `server/`) → **12 passed / 0 failed**.
- `node --check server/src/routes/auth.js` and the helper → OK.
- Change is additive and behavior-preserving for all valid emails and for
  login (untouched).

### Scope notes
- Kept intentionally non-overlapping with other open draft PRs: normalization
  (trim/lowercase) is deliberately left out — that is owned by open PR #5.
  This PR only adds format *validation* via a self-contained helper (mirrors
  the `eventAuth.js` helper pattern from PR #6).

### Next smallest step
- Apply the same `isValidEmail` guard to any other email-accepting routes as
  they appear, and (separately) address the unsalted SHA-256 password hashing
  in `auth.js` — a real weakness, but it needs a migration path for existing
  hashes, so it warrants its own deliberate change rather than a drive-by.
