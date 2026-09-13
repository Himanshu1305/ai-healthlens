# BASELINE_NIGHT4.md — captured 2026-09-13 (before any Night-4 code)

Branch `night4-hindi`, off `develop`. Everything this session builds is measured
against these numbers. Scope: Group A (Hindi parameter pages) → Group B (Meera in
Hindi) → Group C (results-page i18n wiring).

## Unit / integration (`npm test` → vitest run)
- Test files: **3 failed · 382 passed (385)**
- Tests: **4 failed · 3998 passed · 3 skipped (4005)**
- The 4 failures are PRE-EXISTING live-DB residuals — they need a seeded prod
  Supabase and fail in any local/CI run without it. NOT regressions to fix:
  - `tests/batch2-phase1.test.ts` ×3 — founder plan row + plan-constraint (live DB)
  - `tests/cleanup-deletion.test.ts` — founder accounts untouched (live DB)
  - `tests/cleanup-invoice-backfill.test.ts` — invoice RMR/26-27/0002 backfill (live DB)
- **Regression rule:** any test that PASSES here and FAILS at final verification is
  a regression to fix now (not log-and-move). The 4 above may remain failing.

## Verifiers
- `verify:pii` → **PASS ✅** (22/22 fixtures clean, canary detected)
- `verify:content` → **PASS ✅** (all gates 0 hits: page-duplication, content-v2,
  tumour-marker, pregnancy, foods hub, synthesis T2 / glossary)
- `verify:seo` → **PASS ✅** — **365 content pages checked**

## Playwright (`e2e/`)
155 spec files. The suite builds a fresh server (`npm run build && npm run start`,
~4 min) then runs 155 specs at 2 workers — the full baseline is deferred to FINAL
VERIFICATION against the freshly built server (running it twice is prohibitively
slow). Per-surface journeys + a new `e2e/night4-regression.spec.ts` run at the end.

## Starting counts (for delta tracking)
- Hindi parameter pages (`HINDI_PARAMETERS`): **44**
- English parameter pages (`PARAMETER_PAGES`): **172** (8 reviewPending / noindex)
- `locales/` message files: **en.json only** (no hi.json yet)

## Discovery (D1–D7) — see PROJECT_CONTEXT Night-4 entry for full detail
- i18n: next-intl v4, single locale, nested keys.
- Meera: langPref already plumbed end-to-end (Path 1).
- Results page + ParameterCard already use `getTranslations`; SystemResults +
  CompareSummary + a few stragglers still hardcoded.
- Group A set: 35 Hindi pages (derived 10, HOMA/insulin 4, CBC 10, oncology 11).
