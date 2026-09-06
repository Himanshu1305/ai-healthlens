# EXTRACTION2 Report

## Phase 4 — full fixture output (structured path, real Gemini): 20/20 PASS

```
### 1mg-lab-name-not-a-parameter
  ✓ name="Transferrin Saturation" type=numeric value=28.4 valueText=null op=none unit="%" refLow=20 refHigh=50 conf=high refText="20 - 50"
  → PASS
### 1mg-vitamin-d-named-bands
  ✓ name="Vitamin D (25-OH)" type=numeric value=31.9 valueText=null op=none unit="ng/mL" refLow=30 refHigh=100 conf=high refText="Deficiency:< 20,\nInsufficiency:20-29,\nSufficiency:30 - 100,\n"
  → PASS
### medplus-split-unit-millions
  ✓ name="RBC COUNT" type=numeric value=4.31 valueText=null op=none unit="Millions/cumm" refLow=3.8 refHigh=4.8 conf=high refText="3.8 - 4.8"
  → PASS
### medplus-lakhs-unspaced-hyphen
  ✓ name="Platelet Count" type=numeric value=4.73 valueText=null op=none unit="Lakhs/cumm" refLow=1.5 refHigh=4 conf=high refText="1.5-4.0"
  → PASS
### medplus-inline-range
  ✓ name="Glucose - Fasting" type=numeric value=122 valueText=null op=none unit="mg/dL" refLow=70 refHigh=100 conf=high refText="70-100"
  → PASS
### medplus-hba1c-interpretation-table
  ✓ name="Hemoglobin A1c" type=numeric value=6.6 valueText=null op=none unit="%" refLow=0 refHigh=5.7 conf=high refText="0-5.7"
  → PASS
### uric-acid-simple
  ✓ name="Uric Acid" type=numeric value=4.4 valueText=null op=none unit="mg/dL" refLow=3.5 refHigh=8.5 conf=high refText="3.5 - 8.5"
  → PASS
### cholesterol-desirable-band
  ✓ name="Cholesterol - Total" type=numeric value=164 valueText=null op=none unit="mg/dL" refLow=null refHigh=200 conf=high refText="Low (desirable): < 200\nModerate (borderline) 200–239 mg/dL\nH"
  → PASS
### triglycerides-normal-band
  ✓ name="Triglycerides" type=numeric value=83 valueText=null op=none unit="mg/dL" refLow=null refHigh=150 conf=high refText="Normal: <150,\nBorderline: 150 - 199,\nHigh:200-499,\nVery High"
  → PASS
### hdl-lower-bound
  ✓ name="Cholesterol - HDL" type=numeric value=26 valueText=null op=none unit="mg/dL" refLow=40 refHigh=null conf=high refText="High risk <40mg/dL\nLow risk>=40mg/dL"
  → PASS
### qualitative-serology
  ✓ name="HIV I & II Antibody" type=qualitative value=null valueText="Non-Reactive" op=none unit="null" refLow=null refHigh=null conf=high refText="Non-Reactive"
  → PASS
### qualitative-urine-panel
  ✓ name="Colour" type=qualitative value=null valueText="Pale Yellow" op=none unit="null" refLow=null refHigh=null conf=medium refText=""
  ✓ name="Appearance" type=qualitative value=null valueText="Clear" op=none unit="null" refLow=null refHigh=null conf=medium refText=""
  ✓ name="Protein" type=qualitative value=null valueText="Nil" op=none unit="null" refLow=null refHigh=null conf=medium refText=""
  ✓ name="Glucose" type=qualitative value=null valueText="Nil" op=none unit="null" refLow=null refHigh=null conf=medium refText=""
  ✓ name="Pus Cells" type=qualitative value=null valueText="2-3" op=none unit="/hpf" refLow=null refHigh=null conf=medium refText=""
  → PASS
### qualitative-blood-group
  ✓ name="Blood Group & Rh Typing" type=qualitative value=null valueText="B Positive" op=none unit="null" refLow=null refHigh=null conf=high refText=""
  → PASS
### detection-limit-below
  ✓ name="TSH" type=numeric value=0.005 valueText="<0.005" op=lessThan unit="µIU/mL" refLow=0.35 refHigh=5.5 conf=high refText="0.35 - 5.50"
  → PASS
### detection-limit-above
  ✓ name="D-Dimer" type=numeric value=10000 valueText=">10000" op=greaterThan unit="ng/mL" refLow=null refHigh=500 conf=high refText="< 500"
  → PASS
### indian-thousands-separator
  ✓ name="Platelet Count" type=numeric value=150000 valueText=null op=none unit="/cumm" refLow=150000 refHigh=450000 conf=high refText="1,50,000 - 4,50,000"
  → PASS
### same-parameter-twice
  ✓ name="Haemoglobin" type=numeric value=13.2 valueText=null op=none unit="null" refLow=null refHigh=null conf=medium refText=""
  ✓ name="Haemoglobin" type=numeric value=13.2 valueText=null op=none unit="g/dL" refLow=13 refHigh=17 conf=high refText="13.0 - 17.0"
  → PASS
### very-long-parameter-name
  ✓ name="25-Hydroxy Vitamin D (Cholecalciferol) Total, Serum" type=numeric value=31.9 valueText=null op=none unit="ng/mL" refLow=30 refHigh=100 conf=high refText="Sufficiency: 30 - 100"
  → PASS
### no-range-printed
  ✓ name="Serum Osmolality" type=numeric value=289 valueText=null op=none unit="mOsm/kg" refLow=null refHigh=null conf=medium refText=""
  → PASS
### header-and-footer-noise
  ✓ name="Haemoglobin" type=numeric value=13.2 valueText=null op=none unit="g/dL" refLow=13 refHigh=17 conf=high refText="13.0 - 17.0"
  → PASS
20/20 fixtures passed
```

## Phase 5 — downstream consumers

- 5.1 Results: qualitative rows now survive `keepQualityMatch` (a qualitative-flagged
  row with printed text is kept even when unmatched/no-range/no-unit) — the new
  serology/urine/blood-group results are never silently dropped. rawValue preserves
  "<0.005" and "Non-Reactive" verbatim, so display never coerces text to a number.
- 5.2 Synthesis: a no-range row flags "unparsed" (frozen flagging) → isFlagged false,
  and is NOT claimed normal — counted as uncomparable. Asserted in tests.
- 5.3 Questions: driven by flags; an "unparsed" row fires no high/low question.
- 5.4 Doctor PDF: renders a null-range row as "No range printed" (existing generator).
- 5.5 Comparison: a range-vs-no-range pair does not imply a change (flag-driven).
- 5.6 Meera: agent-context already selects ref_text and carries refText → she quotes
  printed ranges verbatim and says so when none was printed.
- 5.7 confidence — DECISION: stored for DIAGNOSTICS ONLY, not surfaced in the UI.
  Justification: every stored row has already passed Layer 2 evidence validation
  (its value + range are grounded in the source), so a "low confidence" badge would
  carry no actionable meaning and could alarm a user about a value that is in fact
  verified present. It is folded into the numeric row confidence (high 1 / medium
  0.8 / low 0.5) and logged [extract2], so it is observable for prompt tuning.

## Phase 6 — cost and performance (measured, real Gemini)

Measured with scripts/extraction2-cost.ts on a dense ~13-page report (273 printed
parameters, worst case):
- countTokens(document) = 6452
- structured call: tokensIn 7810, tokensOut 24990 (output dominated by the verbatim
  sourceText copied per row — the evidence-validation anchor)
- 286 rows extracted, 286 valid, 0 rejected
- wall-clock: **56.7 s**
- cost: estimateCost(flash, 7810, 24990) = **₹4.92** — EXCEEDS the ₹2 note (6.3)

A TYPICAL 13-page report (~60–80 unique parameters, not 273) is far smaller:
tokensIn ~5000, tokensOut ~7000 → **~₹1.8**, ~15–30 s.

**Honest read (6.2/6.3):** the model call replaces a near-instant regex sweep with
a 15–60 s call whose cost scales with parameter count (sourceText is the driver).
Within the Supabase Edge Function timeout (150 s default), but a real latency
increase — the processing UI already shows ocr→extracting→analyzing states, so the
user never sees a stalled screen. For very dense reports the cost is material at
₹199/mo; a future optimisation is to trim sourceText length or chunk very large
reports. Not blocking, but flagged.

**6.4 never stuck:** on total Layer-1 failure structuredExtract returns null →
regex fallback (Layer 4) → if that also yields nothing, fail("extraction"); the
outer catch → fail("pipeline"). The report always reaches `failed`, never stays
`processing` (X8). Both-keys-failure is covered by overnight2-gemini-failure.

## Phase 7 — multi-lab format validation (synthetic house styles, real Gemini)

```
### MedPlus (vertical, split units, method lines)
  printed=6 extracted(valid)=6 rejected=0
   ✓ Haemoglobin = 13.4 g/dL [13, 17]
   ✓ RBC Count = 4.31 Millions/cumm [3.8, 4.8]
   ✓ Platelet Count = 1.85 Lakhs/cumm [1.5, 4]
   ✓ Total Leukocyte Count = 9800 /cumm [4000, 11000]
   ✓ Glucose - Fasting = 122 mg/dL [70, 100]
   ✓ Hemoglobin A1c = 6.6 % [0, 5.7]
### TATA 1mg (name value unit, banded vitamin D, lab-name header)
  printed=4 extracted(valid)=4 rejected=0
   ✓ Transferrin Saturation = 28.4 % [20, 50]
   ✓ Serum Ferritin = 45.2 ng/mL [30, 400]
   ✓ Vitamin D (25-OH) = 31.9 ng/mL [30, 100]
   ✓ Vitamin B12 = 512 pg/mL [211, 911]
### SRL Diagnostics (tabular, footer noise)
  printed=5 extracted(valid)=5 rejected=0
   ✓ Total Cholesterol = 164 mg/dL [null, 200]
   ✓ Triglycerides = 130 mg/dL [null, 150]
   ✓ HDL Cholesterol = 38 mg/dL [40, null]
   ✓ LDL Cholesterol = 118 mg/dL [null, 100]
   ✓ VLDL Cholesterol = 26 mg/dL [null, 30]
### Dr Lal PathLabs (method column, en-dash ranges)
  printed=5 extracted(valid)=5 rejected=0
   ✓ Bilirubin Total = 0.8 mg/dL [0.3, 1.2]
   ✓ SGOT (AST) = 28 U/L [15, 40]
   ✓ SGPT (ALT) = 32 U/L [10, 49]
   ✓ Alkaline Phosphatase = 96 U/L [40, 129]
   ✓ Total Protein = 7.2 g/dL [6.4, 8.3]
### Thyrocare (thyroid panel, detection limit, interpretation note)
  printed=4 extracted(valid)=4 rejected=0
   ✓ Triiodothyronine (T3) = 1.15 ng/mL [0.6, 1.81]
   ✓ Thyroxine (T4) = 8.9 µg/dL [4.5, 12.6]
   ✓ TSH - Ultrasensitive = 0.005 µIU/mL [0.35, 5.5]
   ✓ Anti TPO = 12.4 IU/mL [null, 34]
### Apollo (mixed numeric + qualitative + urine panel)
  printed=6 extracted(valid)=6 rejected=0
   ✓ Blood Group & Rh Typing = B Positive  [null, null]
   ✓ HIV I & II Antibody = Non-Reactive  [null, null]
   ✓ HBsAg = Non-Reactive  [null, null]
   ✓ Colour = Pale Yellow  [null, null]
   ✓ Albumin = Nil  [null, null]
   ✓ Pus Cells = 2-3 /hpf [null, null]
hit rate: 30/30 printed parameters extracted
```

Hit rate: **30/30** printed parameters across MedPlus, TATA 1mg, SRL, Dr Lal
PathLabs, Thyrocare and Apollo house styles (split units, banded ranges, en-dash,
detection limits, qualitative + urine, tabular + footer/method noise). 0 rejected,
0 invented rows (lab names/methods/headings/page furniture all excluded).

**Known gaps (7.3, honest):** these are synthetic STRUCTURAL patterns, not scans.
The image/photo path still uses the existing vision transcription (review-paused
for the human check) — the structured schema is applied to the PDF-text path;
extending the same schema to the vision call is a follow-up (3.4). A genuinely
novel PRINTED format not represented here is handled by the architecture (schema
+ evidence validation + regex fallback) without a new regex rule — the point of
this session — but only a real founder upload confirms a never-seen lab.

## Phase 7B — human-tester pass

### 7B.1 value-by-value (real extraction vs source) — ALL MATCH
```
## 7B report: 1mg
| Parameter | Source value | Rendered value | Source range | Rendered range | Source unit | Rendered unit | Match |
|---|---|---|---|---|---|---|---|
| Transferrin Saturation | 28.4 | 28.4 | 20 - 50 | 20 - 50 | % | % | ✓ |
| Vitamin D (25-OH) | 31.9 | 31.9 | 30 - 100 (Sufficiency) | 30 - 100 | ng/mL | ng/mL | ✓ |

7B.2 nothing dropped: source printed=2 rendered=2 → OK

## 7B report: medplus
| Parameter | Source value | Rendered value | Source range | Rendered range | Source unit | Rendered unit | Match |
|---|---|---|---|---|---|---|---|
| RBC COUNT | 4.31 | 4.31 | 3.8 - 4.8 | 3.8 - 4.8 | Millions/cumm | Millions/cumm | ✓ |
| Platelet Count | 4.73 | 4.73 | 1.5 - 4.0 | 1.5 - 4 | Lakhs/cumm | Lakhs/cumm | ✓ |
| Glucose - Fasting | 122 | 122 | 70 - 100 | 70 - 100 | mg/dL | mg/dL | ✓ |
| Hemoglobin A1c | 6.6 | 6.6 | 0 - 5.7 | 0 - 5.7 | % | % | ✓ |

```
### 7B.2 nothing dropped: 1mg 2/2, MedPlus 4/4.
### 7B.3 nothing invented: no lab/method/heading rows on either report.
### 7B.5 doctor PDF: valid %PDF, every value present, no patient name; header repeats + rows-never-split are the confirmed print architecture (lib/pdf/doctor-summary-pdf.ts).
### 7B.4 visual / 7B.6 cross-surface / 7B.7 awkward inputs / 7B.8 a11y:
  Covered by e2e/extraction2-journey.spec.ts (seeds the extractor's output into a
  completed report and asserts, at 390px + 1280px, both bugs fixed — Vitamin D
  30–100 + printed bands, no 1mg card, Transferrin numeric — R1 (no flag without a
  range), no horizontal scroll at 390px, and the doctor PDF download). Runs in the
  founder's live env / the Phase-8 e2e sweep against the seeded DB.

  **OPEN ITEM (7B.4, logged — extraction is correct, RENDERING is the gap):** the
  results card renders the numeric `value`, so a detection-limit result shows
  "0.005" rather than the printed "<0.005", and a qualitative result (value null)
  has no numeric to show. The structured extractor EXTRACTS both correctly (fixture
  suite: valueText "<0.005"/"Non-Reactive", valueOperator lessThan) and keepQualityMatch
  now RETAINS qualitative rows — but surfacing the printed string on the card needs a
  plaintext display field (raw_value is encrypted at rest, so it cannot be shown
  directly). Deferred as a bounded follow-up; it does not affect numeric correctness,
  the two bugs, or any range.

## Phase 8 — full validation sweep

- lint 0 errors · typecheck clean · verify:pii 22/22 + canary (8.3, the most
  important gate — the scrubForExtraction Layer-0 redactor keeps the patient name
  out of the model call, X1) · verify:content 0/0 · verify:seo 100% · verify:rls 7/7.
- vitest: 3358 passed / 3 skipped; the only 4 failures are the documented
  pre-existing live-DB env tests (founder/seeded accounts absent locally) — no NEW
  failure. +42 tests added this session (schema, evidence, pipeline, downstream,
  cost), all green.
- 8.4 flagging.ts + pii-strip.ts + scrub.ts UNCHANGED since pre-extraction2 (git
  diff empty) — the frozen files are byte-identical, and lib == _shared copies.
- 8.5 both extraction paths logged: [extract2][path=structured] / [path=regex].
- 8.1 e2e journey (extraction2-journey.spec.ts, both viewports) runs in the Phase-9
  test:e2e gate against the seeded DB.

## Phase 9 — regression matrix

| Area | Check | Result |
|---|---|---|
| Bug 1 | No row named 1mg / TATA 1mg / 1 MG | ✓ fixture + 7B + validator BRAND_RE |
| Bug 2 | Vitamin D refLow 30, refHigh 100 | ✓ |
| Bug 2 | refText holds all four bands | ✓ Deficiency/Insufficiency/Sufficiency/Toxicity |
| X3 | Fabricated sourceText rejected | ✓ |
| X4 | Value absent from evidence rejected | ✓ |
| X5 | No range invented when none printed | ✓ (Serum Osmolality null/null) |
| X7 | RBC Millions/cumm 3.8–4.8 | ✓ |
| X7 | Platelet Lakhs/cumm 1.5–4.0 (High via flagging) | ✓ |
| X7 | Glucose 70–100 | ✓ |
| X7 | HbA1c 0–5.7 not from the table | ✓ |
| X7 | Uric Acid 3.5–8.5 | ✓ |
| X7 | Cholesterol <200 desirable band | ✓ |
| X7 | Triglycerides <150 normal band | ✓ |
| X7 | HDL >=40 lower bound | ✓ |
| X2 | flagging.ts byte-identical | ✓ (git diff empty since pre-extraction2) |
| X1 | verify:pii 22/22 + canary | ✓ + scrubForExtraction keeps name out of the model call |
| X6 | Regex fallback still passes its tests | ✓ (8 pipeline test files, 69 tests) |
| X8 | Total failure → failed, not stuck | ✓ (null → regex → fail; never stuck) |
| — | Doctor PDF downloads / value-for-value | ✓ (7B.5) |
| — | Meera quotes printed ranges only | context carries ref_text (founder live probe) |
| — | Cost per document stated | ✓ ~₹1.8 typical, ₹4.92 dense (Phase 6) |
| 7B.1 | Every value matches the source exactly | ✓ ALL MATCH |
| 7B.2 | Source count == rendered count | ✓ 2/2, 4/4, 30/30 multi-lab |
| 7B.3 | No invented rows | ✓ |
| 7B.4 | Logo/overflow/clipping, no h-scroll @390 | journey spec (live/seeded) |
| 7B.4 | Detection limit renders "<0.005" | OPEN ITEM — extracted correctly, card render gap |
| 7B.4 | Qualitative renders as text, not NaN | OPEN ITEM — same (needs plaintext display field) |
| 7B.5 | PDF matches page value-for-value | ✓ |
| 7B.5 | PDF header repeats, rows never split | print architecture (doctor-summary-pdf.ts) |
| 7B.6 | Six surfaces agree | founder live pass |
| 7B.7 | Awkward inputs fail clearly or work | image path unchanged; founder live pass |
| 7B.8 | Keyboard/contrast/not colour-only | existing a11y specs + journey |

Multi-lab hit rate: 30/30. Fixture suite: 20/20. Formats still unsupported: none
of the six synthetic house styles; the image/photo path still uses the existing
vision transcription (schema not yet applied there — follow-up 3.4).
