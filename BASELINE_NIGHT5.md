# BASELINE_NIGHT5.md — captured 2026-09-14 (before any Night-5 code)

Branch `night5-complete`, off `develop` **after the Night 4 merge (PR #6)** — so the
Night-4 foundation (locales/hi.json, Meera-Hindi, results-page i18n) is present, which
Tasks 4/23/24 explicitly extend. 8 groups, 28 tasks.

## Unit / integration (`npm test` → vitest run)
- Test files: **3 failed · 384 passed (387)**
- Tests: **4 failed · 4015 passed · 3 skipped (4022)**
- The 4 failures are PRE-EXISTING live-DB residuals (need a seeded prod Supabase),
  NOT regressions to fix:
  - `tests/batch2-phase1.test.ts` ×3 — founder plan row + plan-constraint (live DB)
  - `tests/cleanup-deletion.test.ts` — founder accounts untouched (live DB)
  - `tests/cleanup-invoice-backfill.test.ts` — invoice backfill (live DB)
- `tests/sessionA-refunds.test.ts` intermittently times out in `afterAll`
  (`sql.end()` on a live Postgres pool) — all 9 of its tests pass; environmental.
- **Regression rule:** any test that PASSES here and FAILS at final verification is a
  regression to fix now. The 4 above may remain failing.

## Verifiers
- `verify:pii` → **PASS ✅** (22/22 fixtures, canary detected)
- `verify:content` → **PASS ✅** (all gates 0 hits)
- `verify:seo` → **PASS ✅** — **365 content pages**

## Starting counts (for delta tracking)
- Combination rules: **60** (target this session → 80)
- English pattern pages: **20** (→ 30, +3 new pattern pages in Task 28 = 33)
- Condition pages: **8** (→ 20)
- Hindi parameter pages: **79**
- Oncology/tumour markers: batch 2 adds 7 reviewPending pages (Group C)
- Locale message files: en.json, hi.json (→ + te.json, ta.json, kn.json in Task 24)

## Playwright
155+ spec files; full baseline deferred to FINAL VERIFICATION against a freshly
built server (build+run twice is prohibitively slow). Per-surface journeys + a new
`e2e/night5-regression.spec.ts` run at the end.

## Pre-session infra checks (manual — Task 27 documents status)
- Sentry DSN + Google Search Console service account: require dashboard credentials;
  cannot be done from Claude Code. Status noted in PROJECT_CONTEXT at Task 27.
