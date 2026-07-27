# Run summary — 2026-07-27 (verification/triage)

## What this run did

Verified last night's change (PR #12, `fix(auth): salted scrypt password
hashing with transparent legacy upgrade`) and made one small, directly
related corrective fix.

## Verification of PR #12

Re-checked from a fresh clone of the PR branch (`claude/gallant-hawking-40a057`):

- `node --check` on `passwordHash.js` and `auth.js` → OK
- `npm test` (`node --test`, in `server/`) → **7 passed / 0 failed** — matches the PR's own claim exactly
- Read `passwordHash.js` end to end: salted scrypt hashing, constant-time
  comparison via `crypto.timingSafeEqual` on decoded buffers, and a legacy
  unsalted-SHA-256 acceptance path that flags `needsUpgrade` correctly
- Read the `auth.js` integration: `login` re-hashes on `needsUpgrade` before
  issuing a session; `signup` always writes a fresh scrypt hash
- **End-to-end** (throwaway copy of `campus_flow.db`, real server on an
  ephemeral port; tracked DB restored via `git checkout` afterward, verified
  byte-identical by checksum): seeded `admin@campus.edu` / `pass123` →
  `200` login; wrong password → `401`

**Verdict: correct, no regressions. Ready to merge.**

## Corrective fix made this run

`server/src/seeds/seed.js` was still hashing demo-account passwords with the
old local unsalted-SHA-256 helper instead of the new `hashPassword` from
`lib/passwordHash.js` — meaning every fresh seed kept writing legacy hashes
that only became scrypt after a first login. This was PR #12's own
documented "next smallest step." Fixed by importing and using the shared
`hashPassword`; the local SHA-256 helper is removed as dead code.

Verified: `node --check` clean, full `npm test` still 7/7 passing, and an
end-to-end reseed + login against a throwaway DB copy confirms freshly
seeded accounts authenticate immediately via the scrypt path (no
`needsUpgrade` round-trip needed). Real `campus_flow.db` was untouched by
this verification (checked out back to its tracked state, checksum-matched).

## Standing gridlock (unchanged from prior runs)

Nothing has ever merged to `master` here. Verified, non-overlapping draft
PRs keep stacking: #3 (db-untrack), #4 (health test), #5 (email normalize),
#6 (event authz), #7 (email validation), #10 (error handling), #12
(password hashing). #5 and #7 touch adjacent lines in the same `signup`
handler — merge #5 first, then rebase #7. The rest are independent.

Cross-repo (unchanged since the 2026-07-25/26 triage runs): bilingual-cms
PR #35 is the smallest safe merge there. vv-s-portfolio still needs an
owner decision on why `main` doesn't reflect the merged rebuild work.
unieasy-web-platform's `master` hasn't moved since 2026-03-20; PR #7
unblocks its red CI.

## Next smallest step

Merge order, oldest-first where independent: #3, #4, then #5 → #7 (rebase),
then #6, #10, #12 (this run — now includes the seed.js follow-up), then
this triage PR. No new feature work is queued; the backlog is entirely a
merge bottleneck, not a lack of fixes.
