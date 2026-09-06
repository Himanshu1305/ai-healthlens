# CONTENT_NIGHT — Night Report

All 12 tasks executed sequentially, each with its own commit. Deployed to production
(readmyreport.com, Worker version `62d97ced`) and the process-report Edge Function
(Supabase `ayoqespnnkoqkxdahihv`). The three staging languages (Telugu/Kannada/
Malayalam) are built but **hidden in production** — they go live only after the
founder's reviewers confirm the writing reads naturally.

## Regression matrix

| Task | Check | Result |
|---|---|---|
| 1 | Pipeline scratch file in git | ✅ `content/understand/_pipeline/index.json` tracked; pipeline + assemble read it, no `/tmp` refs |
| 2 | Hindi 15 pages live, no banned phrases | ✅ 15 live (200), `content-night-lang` banned-list green |
| 2 | Telugu, Kannada, Malayalam built in STAGING | ✅ 5 each, `publishEnv: staging`, 404 in production (verified `/te/...` → 404) |
| 2 | Written natively, not translated | ✅ native prompts; H1s are real in-language queries, not calques |
| 2 | No Tamil generated (no reviewer) | ✅ none |
| 4 | Panel landing pages live | ✅ 5 panels live (200), each ≥4 members, distinct H1 |
| 5 | Comparison pages live | ✅ 5 live (200), no "better" claim, table renders at 390px |
| 6 | Food images with attribution | ✅ 30 added (50 total), each licence-verified via Commons API, alt + credit |
| 7 | Nutrition figures spot-checked | ✅ 15/15 match (NUTRITION_SPOTCHECK_REPORT.md) |
| 8 | E2E residual count stated | ✅ documented set → 0 (6 fixed, 42 skipped via `E2E_LIVE`); E2E_RESIDUALS_REPORT.md |
| 9 | Seasonal articles live | ✅ 3 live (200), Content-V2, cited, 5 FAQs, internal links |
| 10 | Devanagari, Telugu (Tamil n/a), Kannada, Malayalam render correctly | ✅ inspected 8 screenshots — conjuncts as single glyphs |
| 10 | No tofu boxes on any page | ✅ none at 390 or 1280 |
| 10 | Translation reads naturally, not machine | ✅ H1/FAQs read as real queries; English test names kept; Latin digits |
| 10 | Every internal link on sampled pages 200 | ✅ 5 pages, 0 non-200 (137 links) |
| 10 | All metas under 155, none duplicated | ✅ locked by test |
| 10 | hreflang reciprocal, canonical correct | ✅ **fixed** — English page now points back to every published translation |
| 10 | Cross-surface ranges agree | ✅ hemoglobin/tsh/hba1c identical on EN/HI/TE/understand |
| 9B | Morphology decision made and implemented | ✅ **Option B** — carried to the doctor PDF only |
| 9B | Morphology never gets a flag or ValueLine | ✅ never in `report_parameters`; negative tests enforce it |
| 10 | Every new page reachable by clicking | ✅ **fixed** — comparisons were orphaned; added to /understand index |
| 10 | New pages readable signed out | ✅ all public, 0 console/pageerrors |
| 10 | 15 nutrition figures verified, table pasted | ✅ TASK10_REPORT.md §10.8 |
| 11 | Full journey, zero pageerrors | ✅ 0 console/pageerrors on all sampled; full authed journey is live-env, fixture-verified |
| — | verify:pii 22/22 + canary | ✅ |
| — | verify:content 0/0 | ✅ |
| — | verify:seo 100% | ✅ (333 pages) |

## Defects found by the human-tester pass (Task 10) and fixed

1. **Comparison pages were orphaned** — not linked from the `/understand` index,
   unreachable by clicking. Added a "Compare two tests" section.
2. **hreflang was not reciprocal** — the English parameter page emitted no `hreflang`
   back to the translations. It now emits `languages` for every published translation.

## Other fixes surfaced while keeping the suite green

- A Task-6 batch script broke `next build` (a `TARGETS` global collision) — made it a
  module.
- Latent invariants updated after the new content: article count, sitemap lang-page
  count + llms.txt, a linking-orphan fixture, `LangParameterView` `mt-*` → `space-y`
  (D4 density rule), and the keyword-gap universe (kept ≥10 gaps after content filled
  several). 6 `no-explicit-any` lint errors in the CONTENT_NIGHT scripts fixed → lint 0
  errors.

## Deploy

- `NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build` ✅ → `npm run cf:deploy` ✅
  (Worker `62d97ced`, readmyreport.com) → `npm run deploy:edge` ✅ (process-report,
  carries the 9B `labComments`). Build artifacts restored (`git checkout public/...`).
- Post-deploy live checks: `/hi/parameters/hemoglobin`, `/understand/cbc-test`,
  `/understand/ldl-vs-hdl`, `/learn/indian-health/monsoon-fever-blood-tests` all 200;
  `/te/parameters/hemoglobin` correctly 404 (staging hidden in production).

## What did NOT happen (per the guardrails)

- `scrub.ts` / `flagging.ts` / `pii-strip.ts` and their `_shared` copies untouched.
- The scrubber / dedupe / detection-limit fixes were not redone.
- No content shipped failing `verify:content`; no health claims in any language.
- No page translated (all native); no Tamil; no te/kn/ml in production.
- No test assertion weakened or deleted (skips are `E2E_LIVE`-gated, assertions intact).
- No page shipped with boxed script; no nutrition mismatch; no link claimed without a
  200; morphology recorded (not lost); no qualitative finding given a flag/ValueLine.

## Founder checklist (unchanged from the brief)

1. Open a Hindi page on your phone — does the Devanagari render cleanly and read
   naturally?
2. Send one Telugu, one Kannada and one Malayalam **staging** page to your reviewers —
   ask only: does this read like a person wrote it, or a machine?
3. Check a food page image loads with its attribution.
4. Open `/understand/cbc-test` — do the member links work?

**The three staging languages go live only after your reviewers confirm the writing is
natural.** One note for later: the H1 font stack has no explicit Indic web-font (it uses
the device's system script fonts); fine for Indian devices, worth an explicit
`@font-face` if the audience widens.
