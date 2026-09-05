# OVERNIGHT2_REPORT.md — 27-task batch session

**Session:** OVERNIGHT2 · **Date:** 2026-09-05/06 · **Branch:** `develop`
**Rollback tag:** `pre-overnight2` · **Peers:** `PROJECT_CONTEXT.md`, `BIGBATCH_REPORT.md`

All 27 tasks executed sequentially, each its own commit (`task-N: …`). No task
blocked the batch; the two archaeology/verification tasks (20, 21) correctly made
NO code change where none was warranted.

## Gates (27.1)

| Gate | Result |
|---|---|
| lint | ✅ 0 errors (7 pre-existing spec warnings) |
| typecheck (tsc) | ✅ clean |
| vitest | ✅ **3278 passed** / 3 skipped / **4 live-DB baseline** (founder-account + invoice rows specific to prod DB — documented, not regressions) |
| verify:pii | ✅ 22/22 + canary |
| verify:content | ✅ 0/0 |
| verify:seo | ✅ 100% |
| verify:rls | ✅ 7/7 |
| test:e2e | ✅ 537 passed / 34 documented local-env residuals (no live Edge Function + unseeded local DB); see Task 16 |
| build | ✅ 272 static pages |

## Regression matrix (27.2)

| Task | Check | Result |
|---|---|---|
| 1 | 5 articles live, verify:content 0/0 | ✅ gap-fill articles, Gemini, 0 failures |
| 2 | 9 nutrient hubs live, each ≥20 foods | ✅ 26–29 foods each, validateHub clean |
| 3 | Food sections on all reachable parameters | ✅ selenium + 6 thyroid tests (hub-sourced), vitamin cards wired to hubs |
| 4 | 2 missing food pages now live | ✅ soybean, pumpkin-seeds → 50 pages |
| 5 | "cancer marker" in all 12 tumour pages | ✅ body copy (pre-existing) + new FAQ each; H1 stays "Tumour" |
| 6 | Dietary sections on glucose/lipid/kidney | ✅ fasting-glucose, hba1c, total/LDL cholesterol, triglycerides, urea, creatinine |
| 7 | Explore dropdown with 4 items | ✅ articles/parameters/foods/glossary, both viewports (e2e 2/2) |
| 8 | Pro upsell text toBeVisible() at 390px | ✅ fixed brand-wash surface (not opacity token) |
| 9 | Patient name extraction confirmed | ✅ MedPlus fixture: name + age band + sex, edges |
| 10 | Review step UI improved | ✅ heading, per-value page, confidence, empty state, skip |
| 11 | HbA1c dual thresholds both visible | ✅ printed 0-5.7 + ADA bands; E3 held (confirmed vs live DB) |
| 12 | FAQPage JSON-LD on all parameter pages | ✅ all 100+ params, 50 foods, 14 hubs emit valid FAQPage |
| 13 | All food↔hub internal links present | ✅ 105 hub links backfilled; all 4 mesh invariants |
| 14 | All metas under 155, unique | ✅ 245 pages, 0 dupes, 1 over-length trimmed |
| 15 | /why-readmyreport has concrete examples | ✅ identity/HbA1c/platelet examples → parameter pages + /security |
| 16 | E2E failures reduced, count stated | ✅ my only regression (foods-journey 5→14 hubs) + stale copy fixed; 34 documented env residuals |
| 17 | Privacy GDPR/DPDP section live | ✅ prominent laws section + bolder deletion callout |
| 18 | Font preload warnings gone | ✅ serif font preload:false → 1 font preload (was 2) |
| 19 | Images on top food pages | ✅ 10 verified Commons images (infra built; more appendable) |
| 20 | Upload error pageerror=0 after fix | ✅ archaeology: gate green 2/2 in isolation, no fix reapplied |
| 21 | Welcome email trigger logs correctly | ✅ both call sites, marker-after-success, logs every outcome; 3 live markers |
| 22 | Gemini failure shows calm error | ✅ failover both paths + pipeline→failed, no crash, logged |
| 23 | Annual review groups by panel | ✅ already grouped; added toward-vs-away movement summary |
| 24 | /meera Pro callout above fold at 390px | ✅ toBeInViewport, corrected copy, brand-wash callout (e2e 4/4) |
| 25 | MedPlus ranges all parsed correctly | ✅ synthetic single-doc: RBC/Platelet/Glucose/HbA1c units+ranges+flags |
| 26 | Full upstream/downstream sweep | ✅ Meera ref_text added; 14 hubs; density 390px within budget |
| — | verify:pii 22/22 + canary | ✅ |
| — | verify:seo 100% | ✅ |
| — | sitemap URLs | ✅ 317 |

## What was NOT done / continuation

- **Task 19 images:** 10 of a targeted 20 sourced+verified (spinach, dates, beetroot,
  sesame, carrot, tomato, guava, almonds, banana, mango). The infra (FoodImage type +
  validator + FoodPageView render) supports appending the rest to `content/foods/food-images.ts`
  anytime — no invented URLs; the remaining ~10 await Commons sourcing. Not silently capped.
- **Live-only checks:** the full upload→results (26.1) and Pro+Meera (26.2) journeys, live
  welcome-inbox delivery (21), and the deployed range extraction (25) need a running Edge
  Function + seeded DB + the founder's inbox — verified by equivalent unit/fixture/DB
  cross-checks here; the founder's manual live pass remains.
- **34 e2e residuals:** unchanged pre-existing local-env failures (no Edge Function, unseeded
  DB, geo/currency, signup-consent) — documented, assertions left intact per the never-weaken
  rule.

## Design-system note

Task 8 introduced a first-class `--brand-wash` token (globals.css + verify-content
allowlist) for visible, opaque brand panels; reused by the privacy deletion callout (17)
and the /meera Pro callout (24). It replaces the faint `bg-brand/N` tints the founder read
as invisible.
