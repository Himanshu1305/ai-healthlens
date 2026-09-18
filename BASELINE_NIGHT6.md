# BASELINE_NIGHT6.md — captured 2026-09-18 (before any Night-6 code)

Branch `night6-final` off `develop` at `4247710` (Night 5 + homepage redesign merged).
Environment: Windows 11 local (CI runs Linux — several residuals below are
Windows-only path-separator artefacts, not product bugs).

## Unit / integration (`npm test` → vitest run)
- Test files: **10 failed · 404 passed (414)**
- Tests: **15 failed · 4183 passed · 13 skipped (4211)**
- Pre-existing failures (the regression rule applies to everything else):
  - **Live-DB residuals** (need seeded prod Supabase — same as Night 5):
    `batch2-phase1` ×3, `cleanup-deletion` ×1, `cleanup-invoice-backfill` (suite).
  - **Windows path separators** (`lib\email\welcome.ts` vs `lib/email/welcome.ts`):
    `invoice-emails` ×6, `fixes4-emails` ×1.
  - **Windows `/tmp`**: `growth-content-pipeline` ×1 (`C:\tmp\content-brief.md`),
    `growth-keyword-gap` (suite, spawns `npx tsx … --refresh`).
  - **Windows ESM resolution**: `night5-doctor-pdf-hindi` ×1 — `regenerator-runtime/runtime.js`
    not resolvable from `lib/pdf/doctor-summary-pdf.ts` on this machine → shaper
    falls back; "Hindi PDF differs from English" assertion fails.
  - **Post-homepage-redesign drift**: `homepage-redesign` ×1 (comparison table 7 rows → 0).
  - **Source invariant**: `multipage-gating` ×1 (rate-limiter-before-create index check).

## Verifiers
- `verify:pii` → **PASS ✅** (canary detected)
- `verify:content` → **FAIL ❌ locally** — 2 T7 hits in `content/parameters/medication-notes.ts`.
  Cause: the file's intended T7 exemption uses `file.endsWith("content/parameters/medication-notes.ts")`,
  which never matches a Windows `\` path. On CI (Linux) this passes. Fixed in Night 6
  as a portability fix (separator normalisation — the checker is not weakened).
- `verify:seo` → **PASS ✅** — **389 content pages**

## Playwright
169 spec files; the webServer is `npm run build && npm run start` (fresh build per run).
A full-suite baseline run is prohibitively slow (~build + 169 specs × 2 retries);
as in Night 5 the full E2E regression + new `e2e/night6-regression.spec.ts` run
at FINAL VERIFICATION against one fresh build. Known stale spec noted now:
`e2e/lang-index.spec.ts` asserts 15 cards per language (there are 44 since LANG_EXPAND).

## Starting counts (for delta tracking)
- Combination rules: **80** (→ 100)
- English pattern pages: **33** (→ 50)
- Condition pages: **20** (→ 30)
- Locale message files: en, hi, te, ta, kn (→ + ml, bn, ar, es, pt)
- Meera language notes: hi, te, ta, kn (→ + ml, bn, ar, es, pt)
- Doctor PDF languages: en, hi (→ + te, ta, kn)
- Workflows on `ubuntu-latest`: 4 (→ `ubuntu-26.04`)
