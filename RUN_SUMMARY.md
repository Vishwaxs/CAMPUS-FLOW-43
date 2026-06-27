# Deep-work run summary

## 2026-06-27 — Untrack committed SQLite runtime database

### What changed
- Removed `server/campus_flow.db`, `server/campus_flow.db-shm`, and
  `server/campus_flow.db-wal` from version control (`git rm --cached`, files
  kept on disk).
- Added `server/*.db-journal` to `.gitignore` to cover SQLite's rollback
  journal (same class of runtime artifact).

### Why
The SQLite database is a runtime artifact, not source. The README already
documents it as "SQLite database (auto-created)" and `server/src/models/database.js`
recreates the schema on first run via `new Database(DB_PATH)` +
`CREATE TABLE IF NOT EXISTS`; `npm run seed` repopulates data. A `.gitignore`
rule for these files already existed, but the files were committed before the
rule was added and were never untracked — so git kept versioning a ~1.2 MB
binary (mostly a 964 KB WAL) that churns on every run. This already produced a
merge conflict once (commit `044f7a1` "Resolve merge conflict: discard local DB
files"). Untracking it stops the churn and prevents future conflicts.

### Verification
- `git check-ignore` confirms all three files are now ignored.
- Files remain on disk, so any running server is unaffected.
- No source code changed, so the build is unaffected.

### Repo state
- Branch: `claude/gallant-hawking-fqv361`
- This is the first automated change to this repo (prior runs marked it
  "nothing to action"); it avoids the duplication loop seen in the other repos.

### Next smallest step
- Add a minimal smoke test for the server: hit `/api/health` and assert
  `{ status: "ok" }`. The repo currently has no `test` script or test files.
