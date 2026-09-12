# BASELINE_NIGHT1.md — captured 2026-09-12 (before any Night-1 code)

Everything built tonight is measured against these numbers. Branch:
`night1-foundation` (off `develop`, which is 74 commits ahead of `main`).

## Unit / integration suite (`npx vitest run`)

- **Test files:** 3 failed · 340 passed (343 total)
- **Tests:** 4 failed · 3757 passed · 3 skipped (3764 total)

### The 4 failing tests are PRE-EXISTING live-DB residuals (not code defects)

They require a live Supabase connection + a seeded production dataset; they fail
in any local/CI run without those. Documented across prior sessions
(Session 4, BUGFIX). They are NOT a Night-1 regression baseline to fix:

- `tests/batch2-phase1.test.ts` ×3 — founder plan row + plan-constraint (live DB)
- `tests/cleanup-invoice-backfill.test.ts` — invoice RMR/26-27/0002 backfill (live DB)
- `tests/cleanup-deletion.test.ts` — test-account cleanup / founder untouched (live DB)

**Regression rule for tonight:** any test that PASSES here and FAILS at final
verification is a regression to fix. The 4 above may remain failing.

## Verifiers

- `verify:pii` → **PASS ✅** (fixture-22: 16 planted tokens, 0 leaked; canary detected)
- `verify:content` → **PASS ✅** (synthesis T2 / glossary hits: 0)
- `verify:seo` → **PASS ✅** — **361 content pages checked, 100%**

## Playwright (`e2e/`)

153 spec files. Most authenticated journeys are gated with `test.skip` unless
`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` + `E2E_LIVE` are set, and all run
against a built server (`npm run build && npm run start`, or `PW_REUSE_SERVER=1`).

- Runnable baseline this conversation: `e2e/full-regression.spec.ts` — **6 passed**
  (public + authenticated × mobile + desktop) against a live-seeded dev server.
- Full-suite playwright baseline is re-run at FINAL VERIFICATION against the
  freshly built server; per-task journeys are run where feasible.

## Indexed page count (SEO canonical)

**361** indexed pages (the non-negotiable floor for Task 10: no existing
`/parameters/[slug]` URL may change).
