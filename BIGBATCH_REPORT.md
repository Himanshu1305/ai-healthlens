# BIGBATCH_REPORT.md — nav fixes, e2e sweep, food pages, parameter food sections

**Session:** BIGBATCH · **Date:** 2026-09-04 · **Status:** BUILT & DEPLOYED
**Branch:** `develop` · **Rollback tag:** `pre-bigbatch`
**Peers:** `PROJECT_CONTEXT.md` decision 190, lessons 103–104.

## Deploys

- **Part A** (nav + copy + consent sweep): Worker Version **02e673f2**.
- **Part B** (food pages + parameter sections + Meera context): Worker Version
  **d52a3143**. No Edge Function change (Part B is all Next app + agent).

## Regression matrix (§9.2)

| Area | Check | Result |
|---|---|---|
| Nav | Dropdown stays open on the trigger→panel hover path | ✅ 150ms close delay; journey `mouse.move` traverse stays open |
| Nav | All Parameters link present (both viewports) | ✅ mega menu + mobile accordion, → /parameters |
| E2E | Consent-gate failures cleared | ✅ 0 /consent or /login bounces after the 57-spec sweep |
| Copy | Search placeholder says "parameters" | ✅ "Search parameters — try haemoglobin, HbA1c, cholesterol" |
| Copy | Consent label says "reminders" | ✅ "Email me reminders"; no "Email me my results" |
| Food pages | 48 pages live, all 200 | ✅ spot-checked /foods/spinach, /foods/bitter-gourd live 200 |
| Food pages | No health claim on any page | ✅ validateFoodPage banned-phrase guard + food-pages.test |
| Food pages | No uncited figure | ✅ every nutrient cited ICMR-NIN/USDA; prose figures bracketed |
| Food pages | All link to hubs (where mapped) + a parameter | ✅ links built from the mesh (never invented) |
| Parameter sections | Cited and visible; only real connections | ✅ iron-studies + vitamins/minerals; uric-acid "mindful"; E3 elsewhere |
| Sitemap | Food URLs = 5 hubs + 48 pages | ✅ 53 food URLs |
| Meera | Aware of food pages | ✅ foodHub per parameter + FOOD QUESTIONS prompt rule |
| verify:content | 0/0 | ✅ |
| verify:seo | 100% (264 pages) | ✅ |
| verify:pii | 22/22 + canary | ✅ |
| verify:rls | 7/7 | ✅ |
| build | 334 static pages | ✅ |

## Part A — nav, copy, consent sweep

- **Nav hover-intent (1.1):** the mega menu closes on JS `onMouseLeave` and had an
  8px `translate-y-2` gap between the trigger and the panel — the menu closed the
  instant the cursor crossed the gap. Fix: a 150ms close DELAY (well under the 300ms
  ceiling), cancelled on re-entry, cleared on unmount. (JS-driven → delay, not a CSS
  bridge.)
- **All Parameters (1.2):** a top "All parameters →" link in the desktop mega menu
  and the mobile accordion (→ /parameters).
- **Copy (Phase 2):** all three items were already correct (earlier sessions) —
  confirmed with `tests/bigbatch-copy.test.ts` and asserted the old strings ("Search
  tests", "Email me my results", "You're in") are gone.
- **Consent sweep (Phase 3):** `seedOnboardingConsent` added to 57 authenticated
  specs. A full `test:e2e` afterward: **534 passed / 34 failed / 2 flaky / 2 skipped**
  with **0** consent/login bounces. The 34 residuals are pre-existing, non-consent,
  local-environment failures the gate was masking — see the PROJECT_CONTEXT Open Item
  (upload pipeline can't run locally, seeded-data UI mismatches, a stale RANGES-era
  "encrypted vault" assertion, contention flake). No assertion was weakened.

## Part B — generation statistics

- **Model:** `gemini-flash-latest` (1.5-flash and 2.5-flash are retired for new keys).
- **Foods generated:** **48 / 48**, **0 validation failures**.
- **API cost:** ≈ **$0.0143** total (tokens in 20,394 / out 42,413, Flash pricing).
- **`/tmp/generation-failures.log`:** empty (header line only — nothing failed).
- **Tiers:** T1 iron cluster (10), T2 blood-sugar cluster (7, composition-only — no
  glucose claims), T3 lipid/heart (7), T4 dairy/D (4), T5 fruits & vegetables (20).

Each page: ≥8 cited nutrients, 5 FAQ, ≥1 real parameter link built from
`content/foods/food-mesh.ts`, title ≤60, meta 120–155. Gemini produced only the
nutrition table + FAQ; the script constructed the title/meta/opening/sources and the
parameter links, so no connection is invented and the SEO shape is deterministic.

**Figure accuracy:** the per-100g nutrition figures are Gemini-sourced ICMR-NIN /
USDA values. The validator proves a citation EXISTS, not that the NUMBER is correct.
Spot-checks (spinach, bitter gourd) matched published USDA values, but a full
source-table spot-check is recommended before a major content pass (as FOODS lesson
100). This is logged as a continuation item.

## Parameter food sections (Phase 7)

Added a cited "Foods that provide X" card to the iron-studies group (serum-iron,
ferritin, TIBC, UIBC, transferrin, transferrin saturation) and folate / vitamin-c /
vitamin-a / vitamin-e / potassium / zinc / phosphorus — reusing the food pages'
cited figures (richest 4). `uric-acid` shows an honest "Foods to be mindful of"
note (purines), never an eat-list. Parameters with no mapped connection (enzymes,
hormones, tumour markers, urinalysis) get NO section (E3). The five hub-linked
parameters keep their existing FoodSummaryCard — a parameter never shows two cards.

## Meera (the session MUST-NOT)

Meera is no longer unaware of food pages: `lib/ai/agent-context.ts` adds a `foodHub`
slug per parameter (the five hub-linked + the iron-studies group), surfaced in the
report-values block as `foods: readmyreport.com/foods/<hub>`, and the agent system
prompt gained a FOOD QUESTIONS rule — she points to the cited food list and may name
rich foods, but states what foods CONTAIN and never says "eat X to fix/lower".

## Tests added

`bigbatch-nav`, `bigbatch-copy`, `food-pages`, `bigbatch-parameter-food` (vitest);
`bigbatch-nav-journey`, `bigbatch-food-journey` (e2e, both viewports, DB fixtures);
`e2e/seed-consent.ts` helper. All green.

## What was NOT done / continuation

- Food-page figures need a source-table spot-check (Gemini-sourced).
- The 34 pre-existing non-consent e2e residuals (upload pipeline, stale copy, flake)
  remain Open Items — they predate BIGBATCH and are documented.
- Food sections are on the mapped nutrient parameters only; the rest of the ~145
  have no food connection by design (E3).
