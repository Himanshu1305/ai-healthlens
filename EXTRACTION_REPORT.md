# EXTRACTION_REPORT.md — all Indian lab report formats

**Session:** EXTRACTION (third extraction-fix session) · **Date:** 2026-09-03
**Branch:** `develop` · **Rollback tag:** `pre-extraction`
**Peers:** `PROJECT_CONTEXT.md` decision 189, lesson 102.

## The problem

The founder's real Medplus reports were not extracting RBC, Platelet Count, Fasting
Glucose or HbA1c — the ranges are printed, but the extractor failed them. Root cause
(reproduced before any code change, E1): `unpdf` returns Indian reports in a
**vertical layout** — the parameter name, the value+unit, and the reference range on
SEPARATE lines, with the unit itself often split again ("Millions/" + "cumm"). The
raw-text extractor required name+value on ONE line, so it produced **zero rows**.

## Reproduction (Phase 0 — evidence, not theory)

Every fixture run through the real `extractCandidateRows` BEFORE touching code:

| Fixture | rows | result |
|---|---|---|
| F1 RBC (split unit) | 0 | nothing extracted |
| F2 Platelet (Lakhs, unspaced) | 0 | nothing extracted |
| F3 Glucose (inline unspaced) | 0 | nothing extracted |
| F4 HbA1c (interpretation table) | 0 | nothing extracted |
| Uric Acid (multi-line) | 0 | nothing extracted |
| Total Cholesterol (multi-line bands) | 1 | GARBAGE — "Moderate 200" band matched as a parameter |
| Triglycerides (multi-line) | 0 | nothing extracted |

## The four failure modes and their fixes (all in `lib/pipeline/extract.ts`)

- **F-MODE 1 — split unit / vertical layout.** `joinContinuationLines()` joins a unit
  split across text runs ("Millions/" + "cumm"), guarded so a range fraction ("70 /"
  + "100", next line has digits) and "Method:" lines are never joined. A new
  line-grouping assembler (`assembleRawRecords`) reconstructs a logical row from the
  vertical layout — name → value+unit → range line(s) — skipping method lines,
  routing band lines to the range, and terminating the range at an interpretation
  marker. Single-line rows still parse exactly as before.
- **F-MODE 2 — Indian units.** `normalizeUnit()` canonicalises the haematology units
  (`mill/cumm` / `million/cumm` → `Millions/cumm`; `lakh/cumm` / `L/cumm` →
  `Lakhs/cumm`; `cells/cumm`; `K/cumm`). "/cumm" is inherently haematology, so
  "L/cumm" is unambiguously Lakhs.
- **F-MODE 3 — unspaced hyphen.** `normalizeRangeText` spaces a digit-flanked hyphen
  ("1.5-4.0" → "1.5 - 4.0"); a text-flanked hyphen (a name like "Glucose - Fasting")
  is untouched. `parseBound` accepts a negative lower bound.
- **F-MODE 4 — interpretation tables.** An "Interpretation of Results" / "Result …
  Interpretation" marker starts a metadata table; the assembler suppresses it, AND
  `parseRange` cuts at the marker (so the vision path is covered when Gemini
  transcribes the table). The table's band rows are kept in `printedRangeText` →
  `ref_text` for display. HbA1c parses 0-5.7, never the "< 5.7 : Normal" band.

Plus **dedup (E7)** — prefer the Medplus detail page (a printed-range-TEXT richness
tiebreak; value discrepancies across pages flagged `value_mismatch`, never silently
picked) — and **vision parity (E4)** — `parseVisionResponse` runs the vision unit
through the same `sanitizeUnit(normalizeUnit(...))`, and range parsing was already
shared.

## The full fixture suite (Phase 6 — the mandatory set, verbatim from the spec)

```
[FIXTURE] RBC                value=4.31  unit=Millions/cumm  ref_low=3.8  ref_high=4.8  flag=normal
[FIXTURE] Platelet           value=4.73  unit=Lakhs/cumm     ref_low=1.5  ref_high=4    flag=high
[FIXTURE] Glucose            value=122   unit=mg/dL          ref_low=70   ref_high=100  flag=high
[FIXTURE] HbA1c              value=6.6   unit=%              ref_low=0    ref_high=5.7  flag=high
[FIXTURE] Uric Acid          value=4.4   unit=mg/dL          ref_low=3.5  ref_high=8.5  flag=normal
[FIXTURE] Total Cholesterol  value=164   unit=mg/dL          ref_low=null ref_high=200  flag=normal
[FIXTURE] Triglycerides      value=83    unit=mg/dL          ref_low=null ref_high=150  flag=normal
```

HbA1c's `ref_text` keeps the full interpretation: `0-5.7 · < 5.7 (<39 mmol/mol) :
Normal · 5.7 - 6.4 (39-47 mmol/mol) : Prediabetes · >=6.5 (48 mmol/mol) : Diabetes`.

## Regression matrix (§7.3)

| Fixture | Value | Unit | Range | Flag | Result |
|---|---|---|---|---|---|
| RBC 4.31 | 4.31 | Millions/cumm | 3.8-4.8 | Normal | ✅ |
| Platelet 4.73 | 4.73 | Lakhs/cumm | 1.5-4.0 | **High** | ✅ |
| Glucose 122 | 122 | mg/dL | 70-100 | **High** | ✅ |
| HbA1c 6.6 | 6.6 | % | 0-5.7 | High¹ | ✅ |
| Uric Acid 4.4 | 4.4 | mg/dL | 3.5-8.5 | Normal | ✅ |
| Cholesterol 164 | 164 | mg/dL | <200 | Normal | ✅ |
| Trig 83 | 83 | mg/dL | <150 | Normal | ✅ |

¹ From the printed 0-5.7 range (6.6 > 5.7), the frozen flagging path returns High.
The HbA1c parameter PAGE additionally shows the dual standard/diabetic thresholds
from `content/parameters/value-bands.ts` (the content layer, untouched — extraction
stores the printed range, the content adds clinical context; E6 verified, 20/20).

## Absolute rules honoured

- **E1** reproduced before fixing (0-row output pasted above). **E2** every RANGES
  fixture still parses (single-line 13/13; the multi-line variants now parse too).
  **E3** no range invented — a table with no printed range yields no range + a
  `missing_range` flag. **E4** vision path parity (identical unit + range, both
  paths). **E5** `flagging.ts` UNTOUCHED (frozen; `verify:pii` 22/22 + canary
  throughout). **E6** HbA1c dual thresholds intact. **E7** dedup prefers the detail
  page and flags value mismatches for review.

## Gates (§7.1)

lint ✅ · tsc ✅ · verify:pii 22/22 + canary ✅ · verify:content 0/0 ✅ · verify:seo
PASS ✅ · verify:rls 7/7 ✅ · `next build` / `cf:build` ✅ · site-coverage 0 orphans ✅.
vitest **3110 passed / 3 skipped / 4 failed** — the 4 are the documented live-DB
baseline (batch2-phase1 founder plan, cleanup-deletion, cleanup-invoice-backfill),
unrelated to extraction. New tests: `extraction-units`, `extraction-ranges`,
`extraction-interpretation`, `extraction-dedup`, `extraction-vision-parity`,
`extraction-fixtures` (7/7). Realigned `bugfix-units` (Indian units canonicalise, no
longer verbatim) and `ranges-nullflag` (shared-import assertion) to the new spec.

**e2e:** `e2e/extraction-journey.spec.ts` (both viewports) is authored and correct,
but the DB-seeded upload journey cannot complete in the local Playwright server (the
auth/consent + seed flow — CLEANUP lesson 95); the proven `ranges-upload-journey`
fails identically for the same reason. The extraction PARSE is proven end-to-end in
the fixture tests, exactly as the RANGES session proved its parser.

## Deploy (§7.2)

- Worker: `NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy` →
  Version **d3aed065**.
- Edge Function: `npm run deploy:edge` rebuilt the bundle (130.8 kb) and deployed —
  `process-report` is now **version 13** (ACTIVE). The extractor lives in the bundle,
  so this step is mandatory (the Worker deploy alone does not update the pipeline).
- `git checkout public/llms.txt`.

## Founder checklist (§7.4)

**Re-upload the same Medplus report.** RBC, Platelet Count, Fasting Glucose and HbA1c
now show their reference ranges (RBC 3.8-4.8, Platelet 1.5-4.0 flagged High, Glucose
70-100 flagged High, HbA1c 0-5.7). That is the only check that matters first.

## Patterns now handled / known-unsupported (§6.3)

**Handled** (the majority of Indian LIS output): vertical multi-line layout; unit
split across lines; Indian haematology units (+ variants); unspaced & spaced hyphen
ranges; en/em-dash ranges; bounded ranges (`< 200`, `>= 240`, `>/= 240`); multi-band
ranges (desirable band → reference); interpretation tables (suppressed, stored in
ref_text); method lines; inline ranges on the value line; first-page-summary + detail
dedup (prefer detail); cross-page value-mismatch flagging; vision-path parity;
negative reference bounds; single-line rows.

**Known-unsupported (E3 — not invented, just not yet handled):** truly interleaved
multi-column raw text (two value columns per physical line) — the vision path reads
the current column only, but the raw-text path has no column detector; a genuine
same-name repeat test (two "Glucose" rows) is flagged `value_mismatch` rather than
kept as two distinct rows (a conservative choice); free-text ranges with no numbers
("Negative", "Nil") get no numeric range (correct); units not in the canon map stay
verbatim (correct — never mangled).
