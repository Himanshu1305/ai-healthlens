# RESULTSFIX_REPORT — Results page: crash, missing summary, missing in-range explanations, clipped boxes

**Session date:** 2026-08-29 · **Scope:** Worker-only (results-rendering path).
**Deployed:** Cloudflare Worker `aihealthlens` Version `9e1547db` (readmyreport.com
+ www). No Edge Function change, no DB migration. **Rollback tag:** `pre-resultsfix`.

---

## What was reported

The founder hit "Application error: a client-side exception has occurred" viewing
`/results/68d4cd08-543d-4767-ab10-0b126afcb869`; it resolved on refresh. For the
same report: no report-level summary visible, no explanation for the one in-range
parameter (Platelet Count), and two "About retesting"-style boxes with content cut
off and no scrollbar.

## Diagnosis first (the hypothesis was tested, not assumed)

The prompt's working hypothesis — a single v3-shape mishandling causing all three
— was **rejected by evidence**. These are **four independent issues**:

1. **The crash was a transient client-side failure, not a data-shape throw.** The
   results page is a **server component**; a field read throwing during SSR would
   return **500**, but the `wrangler tail` evidence shows **200 for every
   request**. The exact live shape (pulled read-only from production: v3, BOTH
   `summary` + `reportSummary`, 3 analysis params — Hemoglobin `borderline_low`,
   RBC `low`, Platelet Count `normal` — over 18 `report_parameters`) renders
   through the pure build/synthesis path **without throwing**, and every field read
   on the page is null-safe (`?.`/`??`/typeof). The crash signature — 200 each
   time, resolves on a **hard refresh**, the same route re-requested 3× in 7s while
   cycling `/login → / → /pricing → /upload` (SPA navigation) — matches a **stale
   JS chunk / RSC-fetch error during client navigation after a deploy**, which
   Next surfaces as exactly this generic client exception. It could **not** be
   reproduced from the data shape; the honest structural fix is a per-section error
   boundary so no future client-render error can blank the page.

2. **The missing summary was gating, resolved by the crash fix.** The report-level
   summary is read (`buildReportSummary`) and gated behind the Pro `trendInsights`
   entitlement (decision #103). The founder is on `unlimited`, which unlocks it —
   so with the page no longer crashing, it renders. (If a session read briefly lags
   to `free` — decision #99 — the owner sees the calm lock; that is by design, not
   a bug.)

3. **The missing in-range explanation was a real, distinct bug.** The card read
   the explanation only for **flagged** rows (`enrich = realFlagged && p.matched`),
   so a **normal** matched parameter never showed its stored prose — even though
   Platelet Count had full `whatItMeasures`/`inPlainWords`/`whatYourValueMeans`.

4. **The clipped boxes were `LockedSection`.** An `absolute inset-0` unlock panel
   over a fixed-height placeholder block inside `overflow-hidden` clipped the panel
   (taller than the box at 390px) with no scrollbar.

## The fixes

| # | Fix | File(s) |
|---|-----|---------|
| 1 | **Per-section React error boundaries** wrap the summary + each parameter card; one bad section degrades to a calm S1–S8 note (muted, never red), the page never blanks. The urgent callout stays outside any boundary (T8). Greppable `[results-render-error]` log (interim; browser console, not wrangler tail — Sentry deferred). | `components/SectionErrorBoundary.tsx`, `app/(app)/results/[id]/page.tsx` |
| 3 | **`cardExplanation(p, analysisParam)`** — a pure helper that returns the explanation for ANY matched, non-`unparsed` parameter (incl. in-range). The card renders it for normal params. Direction chip + learn link stay flagged-only (density unchanged). | `lib/results/build.ts`, `app/(app)/results/[id]/page.tsx` |
| 4 | **Grid-stack `LockedSection`** — placeholders + overlay share one grid cell (`col-start-1 row-start-1`, `items-start`), so the box grows to fit the panel; nothing clipped, content from the top. | `components/LockedSection.tsx` |

## Regression matrix

| Area | Check | Result |
|---|---|---|
| Crash | Real-shape report renders with zero pageerrors (390 + 1280, incl. cold reload + no redirect chain) | ✅ `e2e/resultsfix-crash.spec.ts` 2/2 |
| Crash | Pure build/synthesis path never throws on the verbatim shape + every live shape + malformed/partial/unknown-flag | ✅ `tests/resultsfix-crash.test.ts` 11/11 |
| Summary | Renders for unlimited/pro/admin, locked for free; founder's own `unlimited` value asserted | ✅ `resultsfix-summary` test 6 + spec 2/2 |
| In-range | Platelet Count (normal) renders its explanation; unmatched/unparsed stay quiet | ✅ `resultsfix-inrange` test 6 + spec 2/2 |
| Scroll | Unlock panel (through CTA) fits inside its box, content from top, no h-scroll | ✅ `resultsfix-scroll` test 4 + spec 2/2 |
| Doctor PDF | Unaffected (same defensive guard + pure HTML→PDF path; already matched-gated) | ✅ `tests/resultsfix-downstream.test.ts` |
| Comparison | Reads `report_parameters` only (no AI output) — no gap | ✅ `tests/resultsfix-downstream.test.ts` |
| Assistant | Reads output fully defensively (try/catch → empty; matched-gated) | ✅ inspection + `resultsfix-downstream` |
| pii-strip | 22/22 + canary unchanged (no frozen file touched) | ✅ |

## Full sweep (all green simultaneously)

lint · tsc · **vitest 2040 passed / 3 pre-existing live-DB failures** (lesson #35,
`batch2-phase1` founder id on the fresh paid project) · verify:pii 22/22+canary ·
verify:content 0/0 · verify:seo 200 · verify:rls 7/7 · **Playwright 398 passed / 1
skipped / 0 failed** (site-coverage 0 orphans, mobile-density budgets met,
existing `synthesis-summary` gating unchanged) · production cf:build · deployed.

## The real gate (pending founder)

Automated tests seed the founder's exact shape and prove all four fixes at 390 +
1280, but only the founder can load their own authenticated report. Please reload
`https://readmyreport.com/results/68d4cd08-543d-4767-ab10-0b126afcb869` as a cold
load, signed in, and confirm: no crash, the summary is visible, Platelet Count
shows its explanation, and the unlock/retesting boxes are not clipped.

## Limitation stated plainly

The error boundary's `[results-render-error]` log lands in the **browser** console
(a client/hydration error), not `wrangler tail` — only an error that also throws
during SSR surfaces server-side. Sentry is deferred, so client-render monitoring is
interim: a recurrence is visible to a founder who opens dev tools, not passively in
server logs.
