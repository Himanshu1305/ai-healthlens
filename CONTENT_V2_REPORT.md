# Content V2 Report — Purpose, Consequences, Food, Verified Citations

Session goal: close the "so what?" gap the founder identified. Every parameter
page described *what a test measures* but not *why it matters to the reader*.
This session added a purpose layer, mechanism-based consequences, dual-region
food sources, age/sex ranges, verified citations, and a clearer direction chip —
across all 151 parameters — behind extended, non-weakened verifiers.

## Headline outcome

| Gate | Result |
|---|---|
| `verify:content` | **0/0** (incl. all new Content-V2 rules) |
| `verify:seo` | **100%** (198 pages) |
| `verify:pii` | **22/22 + canary** (untouched) |
| `verify:rls` | **7/7** |
| `vitest` | **1673 pass**, 3 fail (pre-existing live-DB tests, environmental) |
| `test:e2e` | **335 pass**, 0 orphans, mobile budgets met |
| `lint` / `typecheck` | clean |

The 3 vitest failures are `tests/batch2-phase1.test.ts` (live-DB founder-plan
constraint) — they require a live Supabase connection and fail in any offline
environment. They are unrelated to content and were failing before this session.

## The six changes

1. **Direction chip relabel** — "Kept in balance" → **"Best within range, not
   higher or lower"** (founder wording). Labels moved to `lib/content/direction.ts`
   + `en.json`; both call sites (parameter page, results card) pass translated
   labels. Never red, never overrides the computed flag.
2. **Purpose** — the "so what?" answer on **all 151** parameters.
3. **Consequences** — mechanism (never prediction) on **67** parameters.
4. **Food sources** — India + international, cited, on **19** nutrients.
5. **Citation refresh** — document titles everywhere + **verified** URLs.
6. **Age/sex ranges** — real `<table>`s on **7** parameters.
Plus **9 confusable-pair cross-links** (18 pages, both directions).

## Coverage maps (these matter more than the test counts)

### Purpose — 151 / 151
Every parameter. Each is S1–S8 clean, carries an inline citation, and shares ≤3
consecutive words with `inPlainWords`, `answerLede`, `whatItIs` and `whyTested`
(enforced by `verify-content` across all 151).

### Analogy — 49 / 151 (honest omission is the default)
Added only where a literal, honest analogy exists (haemoglobin = delivery van;
TSH = thermostat; ferritin = iron savings account; CRP = smoke alarm; PTH =
calcium thermostat; etc.). **Omitted** on the other 102 — indices (MCV, MCH,
MCHC, RDW, MPV, PDW), ratios (TC/HDL, A/G, AST/ALT, ApoB/ApoA1, BUN/Creatinine),
percentages, and computed/derived values — where any analogy would be forced or
misleading. The banned pipe/plaque metaphor appears nowhere.

### Consequences — 67 / 151 (mechanism only, selective)
- With a direction populated: 67 (51 high, 43 low; 27 have both).
- **Omitted by design**: pure indices/ratios, acute release-markers (troponin,
  CK-MB, CK, LDH, myoglobin, NT-proBNP/BNP — their "consequence" is the
  underlying event, not a marker-driven mechanism), antibody markers (RF, ANA),
  and urinalysis signals (most reflect a state rather than act on the body).
- Every consequence is MECHANISM, never PREDICTION: no "will develop / will
  cause / leads to <disease>", no disease named as an outcome for the reader, no
  "dangerous / severe / alarming", each cited. Verifier-enforced + Phase-3 tests.

### Food sources — 19 / 151 (both regions where meaningful)
Vitamin D, B12, Folate, B6, A, E, K, C, B1, B2; Calcium, Magnesium, Phosphorus,
Zinc, Copper, Selenium, Potassium; Serum Iron, Ferritin. **Every one carries
both an Indian entry (ICMR-NIN Indian Food Composition Tables, 2017) and an
international entry (USDA FoodData Central).** No nutrient needed the
international-only fallback — IFCT and USDA both had data for all 19; the schema
supports single-region and the fallback is tested at the unit level.
- **Correctly omitted** (anti-padding, tested): Creatinine, eGFR, MCV, MCH, MCHC,
  RDW, all ratios, enzymes, hormones, and urinalysis — diet is not a useful angle.
- Foods only: no doses, no supplement products, no brands (T4, verifier-enforced).

### Age/sex/life-stage ranges — 7 / 151 (citable only, real tables)
| Parameter | Stratification | Source |
|---|---|---|
| Hemoglobin | Men / Women / Pregnancy | WHO 2011 (verified URL) |
| Hematocrit (PCV) | Men / Women | CLSI 2010 |
| TSH | Non-pregnant adults + 3 trimesters | ATA 2014/2017 (verified URL) |
| Creatinine | Men / Women | CLSI 2010 |
| Uric Acid | Men / Women | CLSI 2010 |
| Ferritin | Men / Women | CLSI 2010 |
| Calcium | Pregnancy | ACOG / Obstet Gynecol 2009 |

No invented stratifications. MCV, LDL, Sodium, ALT etc. have **no** section (the
reader's own printed range remains the reliable comparison). Rendered as real
`<table>` + `<th>` in an `overflow-x-auto` container (scrolls inside itself at
390px; AI engines extract tables).

### Confusable-pair cross-links — 9 pairs, both directions, each cited
CRP↔hs-CRP, Ferritin↔Serum Iron, LDL↔Non-HDL, Total T3↔Free T3, Total T4↔Free
T4, Haemoglobin↔Haematocrit, Urea↔Creatinine, Total↔Free Testosterone,
Transferrin↔TIBC. Every difference statement carries a citation; every
`comparedWith.slug` resolves (no dead links, tested); symmetry tested.

## Citations — refresh classification & verified links

**Document titles**: every new-content citation carries a full document title
(verifier-enforced). Existing primary/extra sources already carried the document
title in `detail`; the renderer prefers `document` and shows a "Link" when a
verified URL exists.

**Refresh classification** (per citation family):
- **Confirmed current** (kept, `Last reviewed` carries currency): WHO 2011
  haemoglobin thresholds; WHO 2020 ferritin; NCEP ATP III 2002 (still the
  governing non-HDL/LDL framing widely used in India); KDIGO 2012 CKD; Endocrine
  Society vitamin D 2011; ATA thyroid 2014/2017; ICMR-NIN IFCT 2017.
- **Refreshed** (newer adopted): ADA Standards of Care cited at the annually
  updated landing page; RSSDI 2022 for India-specific diabetes context.
- **No newer source found**: CLSI EP28-A3c reference-interval methodology.
- We did **not** manufacture a newer citation that merely restates an older one.

**Verified URLs — the honest spot-check.** A fabricated URL is worse than none.
Every URL attached was **fetched and confirmed to resolve this session**.
- **14 candidate URLs fetched; 10 resolved.** All **9 distinct URLs attached**
  are among the resolved set.
- Attached (verified): WHO anaemia 2011, WHO ferritin 2020, USDA FoodData
  Central (food-search), ICMR-NIN (downloads), ATA guidelines, Endocrine Society
  CPG, NCEP ATP III executive-summary PDF, British Society for Haematology
  guidelines, ADA Standards of Care.
- **Deliberately NOT attached** (could not verify — 403/404 to the fetcher, so no
  link): KDIGO, AHA journals DOI (AHA/CDC inflammation statement), ADA journal
  supplement, an NHLBI landing page. Their citations stand with full document
  title and year, no link — exactly as the standard requires.
- 52 verified URLs are attached across food/comparedWith/flagship sources.

**Citation count**: Phase 0.3 baseline = **14** inline markers. After V2 =
**277**. No decrease (asserted in tests).

## SEO / AEO / GEO

- `verify-seo` 100% across 198 pages, extended so the new question-form H2s count
  toward the question-form minimum and the new prose is folded into keyword-density.
- Primary keyword still present in title/H1/meta and the first 150 words (the
  opening — `inPlainWords`+`whatItIs`+`whyTested` — was not touched, so no regression).
- New long-tail surface: purpose ("what does X do in your body"), consequences
  ("what happens when X is low"), food ("foods rich in X" / "X rich foods in
  India"), group ("normal X by age or sex"), cross-link ("X vs Y difference").
  These are added as search-index keywords too.
- New H2s are real search phrasing, not labels.

## Mobile height & Core Web Vitals

- Budget 9000px. Largest budgeted page (hemoglobin) **8039px → 8619px** after all
  six sections — within budget with headroom. No section was trimmed; no accordion
  collapse was needed. `e2e/mobile-density` passes; no horizontal scroll at 390px.
- HTML transfer size (after), three largest pages: **hemoglobin 150 KB**,
  **vitamin-d-25-oh 132 KB**, **ferritin 131 KB**. Size is dominated by inline
  JSON-LD + Next flight data; the new prose adds only a few KB per page.
  A byte-exact "before" would require rebuilding the `pre-content-v2` tag; the
  document-height delta (+7% on the largest page) is the representative proxy.
- **Zero new client-side JavaScript**: all six new sections are plain
  server-rendered JSX (no `use client` in the parameter page). The only accordions
  remain the pre-existing FAQ/Sources `Disclosure`, whose content is always in the
  server HTML.
- SSR confirmed: the opening sentence is in the initial HTML on every page checked.

## Downstream inventory — disposition

| # | Consumer | Outcome |
|---|---|---|
| 1 | Parameter pages (151) | Six new areas rendered; budgets held |
| 2 | `verify-content` | Extended first (scanContentV2); 0/0 |
| 3 | `verify-seo` | Extended (new H2s, density); 100% |
| 4 | Search index | Regenerated (183); new sections keyworded; synonyms OK |
| 5 | `llms.txt` | Regenerated (151); phase7-seo test green |
| 6 | JSON-LD FAQPage | Unchanged (FAQs generated from existing fields); parses |
| 7 | Results page cards | New chip label renders (Phase 1) |
| 8 | Comparison view | Reads direction arrow only; unaffected |
| 9 | Panel pillar pages | Summarise unchanged member facts; accurate |
| 10 | Mobile density spec | Within budget |
| 11 | Doctor-visit PDF | **Unaffected** — reads report data, not parameter content |
| 12 | Gemini analysis prompt | **Open item** (below) — not rewritten |
| 13 | Results assistant | **Open item** (below) — bounded + safety-validated |
| 14 | Pregnancy cluster | **Open item** (below) — gap recorded, not rewritten |
| 15 | Panel pillar pages | Accurate after rewrite |
| 16 | Core Web Vitals | HTML size proportionate; no new JS |

## Open items (recorded, not actioned — each is its own scoped work)

- **Gemini analysis prompt (`prompts/analysis-v2.ts`)** — tone already calm,
  plain, second-person, in-range-context. It does **not** yet answer "so what?"
  with the body-role/human-stakes stance the pages now use. It reads more
  "what your value means" than "why this matters to you." **Recommendation:** add
  a brief per-parameter "why this matters" clause to the analysis output, and
  update the golden-set fixtures in the same change (changing the live prompt
  without refreshing fixtures would break the golden-set gate). Not done here
  because that fixture update is a separate piece of work.
- **Results assistant `explain_simpler` (`lib/ai/assistant.ts`)** — bounded to
  re-explaining one parameter "in plainer words, no new medical claims," run
  through the same safety validator (no diagnosis/dosage/medication). It does not
  read the new purpose/consequences fields, so it cannot contradict them, but it
  also does not yet draw on them. **Recommendation:** ground `explain_simpler` in
  the parameter's `purpose` so the assistant and the page tell the same story.
- **Pregnancy cluster (`content/pregnancy/data.ts`, 16 tests)** — a separate
  content set with the same reader. It now **lags** the parameter pages on the
  entire V2 layer: no purpose, consequences, food, cross-links, or the
  document-title/verified-URL citation standard. **Gap size: 16 tests × 6 content
  areas.** Not rewritten here — it is a separate scope with stricter safety
  framing (pregnancy). Recommend a follow-up "Pregnancy Content V2" session.

## Writing stance established this session

- **Warmth without softness**: acknowledge why the reader is here; no "don't
  worry", no false reassurance, no exclamation marks, calm register.
- **Stance, not vocabulary**: reading level was not raised; sentences stayed
  short (S1–S8). What changed is *addressing a specific confused person*.
- **Analogies**: literal, concrete, one per parameter at most, omitted where none
  is honest. Never a vivid-but-wrong mechanism.

## Rollback

Tag `pre-content-v2` was created and pushed before any content-V2 commit. To
revert: `git reset --hard pre-content-v2` then rebuild/redeploy.
