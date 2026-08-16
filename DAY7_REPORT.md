# DAY 7 REPORT — Plain Language, Report-Derived Questions & Mobile Density

Every parameter, panel, pregnancy and article page on the site now meets the new
Plain-Language Standard (S1–S8). This was a **rewrite of existing content**, not
just new content, plus three new capabilities (direction field, report-derived
question engine, analysis-v2) and a mobile-density pass.

## Phase table

| Phase | What shipped | Tests |
| ----- | ------------ | ----- |
| 0 — Enforcement first | `lib/content/plain-language.ts` S1–S8 checkers; verify-content extended (→ **942-item work list**); verify-seo keyword-in-first-150; `e2e/mobile-density.spec.ts` D6 budgets + baseline; types (`Direction`, `QuestionGroup`, `inPlainWords`); standing rules in PROJECT_CONTEXT | +19 vitest; verifiers baseline captured |
| 1 — Mobile density (D1–D5) | responsive spacing tokens; 3-row results card (flagged-only line); `Disclosure` accordions (content in HTML); margin-bottom sweep across all of `components/`; summary/urgent untouched | +7 vitest; 89 e2e |
| 2 — Direction field | `directions.ts` (136 balance / 15 cited non-balance); `DirectionChip` (never red, never replaces flag); safety test: high HDL keeps its flag | +9 vitest; 22 e2e |
| 3 — Grouped questions | cap removed → 7–8 ordered grouped questions/param; panels + pregnancy migrated; `QuestionGroups` (first visible, rest accordions) | +10 vitest; 98 e2e |
| 4 — Plain-language rewrite | all 151 params + pregnancy + articles rewritten; `inPlainWords` added; **verify-content 942 → 0/0**; verify-seo still 186/186; citations preserved | +6 vitest; 118 e2e |
| 5 — Question engine | `combinations.ts` (8 cited rules); `generate.ts` (value-specific / cross-param / trend / coverage); wired into results; **anti-hallucination asserted** | +10 vitest; 119 e2e |
| 6 — Analysis v2 | `analysis-v2.ts` (S1–S8, inPlainWords, direction-aware, rephrase-only); `validateAnalysisV2`; golden set updated | +12 vitest; golden green |
| 7 — Consistency sweep | verify-content 0/0, verify-seo 186/186, **orphans 0**, citations ≥ baseline | +10 vitest; full e2e |

Final suite: **955 vitest**, verify:pii 22/22 + canary, verify:content 0/0,
verify:seo 186/186, all Playwright specs green.

## Before / after mobile page heights (390px)

| Page | Before | After | Budget |
| ---- | ------ | ----- | ------ |
| Parameter page (hemoglobin) | 4785px | **3961px** (−17%) | ≤ 9000 |
| Results page (14 parameters) | 4107px | **3448px** (−16%) | ≤ 6000 |
| Dashboard (3 reports) | 1165px | 1165px (already lean; D5-preserved) | ≤ 3500 |

All three are within budget; the budgets are now enforced by
`e2e/mobile-density.spec.ts` as regression tests.

## Parameters by direction (balance dominates, as intended)

| Direction | Count |
| --------- | ----- |
| `higher_is_better` | 3 (HDL, Apolipoprotein A1, eGFR) |
| `lower_is_better` | 12 (LDL, Total/Non-HDL/VLDL cholesterol, Triglycerides, TC/HDL, ApoB, ApoB/ApoA1, Lp(a), HbA1c, hs-CRP, ACR) |
| `balance` (default) | **136** |

Every non-balance direction carries a named-body citation (NCEP ATP III · AHA/ACC ·
KDIGO · ADA · AHA/CDC · AHA). Direction never overrides the computed flag.

## Doctor questions — before / after

- **Before:** hard cap of 3 generic questions per page.
- **After:** average **7.97** questions per parameter page (min 7, max 8), grouped
  into four ordered buckets; panels and pregnancy pages migrated too. On the
  results page questions are **report-derived** — value-specific, cross-parameter
  (8 cited combination rules), and trend-aware — with the numbers coming from the
  database, never a model.

## Citation integrity

Total citation count **did not decrease**: **284 before → 284 after**
(224 parameter sources + 35 pregnancy sources + 25 article inline citations).
The plain-language rewrite preserved every named source and every reference-range
number.

## Content that could not be fully simplified without losing accuracy

- **Reference-range readouts** (e.g. OGTT "Fasting <100 mg/dL; 2-hour <140 mg/dL")
  and the auto-generated "factors that affect it" enumerations are longer than 25
  words by nature — they are structured data, not prose. The sentence-length rule
  is therefore scoped to prose; these data readouts are excluded (the rendered
  answer-first lede is still length-checked). ~14 parameters have long range
  strings of this kind.
- Indices with no honest lived-experience symptom (RDW, MCHC, MCH, MPV, PDW,
  Nucleated RBC) were kept factual — S3 grounding was intentionally omitted rather
  than inventing a symptom.

## Founder review queue (unchanged discipline)

All 151 parameter pages, 14 panel pages, 16 pregnancy tests + 3 trimesters +
pillar, and the 5 learn articles remain **`reviewed: false`** (amber draft
banner). The Day-7 rewrite is mechanically verified (S1–S8, no banned phrases,
every range sourced, citations preserved) but is **not** clinically reviewed.
They need founder sign-off before `reviewed: true`.

## Open items

- **Founder clinical review** of all rewritten content (as above) — the standing
  blocker before flipping `reviewed: true`.
- **Coverage-aware questions** are built and tested in the engine but not wired
  live on the results page: the 151-parameter catalog is larger than a typical
  ordered panel, so catalog-based "X of Y tested" counts would be misleading.
  Deferred until real ordered-panel membership is available.
- **Trend questions** compare against the owner's single most recent prior report;
  multi-report trends and dated labels are a future enhancement.
- Carried forward from Day 5/6: Document AI IAM grant, Cloudflare Queue/R2/KV
  provisioning, Playwright-in-CI, payments — unchanged.
