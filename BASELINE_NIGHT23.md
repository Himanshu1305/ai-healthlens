# BASELINE_NIGHT23.md — captured 2026-09-13 (before any Night 2+3 code)

Branch `night23-combined`, off the merged Night-1B work (PR #3). Everything this
session builds is measured against these numbers.

## Unit / integration (`npx vitest run`)
- Test files: 3 failed · 353 passed (356)
- Tests: **4 failed · 3853 passed · 3 skipped (3860)**
- The 4 failures are PRE-EXISTING live-DB residuals (batch2-phase1 ×3,
  cleanup-deletion, cleanup-invoice-backfill) — need a seeded prod DB; not
  regressions to fix. Any test passing here and failing at final verification IS.

## Starting counts
- Combination rules: **28** (target this session → 60)
- Parameter pages: **164**

## Verifiers
- `verify:pii` → PASS ✅
- `verify:content` → PASS ✅ (T2 / glossary hits 0)
- `verify:seo` → PASS ✅ — **364 content pages**

## Playwright
Gated authed journeys require SUPABASE creds + E2E_LIVE + a server built with the
anon key; public journeys run against the dev server. Full-regression + night1b
specs were 10/10 green at the end of Night 1B. Re-run at final verification.

## Manual DDL pending (Supabase Studio — cannot run from here)
- `NOTES_MISSING_PARAMETERS.sql` (Night 1)
- `NOTES_METHOD_COLUMN.sql` (Night 1B)
- `NOTES_FALLBACK_CACHE.sql` (created in Task 5)
The code paths depending on these are dormant-safe (catch + null/no-op) until applied.
