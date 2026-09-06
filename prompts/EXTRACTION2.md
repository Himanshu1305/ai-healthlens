# ReadMyReport — Extraction Rebuild: Schema-Constrained Structured Output

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–9
sequentially. Commit after every numbered milestone. Do not ask for
approval. After five genuine attempts on any single failure, log it
in PROJECT_CONTEXT.md and continue.

---

## WHY THIS SESSION EXISTS

**This is the fourth extraction session. The previous three patched
formats one at a time. That approach does not converge.**

Session history:
- RANGES fixed banded, bounded and en-dash ranges
- EXTRACTION fixed split units, Indian units, unspaced hyphens,
  interpretation tables
- Each fix was a regex rule for a pattern the founder had shown us

**The founder's diagnosis, and it is correct:** *"You are still trying
a band-aid approach instead of a holistic solution. We are building a
world class product and there can be so many different formats. We
need to just pick the values and process."*

**Two bugs from a TATA 1mg report prove the point:**

1. **"Transferrin Saturation — 1 MG"** — the lab name "1mg" was
   extracted as a parameter value. No regex rule anticipated this.

2. **Vitamin D (25-OH) — "No reference range to compare against"**
   when the report clearly prints:
   ```
   Vitamin D (25-OH) 31.9 ng/mL Deficiency:< 20,
   Insufficiency:20-29,
   Sufficiency:30 - 100,
   Toxicity possible:> 100
   ```
   The Sufficiency band `30 - 100` is the reference range. The
   interpretation-table suppression from EXTRACTION suppressed it
   without parsing it.

**The next lab format will break it again.** This session replaces
the architecture.

---

## 🔬 THE RESEARCH BEHIND THIS DESIGN

This design is grounded in published evidence, not preference:

**Structured output is the correct primitive.** Gemini supports
`response_mime_type: "application/json"` plus `response_json_schema`
with constrained decoding — a finite state machine masks invalid
tokens at generation time, so the output is schema-valid by
construction rather than by hope. The older `response_schema`
parameter is deprecated.

**But structured output guarantees shape, not correctness.** A
schema-valid response can still contain a wrong number. This is why
the validation layer below is mandatory, not optional. The published
pattern is the "validation sandwich" — never trust LLM output
directly, even when schema-constrained.

**Field order in the schema controls accuracy.** A production
finding from a document-extraction pipeline running Gemini with a
native schema: order the required array **identity, then evidence,
then derived** — emission order controls correctness. Asking for a
parsed value before the raw text it came from produces worse results,
because the model commits to a number before grounding it.

**Regex is not universally worse.** A radiology study found regex at
89.20% vs an LLM at 87.69% for a single well-defined field, and
28,120× faster. That is why the existing parser stays as a fallback
rather than being deleted — it is fast and correct on simple formats.

---

## 🏛️ THE ARCHITECTURE

**Four layers. Each has one job.**

```
┌────────────────────────────────────────────────────────┐
│ LAYER 0 — PII STRIP (unchanged, FROZEN)                │
│ Patient name, address, doctor, IDs removed BEFORE any  │
│ model call. verify:pii stays 22/22 + canary.           │
└────────────────────────────────────────────────────────┘
                          ↓
┌────────────────────────────────────────────────────────┐
│ LAYER 1 — SCHEMA-CONSTRAINED EXTRACTION                │
│ Gemini reads the document and returns rows conforming  │
│ to a strict JSON schema. No regex reassembly.          │
│ Field order: identity → evidence → derived.            │
└────────────────────────────────────────────────────────┘
                          ↓
┌────────────────────────────────────────────────────────┐
│ LAYER 2 — EVIDENCE VALIDATION (anti-hallucination)     │
│ Every row carries the raw source snippet it came from. │
│ Code verifies that snippet EXISTS VERBATIM in the      │
│ source text. A row whose evidence cannot be found is   │
│ REJECTED, not stored.                                  │
└────────────────────────────────────────────────────────┘
                          ↓
┌────────────────────────────────────────────────────────┐
│ LAYER 3 — DETERMINISTIC FLAGGING (unchanged, FROZEN)   │
│ flagging.ts computes the flag from the range in code.  │
│ No range → no flag. Never touched.                     │
└────────────────────────────────────────────────────────┘
                          ↓
┌────────────────────────────────────────────────────────┐
│ LAYER 4 — REGEX FALLBACK (existing parser, retained)   │
│ If Layer 1 returns nothing for the document, or a row  │
│ fails evidence validation, the existing parser tries.  │
│ Fast and correct on simple formats. Never deleted.     │
└────────────────────────────────────────────────────────┘
```

---

## 📐 THE SCHEMA — FIELD ORDER IS DELIBERATE

```typescript
// The order below is NOT cosmetic. Emission order controls
// correctness (see research above). Identity first, then the
// evidence, then anything derived from it.

const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    parameters: {
      type: "array",
      items: {
        type: "object",
        properties: {
          // ---- IDENTITY (emitted first) ----
          name: {
            type: "string",
            description:
              "The test name exactly as printed. NOT the lab name, " +
              "NOT a section heading, NOT a method name.",
          },
          // ---- EVIDENCE (emitted second — grounds everything below) ----
          sourceText: {
            type: "string",
            description:
              "The exact contiguous text from the document that " +
              "contains this parameter's name, value, unit and range. " +
              "Copy it verbatim. Do not paraphrase or reformat.",
          },
          // ---- DERIVED (emitted last, grounded in sourceText) ----
          resultType: {
            type: "string",
            enum: ["numeric", "qualitative"],
            description:
              "numeric = a measured number. qualitative = a text " +
              "result such as Negative, Positive, Reactive, " +
              "Non-Reactive, Not Detected, Absent, Present, Trace, " +
              "Normal, Abnormal, Nil, Clear, Turbid.",
          },
          value: {
            type: "number",
            nullable: true,
            description: "The number, when resultType is numeric. " +
              "Null when qualitative.",
          },
          valueText: {
            type: "string",
            nullable: true,
            description:
              "The result exactly as printed, when resultType is " +
              "qualitative (e.g. 'Negative', 'Not Detected'). Also " +
              "set for numerics printed with an operator such as " +
              "'<0.10' or '>1000' — store the full string here AND " +
              "the number in value.",
          },
          valueOperator: {
            type: "string",
            enum: ["none", "lessThan", "greaterThan"],
            description:
              "'<0.10' → lessThan with value 0.10. '>1000' → " +
              "greaterThan with value 1000. Otherwise 'none'. " +
              "Below/above detection limits are common and must " +
              "never be stored as a plain number.",
          },
          unit: { type: "string", nullable: true },
          refLow: { type: "number", nullable: true },
          refHigh: { type: "number", nullable: true },
          refText: {
            type: "string",
            nullable: true,
            description:
              "The full reference range text as printed, including " +
              "every named band if the lab prints bands.",
          },
          confidence: {
            type: "string",
            enum: ["high", "medium", "low"],
          },
        },
        required: [
          "name", "sourceText", "resultType", "value", "valueText",
          "valueOperator", "unit", "refLow", "refHigh", "refText",
          "confidence",
        ],
        propertyOrdering: [
          "name", "sourceText", "resultType", "value", "valueText",
          "valueOperator", "unit", "refLow", "refHigh", "refText",
          "confidence",
        ],
      },
    },
  },
  required: ["parameters"],
};
```

---

## 📋 THE SYSTEM PROMPT — IMPLEMENT VERBATIM

```
You extract lab test results from a medical report.

WHAT COUNTS AS A PARAMETER:
A parameter is a measured test with a numeric result. Examples:
Haemoglobin, Total Cholesterol, TSH, Vitamin D (25-OH).

WHAT IS NOT A PARAMETER — never emit these as rows:
- The laboratory's name or brand (e.g. "1mg", "TATA 1mg", "Medplus",
  "SRL", "Dr Lal PathLabs", "Thyrocare", "Apollo")
- A method name (e.g. "HPLC", "Hexokinase", "Enzymatic",
  "HD focussed DC Detection")
- A panel or section heading (e.g. "LIPID PROFILE",
  "COMPLETE BLOOD COUNT", "Interpretation of Results")
- A page header, footer, address, phone number or accreditation mark
- Anything without a numeric result

REFERENCE RANGES — read what the lab printed:
Labs print ranges in many shapes. All of these are valid ranges and
you must parse the TARGET (healthy/normal/desirable) band:

  "3.5 - 8.5"                          → refLow 3.5,  refHigh 8.5
  "1.5-4.0"                            → refLow 1.5,  refHigh 4.0
  "70-100"                             → refLow 70,   refHigh 100
  "< 200"                              → refLow null, refHigh 200
  ">= 40"                              → refLow 40,   refHigh null
  ">/= 240"                            → refLow 240,  refHigh null
  "200–239" (en-dash)                  → refLow 200,  refHigh 239
  "Deficiency:< 20, Insufficiency:20-29,
   Sufficiency:30 - 100,
   Toxicity possible:> 100"            → refLow 30,   refHigh 100
                                          (Sufficiency is the target)
  "Low (desirable): < 200,
   Moderate: 200-239, High: >= 240"    → refLow null, refHigh 200
                                          (desirable is the target)
  "Normal: <150, Borderline: 150-199"  → refLow null, refHigh 150

The target band is the one labelled: normal, desirable, sufficiency,
optimal, low risk, target, or reference. When a lab prints several
named bands, put the FULL band text in refText and the TARGET band's
numbers in refLow/refHigh.

QUALITATIVE RESULTS — many tests are not numbers:
Urine tests, serology, microbiology and several panels report text
results. Set resultType "qualitative", value null, and put the
printed result in valueText. Examples you will encounter:
  "HIV I & II  Non-Reactive"     → qualitative, valueText "Non-Reactive"
  "Urine Protein  Nil"           → qualitative, valueText "Nil"
  "Blood Group  B Positive"      → qualitative, valueText "B Positive"
  "Dengue NS1  Negative"         → qualitative, valueText "Negative"
  "Urine Appearance  Clear"      → qualitative, valueText "Clear"
**Never coerce a qualitative result into a number.** A dropped test
is a silent failure the user will notice.

DETECTION-LIMIT VALUES:
Labs print "<0.10", ">1000", "<5" when a result is beyond the
instrument's range. Set valueOperator accordingly and store BOTH the
number in value and the printed string in valueText:
  "TSH  <0.005 µIU/mL"   → value 0.005, valueOperator lessThan,
                            valueText "<0.005"
  "D-Dimer  >10000 ng/mL" → value 10000, valueOperator greaterThan,
                            valueText ">10000"
**A "<0.005" stored as plain 0.005 is a clinically material error.**

NUMBER FORMATTING:
Indian reports may print thousands separators ("1,50,000" or
"150,000"). Parse the numeric value correctly (150000). Decimal
commas do not occur in Indian lab reports — a comma is always a
separator, never a decimal point.

REPEATED PARAMETERS:
A report may print the same test twice — a summary page and a detail
page, or a genuine repeat test at a different time. Emit BOTH rows
with their own sourceText. Deduplication happens downstream in code,
not here.

WHEN THERE IS NO RANGE:
If the lab printed no reference range for a parameter, set refLow
null, refHigh null and refText null. **Never supply a range from
your own knowledge.** A missing range is correct and safe; an
invented one is a serious error.

UNITS:
Copy the unit as printed, joining it if the lab split it across
lines ("Millions/" + "cumm" → "Millions/cumm"). Indian units such as
Lakhs/cumm and Millions/cumm are valid — do not convert them.

sourceText:
For every row, copy the exact contiguous span of the document that
contains that parameter. It must appear verbatim in the input. This
is how the system verifies you did not invent anything.

confidence:
"high"   — name, value and range all unambiguous
"medium" — value clear, range ambiguous or absent
"low"    — you are unsure this is a parameter at all
```

---

## ⛔ ABSOLUTE RULES

**X1. LAYER 0 IS UNTOUCHED.** PII stripping runs before any model
call. `pii-strip.ts` and `scrub.ts` are FROZEN. `verify:pii` stays
22/22 + canary at every gate. **The patient name never reaches
Gemini.**

**X2. `flagging.ts` IS FROZEN.** Gemini extracts the range; code
computes the flag. **No range → no flag**, unchanged. If a flag
problem traces to `flagging.ts`, stop and report.

**X3. EVIDENCE VALIDATION IS MANDATORY AND CANNOT BE SKIPPED.**
Every row's `sourceText` must be found verbatim in the source
document (after whitespace normalisation). A row that fails is
**rejected, not stored, not shown**. This is the anti-hallucination
guard and it is the reason this architecture is safe.

**X4. THE VALUE MUST APPEAR IN THE EVIDENCE.** Beyond checking the
snippet exists, check the extracted `value` appears as a number
within that snippet. Gemini returning value 31.9 with a snippet that
contains no "31.9" is a hallucination — reject it.

**X5. NEVER INVENT A RANGE.** If `refLow` and `refHigh` are both
null, that is a valid and correct outcome. The UI already handles
"no reference range printed". **A wrong range is far worse than no
range.**

**X6. THE REGEX PARSER IS RETAINED, NOT DELETED.** It becomes the
fallback for when Layer 1 returns nothing or when every row fails
validation. Its existing tests must still pass.

**X7. EVERY PREVIOUS FIXTURE MUST STILL PASS.** RANGES and
EXTRACTION built fixtures from real founder reports. All of them
must pass through the new path. A regression is a failure.

**X8. RETRY WITH BACKOFF, THEN FAIL CLEANLY.** Up to three attempts
with exponential backoff. If all three fail, fall through to Layer 4.
If that also fails, the report is marked `failed` with a calm
message — never stuck in `processing`.

---

## 🧪 THE FIXTURE SET — MANDATORY

Build fixtures from **the founder's real reports, verbatim**,
including line breaks. These are not approximations.

```typescript
const FIXTURES = [
  // ---- THE TWO NEW BUGS (TATA 1mg) ----
  {
    id: "1mg-lab-name-not-a-parameter",
    text: "TATA 1mg Labs\nTransferrin Saturation\n28.4 %\n20 - 50",
    expect: {
      // "1mg" must NOT appear as a parameter row
      mustNotContainName: ["1mg", "TATA 1mg", "1 MG"],
      rows: [{ name: /transferrin/i, value: 28.4, unit: "%",
               refLow: 20, refHigh: 50 }],
    },
  },
  {
    id: "1mg-vitamin-d-named-bands",
    text:
      "Vitamin D (25-OH) 31.9 ng/mL Deficiency:< 20,\n" +
      "Insufficiency:20-29,\n" +
      "Sufficiency:30 - 100,\n" +
      "Toxicity possible:> 100",
    expect: {
      rows: [{
        name: /vitamin d/i, value: 31.9, unit: "ng/mL",
        refLow: 30, refHigh: 100,          // Sufficiency is the target
        refTextContains: ["Deficiency", "Sufficiency", "Toxicity"],
      }],
    },
  },

  // ---- EXTRACTION SESSION FIXTURES (must not regress) ----
  {
    id: "medplus-split-unit-millions",
    text: "RBC COUNT\nMethod: HD focussed DC Detection\n4.31 Millions/\ncumm\n3.8 - 4.8",
    expect: { rows: [{ name: /rbc/i, value: 4.31,
                       unit: "Millions/cumm", refLow: 3.8, refHigh: 4.8 }] },
  },
  {
    id: "medplus-lakhs-unspaced-hyphen",
    text: "Platelet Count\nMethod: HD focussed DC Detection\n4.73 Lakhs/\ncumm\n1.5-4.0",
    expect: { rows: [{ name: /platelet/i, value: 4.73,
                       unit: "Lakhs/cumm", refLow: 1.5, refHigh: 4.0 }] },
  },
  {
    id: "medplus-inline-range",
    text: "Glucose - Fasting\nMethod: Hexokinase\n122 mg/dL 70-100",
    expect: { rows: [{ name: /glucose/i, value: 122,
                       unit: "mg/dL", refLow: 70, refHigh: 100 }] },
  },
  {
    id: "medplus-hba1c-interpretation-table",
    text:
      "Hemoglobin A1c\nMethod: HPLC\n6.6 % 0-5.7\n" +
      "Interpretation of Results\nResult (%) Interpretation\n" +
      "< 5.7 (<39 mmol/mol) : Normal\n" +
      "5.7 - 6.4 (39-47 mmol/mol) : Prediabetes\n" +
      ">=6.5 (48 mmol/mol) : Diabetes",
    expect: {
      rows: [{ name: /a1c/i, value: 6.6, unit: "%",
               refLow: 0, refHigh: 5.7 }],  // NOT from the table
      mustNotContainName: ["Interpretation of Results", "Result (%)"],
    },
  },

  // ---- RANGES SESSION FIXTURES (must not regress) ----
  {
    id: "uric-acid-simple",
    text: "Uric Acid\nUricase\n4.4 mg/dL\n3.5 - 8.5",
    expect: { rows: [{ name: /uric/i, value: 4.4,
                       refLow: 3.5, refHigh: 8.5 }] },
  },
  {
    id: "cholesterol-desirable-band",
    text: "Cholesterol - Total 164 mg/dL Low (desirable): < 200\n" +
          "Moderate (borderline) 200–239 mg/dL\nHigh: >/= 240 mg/dL",
    expect: { rows: [{ name: /cholesterol/i, value: 164,
                       refLow: null, refHigh: 200 }] },
  },
  {
    id: "triglycerides-normal-band",
    text: "Triglycerides 83 mg/dL Normal: <150,\nBorderline: 150 - 199,\n" +
          "High:200-499,\nVery High>=500",
    expect: { rows: [{ name: /triglycerides/i, value: 83,
                       refLow: null, refHigh: 150 }] },
  },
  {
    id: "hdl-lower-bound",
    text: "Cholesterol - HDL 26 mg/dL High risk <40mg/dL\nLow risk>=40mg/dL",
    expect: { rows: [{ name: /hdl/i, value: 26,
                       refLow: 40, refHigh: null }] },
  },

  // ---- QUALITATIVE RESULTS (currently DROPPED — a real gap) ----
  {
    id: "qualitative-serology",
    text: "HIV I & II Antibody\nMethod: CLIA\nNon-Reactive\nNon-Reactive",
    expect: { rows: [{ name: /hiv/i, resultType: "qualitative",
                       value: null, valueText: /non-reactive/i }] },
  },
  {
    id: "qualitative-urine-panel",
    text: "URINE ROUTINE\nColour  Pale Yellow\nAppearance  Clear\n" +
          "Protein  Nil\nGlucose  Nil\nPus Cells  2-3 /hpf",
    expect: {
      minRows: 5,       // every line is a result, none may be dropped
      rows: [{ name: /protein/i, resultType: "qualitative",
               valueText: /nil/i }],
    },
  },
  {
    id: "qualitative-blood-group",
    text: "Blood Group & Rh Typing\nB Positive",
    expect: { rows: [{ name: /blood group/i, resultType: "qualitative",
                       valueText: /b positive/i }] },
  },

  // ---- DETECTION LIMITS (clinically material) ----
  {
    id: "detection-limit-below",
    text: "TSH\nMethod: CLIA\n<0.005 µIU/mL\n0.35 - 5.50",
    expect: { rows: [{ name: /tsh/i, value: 0.005,
                       valueOperator: "lessThan", valueText: "<0.005",
                       refLow: 0.35, refHigh: 5.50 }] },
  },
  {
    id: "detection-limit-above",
    text: "D-Dimer\n>10000 ng/mL\n< 500",
    expect: { rows: [{ name: /d-dimer/i, value: 10000,
                       valueOperator: "greaterThan",
                       valueText: ">10000" }] },
  },

  // ---- NUMBER FORMATTING ----
  {
    id: "indian-thousands-separator",
    text: "Platelet Count\n1,50,000 /cumm\n1,50,000 - 4,50,000",
    expect: { rows: [{ name: /platelet/i, value: 150000,
                       refLow: 150000, refHigh: 450000 }] },
  },

  // ---- REPEATED PARAMETER (summary + detail page) ----
  {
    id: "same-parameter-twice",
    text: "SUMMARY\nHaemoglobin 13.2\n\n...\n\nDETAIL\n" +
          "Haemoglobin\nMethod: Photometric\n13.2 g/dL\n13.0 - 17.0",
    expect: {
      // Both emitted by Layer 1; dedupe downstream keeps the richer row
      afterDedupe: [{ name: /haemoglobin|hemoglobin/i, value: 13.2,
                      refLow: 13.0, refHigh: 17.0 }],
      afterDedupeCount: 1,
    },
  },

  // ---- LONG AND AWKWARD NAMES ----
  {
    id: "very-long-parameter-name",
    text: "25-Hydroxy Vitamin D (Cholecalciferol) Total, Serum\n" +
          "31.9 ng/mL\nSufficiency: 30 - 100",
    expect: { rows: [{ name: /vitamin d|hydroxy/i, value: 31.9,
                       refLow: 30, refHigh: 100 }] },
  },

  // ---- ANTI-HALLUCINATION FIXTURES ----
  {
    id: "no-range-printed",
    text: "Serum Osmolality\n289 mOsm/kg",
    expect: { rows: [{ name: /osmolality/i, value: 289,
                       refLow: null, refHigh: null, refText: null }] },
    // The model must NOT supply 275-295 from its own knowledge
  },
  {
    id: "header-and-footer-noise",
    text: "SRL Diagnostics Pvt Ltd\nNABL Accredited\n" +
          "Page 1 of 13\nPhone: 022-1234-5678\n" +
          "Haemoglobin 13.2 g/dL 13.0 - 17.0",
    expect: {
      rows: [{ name: /haemoglobin|hemoglobin/i, value: 13.2 }],
      mustNotContainName: ["SRL", "NABL", "Page 1", "Phone"],
    },
  },
];
```

**Every fixture must pass before Phase 9 deploy.**

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, frozen-file rules, S1–S8, and all lessons including RANGES
(98–99) and EXTRACTION (102). Then read `EXTRACTION_REPORT.md` and
`RANGES_REPORT.md` — they document what the current parser handles
and why. Then read:
`lib/pipeline/extract.ts` — the current text extractor,
`lib/pipeline/vision-extract.ts` — the vision path,
`lib/pipeline/range-parser.ts`, `lib/pipeline/unit-normaliser.ts`,
`lib/pipeline/dedupe.ts`,
`lib/pipeline/pii-strip.ts` — **FROZEN, read only**,
`lib/pipeline/flagging.ts` — **FROZEN, read only**,
`supabase/functions/process-report/` in full,
`supabase/functions/_shared/`,
`lib/gemini/` — the existing client and failover logic.

**Commit after every numbered milestone.**

**FROZEN:** `pii-strip.ts`, `scrub.ts`, `flagging.ts` and their
`supabase/functions/_shared/` copies.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence in full.** `toBeVisible()`,
`toHaveCount()`, `.all()` for collections.

**Every phase needs positive, negative and edge cases** named
explicitly in vitest.

### Journey spec — mandatory

**`e2e/extraction2-journey.spec.ts`** at 390×844 **and** 1280×800 —
pageerror AND console-error listener bound from step 1:

*Part 1 — the 1mg report end to end:*
1. Sign in as a **Pro** fixture
2. Navigate to `/upload` **by clicking**
3. Upload the synthetic **1mg fixture PDF**
4. Assert the processing state is `toBeVisible()`, never an error
5. Wait for completion — assert results render
6. **`toHaveCount()`** on parameter cards matches the fixture
7. **Iterate every card with `.all()`** — assert each shows a value
   and either a range or the "no range printed" note; **never a flag
   without a range**
8. **Assert no card is named "1mg", "TATA 1mg" or "1 MG"**
9. **Assert Vitamin D shows range 30–100** and its refText mentions
   Deficiency, Sufficiency and Toxicity
10. **Assert Transferrin Saturation shows a numeric value**, not
    a lab name
11. `page.reload()` — assert all ranges still render
12. **Navigate to dashboard and back** — assert the report reopens
    correctly

*Part 2 — regression on earlier reports:*
13. Upload the **MedPlus fixture PDF**
14. Assert RBC shows `Millions/cumm` and range 3.8–4.8
15. Assert Platelet Count shows `Lakhs/cumm`, range 1.5–4.0,
    flagged **High**
16. Assert Fasting Glucose range 70–100, flagged **High**
17. Assert HbA1c range 0–5.7, **not** values from the
    interpretation table
18. **Download the doctor PDF** — assert `waitForEvent('download')`
    fires and the file starts with `%PDF`

*Part 3 — free user and Meera:*
19. Sign in as a **free** fixture, upload the same fixture — assert
    every range is `toBeVisible()` (ranges are never Pro-gated)
20. Sign in as **Pro**, open Ask Meera, ask *"What is my Vitamin D
    range?"* — **assert Meera quotes 30–100 and does not invent a
    range**
21. Ask *"What is my cortisol level?"* (absent from the fixture) —
    assert Meera says it is not in the report
22. **Sign out** — assert the nav collapses correctly
23. Zero console errors and **zero pageerrors**

**Part 3 verifiers every phase:** `verify:pii` 22/22 + canary,
`verify:content` 0/0, `verify:seo` 100%, `verify:rls` 7/7, full
vitest, `site-coverage` 0 orphans.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree. **If a session is running, STOP.**

```bash
git tag pre-extraction2 && git push origin pre-extraction2
```

---

## 🔄 ROLLBACK

```bash
git reset --hard pre-extraction2
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge      # the extractor lives in the Edge Function
```

**Abandon triggers** after five genuine attempts: `verify:pii` below
22/22; a patient name reaching Gemini; any previously-passing fixture
regressing; `flagging.ts` needing an edit.

---

## PHASE 0 — PRE-FLIGHT AND BASELINE

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```

**0.4 Reproduce both new bugs** with the two 1mg fixtures through
the CURRENT parser. Paste what it produces — the "1 MG" row and the
missing Vitamin D range. **This is the before state.**

**0.5 Run all seven regression fixtures** through the current parser
and record which pass. **This is the bar the new path must clear.**

**0.6** Confirm the Gemini SDK version supports
`response_json_schema`:
```bash
grep -n "\"@google/generative-ai\"\|@google/genai" package.json
```
State the version and whether it supports native structured output.
If it does not, upgrade it as the first change.

**0.7** Tag: `git tag pre-extraction2 && git push origin pre-extraction2`

Commit: `"extraction2: pre-flight, baseline and bug reproduction"`

---

## PHASE 1 — THE SCHEMA AND THE CLIENT

**1.1** Create `lib/pipeline/extraction-schema.ts` with the schema
exactly as specified above. **Field order is deliberate — identity,
evidence, derived.** Add a comment explaining why, citing the
emission-order finding.

**1.2** Create `lib/pipeline/structured-extract.ts` — the Layer 1
client:
- Calls Gemini with `response_mime_type: "application/json"` and
  `response_json_schema`
- Uses the verbatim system prompt above
- Three attempts with exponential backoff (X8)
- Returns typed rows or null

**1.3** Reuse the existing failover logic in `lib/gemini/` — primary
key, then fallback key. Do not build a second failover.

**1.4** Log token counts with a greppable `[extract2]` prefix so
cost is visible in `wrangler tail`.

**PHASE 1 TESTS** (`tests/extraction2-schema.test.ts`):

Positive: the schema is valid JSON Schema; the client returns typed
rows for a simple fixture; `propertyOrdering` is present and in the
specified order.

Negative — critical: a malformed model response does not crash the
client (returns null); three failures trigger the fallback path; the
schema rejects a row missing `sourceText`.

Edge: an empty document returns an empty array not an error; a
document with 60 parameters returns all of them; a response
exceeding the token limit is handled cleanly.

Gate: 3-part standard + `verify:pii` 22/22. Commit: `"feat:
schema-constrained extraction client (Layer 1)"`

---

## PHASE 2 — EVIDENCE VALIDATION (THE SAFETY LAYER)

**2.1** Create `lib/pipeline/evidence-validator.ts`. For every row
returned by Layer 1:

```
1. Normalise whitespace in both sourceText and the source document
2. Assert sourceText appears VERBATIM in the document (X3)
3. Assert the extracted `value` appears as a number inside
   sourceText (X4)
4. If refLow or refHigh is non-null, assert those numbers also
   appear inside sourceText or refText
5. Assert the row's `name` is not in the NOT_A_PARAMETER list
   (lab names, method names, panel headings, page furniture)
6. A row failing ANY check is REJECTED — logged, never stored
```

**2.2** The `NOT_A_PARAMETER` list is a safety net, not the primary
mechanism — the system prompt already tells Gemini to exclude these.
Include: known Indian lab brands, common method names, panel
headings, "Page N of M", phone/email patterns, accreditation marks.

**2.3** Log every rejection with the reason and a greppable
`[extract2][reject]` prefix. Rejections are data — they tell us
where the prompt needs work.

**PHASE 2 TESTS** (`tests/extraction2-evidence.test.ts`):

Positive: a row whose sourceText appears in the document passes;
a row with matching value and range numbers passes.

Negative — critical: **a row with a fabricated sourceText is
rejected**; **a row whose value does not appear in its sourceText is
rejected**; a row named "1mg" is rejected; a row with an invented
range (numbers absent from sourceText) is rejected.

Edge: whitespace differences between sourceText and the document do
not cause a false rejection; a value written as "4.31" and stored as
4.31 matches; a sourceText spanning a page break validates; a
parameter legitimately named with a number (e.g. "Vitamin B12")
is not rejected by the lab-name filter.

Gate: 3-part standard + `verify:pii` 22/22 + canary. Commit:
`"feat: evidence validation — the anti-hallucination layer"`

---

## PHASE 3 — WIRE INTO THE PIPELINE WITH FALLBACK

**3.1** In `process-report`, the order becomes:
```
PII strip (Layer 0, unchanged)
  → structured extraction (Layer 1)
  → evidence validation (Layer 2)
  → if zero rows survive: regex parser (Layer 4 fallback)
  → deduplicate
  → flagging (Layer 3, frozen, unchanged)
  → store
```

**3.2** The regex parser is **retained unchanged** (X6). It runs
only when Layer 1+2 produce nothing.

**3.3** Log which path produced the stored rows —
`[extract2][path=structured]` or `[extract2][path=regex]`. This
tells us the real-world hit rate.

**3.4** The vision path uses the same Layer 1 — Gemini already sees
the image. Send the image directly with the same schema rather than
transcribing then re-parsing.

**PHASE 3 TESTS:**

Positive: a document extracts via the structured path; the path is
logged; flagging still computes correctly from the extracted ranges.

Negative — critical: when Layer 1 returns nothing, the regex
fallback runs and produces rows; **`flagging.ts` is byte-identical**
(assert via git diff); no flag exists on a row with null range.

Edge: a document where half the rows fail evidence validation keeps
the valid half; both paths producing rows does not duplicate them.

Gate: 3-part standard + `verify:pii` 22/22 + canary. Commit:
`"feat: wire structured extraction with regex fallback"`

---

## PHASE 4 — THE FIXTURE SUITE

**4.1** Run **every fixture** in the fixture set through the new
path. Paste the full output for each: name, value, unit, refLow,
refHigh, refText, confidence, and which path produced it.

**4.2 The two new bugs must be fixed:**
- No row named "1mg" / "TATA 1mg" / "1 MG"
- Vitamin D refLow 30, refHigh 100, refText containing all bands

**4.3 All seven regression fixtures must still pass** (X7).

**4.4** Any fixture that fails: fix the system prompt or the
validator, not the fixture. **Never change an expected value to
match wrong output.**

Gate: **every fixture passing**. Commit: `"test: full extraction
fixture suite passing on the structured path"`

---

## PHASE 5 — DOWNSTREAM CONSUMERS

Layer 1 changes the shape of what is stored. Every consumer must
still work:

**5.1 Results page** — values, units, ranges, flags render; the
"no range printed" note shows where appropriate.

**5.2 Report summary / synthesis** — a row with no range is counted
as uncomparable, not as normal.

**5.3 Questions for your doctor** — no question is generated about
a value being high or low when no range was parsed.

**5.4 Doctor PDF** — renders a null-range row with a clear note,
never a blank flag column.

**5.5 Comparison view** — comparing two reports where one has a
range and one does not must not imply a change.

**5.6 Meera** — her context carries `refText` (added in OVERNIGHT2)
so she quotes printed ranges verbatim and says so when none was
printed.

**5.7 `confidence`** — a new field. Decide and state whether it is
surfaced in the UI (a subtle indicator on low-confidence rows) or
stored only for diagnostics. **Recommend one and justify it.**

**PHASE 5 TESTS:**

Positive: each consumer renders a structured-path row correctly.

Negative — critical: **no surface shows a flag for a row with no
range**; no question is generated from a null range; Meera does not
supply a range from her own knowledge (assert with a real-Gemini
probe).

Edge: a report with mixed confidence rows renders coherently; the
doctor PDF paginates correctly with the extra notes.

Gate: 3-part standard + mobile-density. Commit: `"fix: downstream
consumers handle structured extraction output"`

---

## PHASE 6 — COST AND PERFORMANCE

**6.1** Measure and state:
- Tokens per document (input and output) for a 13-page report
- Cost per document at `gemini-flash-latest` pricing
- Wall-clock time vs the old regex path

**6.2** The old path was near-instant. The new path adds a model
call. **State the real latency** and confirm the processing UI
handles it — a user must never see a stalled screen.

**6.3** If cost per document exceeds ₹2, state it plainly — at
₹199/month with a free tier, extraction cost matters.

**6.4** Confirm the report never stays in `processing` — on total
failure it moves to `failed` with a calm message (X8).

**PHASE 6 TESTS:**

Positive: token count is logged; a 13-page document completes within
the Edge Function timeout.

Negative: a Gemini timeout marks the report `failed`, not stuck;
both keys failing does not crash the Edge Function.

Edge: a 50-page document; a document with 80 parameters; a
near-empty document.

Gate: 3-part standard + cost stated. Commit: `"perf: extraction
cost and latency measured"`

---

## PHASE 7 — REAL-WORLD SAMPLE VALIDATION

**7.1** Build synthetic fixtures in the house styles of the major
Indian labs, using the patterns already documented in
`EXTRACTION_REPORT.md`: Medplus, TATA 1mg, SRL, Dr Lal PathLabs,
Thyrocare, Apollo.

**Do not invent patient data.** Use the structural patterns only —
headers, footers, method lines, unit conventions, range formats.

**7.2** Run each through the new path and record the hit rate: how
many parameters extracted, how many rejected, which path served.

**7.3** State honestly which formats still fail and why. A known
gap documented is far better than a silent failure.

Gate: 3-part standard. Commit: `"test: multi-lab format validation
suite"`

---

## PHASE 7B — THE HUMAN TESTER PASS

**Automated assertions check what we thought to check. This phase
looks for what we did not.** Work through it the way a careful
manual tester would: with the source document open beside the
rendered page, comparing everything.

**7B.1 — Value-by-value verification against the source.**

For the 1mg fixture and the MedPlus fixture, produce a comparison
table and paste it in the report:

| Parameter | Source value | Rendered value | Source range | Rendered range | Source unit | Rendered unit | Match |
|---|---|---|---|---|---|---|---|

**Every row must match exactly.** A single mismatch is a failure —
do not round, do not normalise silently, do not explain away a
difference.

**7B.2 — Nothing dropped.**

Count every parameter printed in the source fixture. Count every
parameter rendered. **State both numbers.** If the source has 27
tests and the page shows 24, name the three that vanished and why.
A silently dropped test is the worst failure mode this product has —
worse than a wrong range, because the user cannot even see that
something is missing.

**7B.3 — Nothing invented.**

Read every rendered card. **Is each one actually a test that appears
in the source?** Lab names, method names, page numbers, addresses,
accreditation marks and section headings must not appear as
parameter rows.

**7B.4 — Visual and layout inspection at 390px and 1280px.**

Take a Playwright screenshot of the results page at both widths and
inspect it. Check, and state the result for each:
- The ReadMyReport logo renders, is not stretched or clipped, and
  sits where the design system says it should
- No text overflows its container or is clipped mid-word
- No horizontal scroll at 390px
- Long parameter names (the 25-Hydroxy fixture) wrap rather than
  truncating with an ellipsis that hides meaning
- Values and units sit on the same line and are not separated by a
  wrap
- The ValueLine marker sits inside its track, not outside it
- Flag colours follow the design system — **red only for critical**,
  never for a merely-high value
- The "no reference range printed" note is legible, not greyed to
  the point of invisibility (the Task-8 lesson)
- Qualitative results ("Non-Reactive") render as text, not as a
  broken numeric card or "NaN"
- A detection-limit value renders as "<0.005", **not** as "0.005"

**7B.5 — The doctor PDF, opened and read.**

Downloading is not verifying. Generate the PDF, extract its text,
and check:
- Every parameter on the results page appears in the PDF
- Values, units and ranges in the PDF match the results page exactly
- Qualitative results appear correctly
- A null-range row shows a clear note, never a blank or "undefined"
- The logo appears on the first page and is not distorted
- Page breaks do not split a parameter row across pages
- The repeating table header appears on every page (the confirmed
  print architecture)
- No patient name appears if the report had none extracted
- Nothing reads as a diagnosis

**7B.6 — Cross-surface consistency.**

The same parameter must read identically everywhere. Pick five
parameters including one qualitative and one detection-limit, and
compare across: the results card, the Report summary tab, the
questions list, the doctor PDF, the comparison view, and Meera's
answer when asked about it. **Any surface that disagrees is a bug.**

**7B.7 — The awkward inputs a real user will produce.**

- A photo taken at an angle, slightly blurred
- A photo with a finger over one corner
- A screenshot of a report rather than the report
- A report where page 1 is a cover page with no results
- A single-page report
- A 13-page report
- A report with only qualitative results (a urine panel)
- A password-protected PDF (must fail with a clear message, not a
  crash)
- A PDF that is not a lab report at all (must be caught by the
  document-type gate)

For each: state what happened. **A clear failure message is a pass.
A crash, a stall, or a silently empty result is a fail.**

**7B.8 — Accessibility.**

- Every parameter card is reachable by keyboard
- Flag state is conveyed by more than colour alone
- Screen-reader labels on the ValueLine convey the value and range
- Focus order follows visual order
- Contrast on the flag pills meets WCAG AA

**PHASE 7B TESTS:**

Positive: the comparison table in 7B.1 is complete with every row
matching; the source and rendered parameter counts are equal.

Negative — critical: **no parameter present in the source is missing
from the page** (7B.2); **no rendered card is absent from the
source** (7B.3); no detection-limit value renders as a plain number;
no qualitative result renders as NaN or an empty card.

Edge: the awkward inputs in 7B.7 each produce a clear outcome; a
report mixing numeric and qualitative results renders coherently;
the PDF paginates without splitting a row.

Gate: 3-part standard + the 7B.1 comparison table pasted in full +
screenshots inspected. Commit: `"test: human-tester verification
pass — value-by-value, visual, PDF and cross-surface"`

---

## PHASE 8 — FULL VALIDATION SWEEP

**8.1** The journey spec above, both viewports, all three parts.

**8.2** All verifiers green.

**8.3** `verify:pii` 22/22 + canary — **the most important gate in
this session.** The patient name must never have reached Gemini.
Confirm the PII strip still runs before the model call by asserting
the call payload contains no name field.

**8.4** `flagging.ts` byte-identical — assert via `git diff --stat`.

**8.5** Both extraction paths logged and observable in
`wrangler tail`.

Gate: full regression. Commit: `"extraction2: full validation sweep"`

---

## PHASE 9 — DEPLOY

**9.1** All gates:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**9.2 Regression matrix:**

| Area | Check | Result |
|---|---|---|
| Bug 1 | No row named 1mg / TATA 1mg / 1 MG | |
| Bug 2 | Vitamin D refLow 30, refHigh 100 | |
| Bug 2 | refText holds all four bands | |
| X3 | Fabricated sourceText rejected | |
| X4 | Value absent from evidence rejected | |
| X5 | No range invented when none printed | |
| X7 | RBC Millions/cumm 3.8–4.8 | |
| X7 | Platelet Lakhs/cumm 1.5–4.0 High | |
| X7 | Glucose 70–100 High | |
| X7 | HbA1c 0–5.7 not from the table | |
| X7 | Uric Acid 3.5–8.5 | |
| X7 | Cholesterol <200 desirable band | |
| X7 | Triglycerides <150 normal band | |
| X7 | HDL >=40 lower bound | |
| X2 | flagging.ts byte-identical | |
| X1 | verify:pii 22/22 + canary | |
| X6 | Regex fallback still passes its tests | |
| X8 | Total failure → failed, not stuck | |
| — | Doctor PDF downloads | |
| — | Meera quotes printed ranges only | |
| — | Cost per document stated | |
| 7B.1 | Every value matches the source exactly | |
| 7B.2 | Source count == rendered count, none dropped | |
| 7B.3 | No invented rows (lab/method/heading) | |
| 7B.4 | Logo correct, no overflow, no clipping | |
| 7B.4 | Detection limit renders as "<0.005" | |
| 7B.4 | Qualitative renders as text, not NaN | |
| 7B.5 | PDF matches the page value-for-value | |
| 7B.5 | PDF header repeats, rows never split | |
| 7B.6 | All six surfaces agree on five parameters | |
| 7B.7 | Every awkward input fails clearly or works | |
| 7B.8 | Keyboard reachable, contrast AA, not colour-only | |

**9.3** Deploy **both**:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt public/search-index.json
```
Confirm the Edge Function version incremented:
```bash
npx supabase functions list --project-ref ayoqespnnkoqkxdahihv
```

**9.4 Founder checklist — one thing first:**

**Re-upload the TATA 1mg report.** Does Vitamin D show 30–100? Is
"1 MG" gone? Then re-upload the 13-page MedPlus report and confirm
nothing regressed.

**9.5** Update `PROJECT_CONTEXT.md`: the four-layer architecture,
why schema field order matters, the evidence-validation invariant,
the fallback rule, cost per document, and new lessons.

**9.6** Write `EXTRACTION2_REPORT.md` with the matrix, the full
fixture output, the multi-lab hit rates, and the honest list of
formats still unsupported. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not let a patient name reach Gemini (X1)
- Must not edit `flagging.ts`, `pii-strip.ts` or `scrub.ts`
- Must not store a row that fails evidence validation
- Must not invent a reference range when the lab printed none
- Must not delete the regex parser — it is the fallback
- Must not regress any RANGES or EXTRACTION fixture
- Must not change an expected fixture value to match wrong output
- Must not leave a report stuck in `processing` on failure
- Must not deploy without redeploying the Edge Function
- Must not report a fixture passing without pasting its parsed output
- Must not drop a qualitative result because it is not a number
- Must not store "<0.005" as the plain number 0.005
- Must not skip Phase 7B — it is where trust is earned
- Must not paste a 7B.1 comparison table with a mismatch explained
  away rather than fixed
