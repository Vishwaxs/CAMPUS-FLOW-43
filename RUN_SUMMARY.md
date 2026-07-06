# Autonomous Run Summary

## Latest run — email normalization in auth

**Change:** Emails are now normalized (trim + lowercase) at signup and login so
authentication is case- and whitespace-insensitive.

### Why
`server/src/routes/auth.js` stored the raw `email` at signup and did an exact
`WHERE email = ?` match at login. Because SQLite's `UNIQUE` is case-sensitive by
default, this had two real defects:

- A user who signed up as `Foo@Bar.com` could **not** log in as `foo@bar.com`.
- Two accounts differing only by case (`a@b.com` / `A@B.com`) could both be
  created, silently bypassing the intended one-account-per-email guarantee.

### Files changed
- `server/src/routes/auth.js` — added a `normalizeEmail()` helper; applied it to
  the signup existence-check + insert and to the login lookup.
- `server/src/models/database.js` — `DB_PATH` is now overridable via the
  `DB_PATH` env var (defaults unchanged), enabling isolated test databases.
- `server/test/auth-email.test.js` — new; two `node:test` cases covering
  cross-casing login and case-variant duplicate rejection. No new dependencies.
- `server/package.json` — added `"test": "node --test"`.

### Verification
- `cd server && npm install` → ok
- `npm test` (server) → **2 passing / 0 failing**
- Seed accounts are already lowercase, so existing logins are unaffected.

### Next smallest step
Normalize email in the same way anywhere else user records are created/looked up
(none today outside `auth.js`), and consider adding basic email-format validation
at signup.
