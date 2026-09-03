# ReadMyReport — Extraction Robustness: All Indian Lab Report Formats

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–7
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

The founder has uploaded real reports from Medplus and found that
basic parameters — RBC, Platelet Count, Fasting Glucose, HbA1c —
are not being extracted correctly. The ranges are printed on the
report. The extraction is failing them.

**This is the third extraction fix session.** The previous two fixed
specific formats the founder showed us. The founder's correct
diagnosis: *"we cannot control the way it will be written — we need
to fix our code to handle all scenarios."*

**This session does not fix one lab's format. It hardens the
extractor against the full universe of Indian lab report patterns.**

---

## THE LIVE EVIDENCE — EXACT TEXT FROM THE REPORT

```
RBC COUNT
Method: HD focussed DC Detection
4.31 Millions/
cumm
3.8 - 4.8

Platelet Count
Method: HD focussed DC Detection
4.73 Lakhs/
cumm
1.5-4.0

Mean Platelet Volume
Method: Calculated from PCT and Platelet count
10.6 fL 7 - 11

Glucose - Fasting
Method: Hexokinase
122 mg/dL 70-100

Hemoglobin A1c
Method: HPLC
6.6 % 0-5.7
Interpretation of Results
Result (%) Interpretation
< 5.7 (<39 mmol/mol) : Normal
5.7 - 6.4 (39-47 mmol/mol) : Prediabetes
>=6.5 (48 mmol/mol) : Diabetes
```

---

## THE FOUR FAILURE MODES — DIAGNOSED

**F-MODE 1 — Unit split across lines:**
```
4.31 Millions/
cumm
```
The unit `Millions/cumm` is printed across two lines. `unpdf` returns
them as separate text runs. The extractor reads `4.31` with unit
`Millions/` and `cumm` as a separate token, orphaning the range
`3.8 - 4.8`.

**F-MODE 2 — Indian-specific units:**
`Millions/cumm`, `Lakhs/cumm` — both are standard Indian haematology
units. If they are not in the unit normaliser, the extractor fails
to recognise the field boundary and misattributes what follows.

**F-MODE 3 — Unspaced hyphen ranges:**
```
1.5-4.0
70-100
```
vs the spaced version `3.8 - 4.8`. The RANGES session normalised
en-dash and em-dash but may not have normalised the no-space hyphen
pattern. These are the same range format and must parse identically.

**F-MODE 4 — Interpretation tables following a range:**
```
6.6 % 0-5.7
Interpretation of Results
Result (%) Interpretation
< 5.7 (<39 mmol/mol) : Normal
5.7 - 6.4 (39-47 mmol/mol) : Prediabetes
>=6.5 (48 mmol/mol) : Diabetes
```
The correct range is `0-5.7` on the value line. The interpretation
table below contains range-like strings that may be confusing the
extractor into treating `< 5.7` as the range. The table is metadata,
not the reference range.

---

## THE BROADER PRINCIPLE — WHAT THIS SESSION ACTUALLY FIXES

The four failure modes above are **universal patterns across Indian
lab reports**, not Medplus-specific quirks. Every major Indian lab
uses LIS (Laboratory Information Systems) software that produces
these patterns:

| Pattern | Labs that use it |
|---|---|
| Unit split across lines | Medplus, SRL, Dr Lal PathLabs, Thyrocare |
| `Millions/cumm`, `Lakhs/cumm` | All Indian haematology panels |
| Unspaced hyphen ranges | Common across all labs |
| Interpretation tables | HbA1c, lipids, TSH across all labs |
| First-page summary + detail pages | Medplus, SRL, Apollo Diagnostics |

**Fixing these four patterns fixes the majority of extraction
failures across Indian reports.**

---

## THE MEDPLUS FIRST-PAGE SUMMARY PATTERN

Medplus prints a summary of all parameters on page one, then repeats
each in detail on subsequent pages. The extractor must:

1. **Not double-count** — if a parameter appears on the summary page
   and the detail page with the same value, deduplicate to one row
2. **Prefer the detail page** — the detail page has the method,
   the full reference range, and any interpretation table; the
   summary page may have a truncated range or no range at all
3. **Not fail if only the summary page is uploaded** — a user who
   photographs only page one should get what's on that page

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, S1–S8, the Content V2 citation standard,
and all lessons including RANGES lessons 98–99. Then read
`RANGES_REPORT.md` carefully — it describes what was already fixed
and how. Then read:
`supabase/functions/process-report/` — the Edge Function in full,
`supabase/functions/_shared/extract.ts` — the text extraction path,
`supabase/functions/_shared/vision-extract.ts` — the vision path,
`supabase/functions/_shared/range-parser.ts` — the range parser from
RANGES,
`supabase/functions/_shared/unit-normaliser.ts` — the unit
normalisation,
`supabase/functions/_shared/dedupe.ts` — the deduplication logic,
`supabase/functions/_shared/flagging.ts` — **FROZEN, read only**,
`lib/pipeline/pii-strip.ts` — **FROZEN, read only**.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Reproduce every failure mode with a
fixture before touching code. Fix the root cause. Rerun the gate.
After five genuine attempts on one failure, log it in
`PROJECT_CONTEXT.md` and continue. Do not abandon before five; do
not spend more than five. **Never delete a failing test. Never weaken
an assertion. Never skip a test. Never change an expected value to
match wrong output.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` stays 22/22 + canary.

---

## ⛔ ABSOLUTE RULES

**E1. REPRODUCE BEFORE FIXING.** Build a fixture from the exact text
above and run it through the extraction path. Paste the output
showing which fields parsed and which did not. **Do not theorise
from reading the code.**

**E2. EVERY PREVIOUS FIX MUST STILL WORK.** The RANGES session fixed
en-dash ranges, banded ranges, and bounded ranges. Uric Acid `3.5 -
8.5` must still parse. Total Cholesterol `< 200` must still parse.
Lipid bands must still parse. **Regression-test all of them
explicitly.**

**E3. NEVER INVENT A RANGE.** If the text cannot be parsed to a
real range, the parameter gets no range and no flag. A wrong range
is worse than no range.

**E4. THE VISION PATH AND THE PDF PATH MUST BEHAVE IDENTICALLY.**
Any fix to the text extractor applies to both paths. A unit that
parses from a PDF must parse when Gemini transcribes it from a photo.

**E5. `flagging.ts` IS FROZEN.** If a flag problem is traced to it,
stop and report rather than editing.

**E6. HBAC1 DUAL THRESHOLDS MUST STILL WORK.** FIXES4 built dual
diabetic/non-diabetic thresholds for HbA1c. The extraction fix must
not overwrite the stored dual-threshold display with a single range.
Verify after Phase 3 that the HbA1c parameter page still shows both
the standard threshold and the diabetic threshold — the extraction
stores the printed range, the content layer adds the clinical
context.

**E7. THE DEDUPLICATION LOGIC MUST PREFER THE DETAIL PAGE.** If a
parameter appears on page one (summary) and page five (detail), the
detail page's range wins. The value should be the same on both — if
it differs, flag it for review rather than silently picking one.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence applies in full.**

### The fixture set — MANDATORY

Build fixtures from the **exact text in the live evidence section**
— verbatim, including the line breaks in `Millions/\ncumm`. These
are not approximations. **If the fixture does not match the real
text, it is not testing the real problem.**

The fixture set must cover:

```typescript
const FIXTURES = [
  // F-MODE 1 + 2: split unit, Indian unit
  { text: 'RBC COUNT\n4.31 Millions/\ncumm\n3.8 - 4.8',
    expected: { value: 4.31, unit: 'Millions/cumm',
                ref_low: 3.8, ref_high: 4.8 } },

  // F-MODE 2 + 3: Lakhs, unspaced hyphen
  { text: 'Platelet Count\n4.73 Lakhs/\ncumm\n1.5-4.0',
    expected: { value: 4.73, unit: 'Lakhs/cumm',
                ref_low: 1.5, ref_high: 4.0 } },

  // F-MODE 3: unspaced hyphen, inline range
  { text: 'Glucose - Fasting\n122 mg/dL 70-100',
    expected: { value: 122, unit: 'mg/dL',
                ref_low: 70, ref_high: 100 } },

  // F-MODE 4: interpretation table after range
  { text: 'Hemoglobin A1c\n6.6 % 0-5.7\n' +
          'Interpretation of Results\n' +
          'Result (%) Interpretation\n' +
          '< 5.7 (<39 mmol/mol) : Normal\n' +
          '5.7 - 6.4 (39-47 mmol/mol) : Prediabetes\n' +
          '>=6.5 (48 mmol/mol) : Diabetes',
    expected: { value: 6.6, unit: '%',
                ref_low: 0, ref_high: 5.7 } },

  // REGRESSION: RANGES fixes must still work
  { text: 'Uric Acid\n4.4 mg/dL\n3.5 - 8.5',
    expected: { value: 4.4, unit: 'mg/dL',
                ref_low: 3.5, ref_high: 8.5 } },
  { text: 'Total Cholesterol\n164 mg/dL\nLow (desirable): < 200\nModerate: 200-239\nHigh: >=240',
    expected: { value: 164, unit: 'mg/dL',
                ref_high: 200, ref_low: null } },
  { text: 'Triglycerides\n83 mg/dL\nNormal: <150, Borderline: 150-199',
    expected: { value: 83, unit: 'mg/dL',
                ref_high: 150, ref_low: null } },
];
```

**Every fixture must pass before Phase 7 deploy.** Any fixture that
still fails means the fix is incomplete.

### Journey spec — mandatory

**`e2e/extraction-journey.spec.ts`** at 390×844 **and** 1280×800 —
**pageerror listener AND console error collector bound from step 1:**

*Part 1 — Pro user, Medplus fixture:*
1. Sign in as a Pro fixture
2. Navigate to `/upload` **by clicking** — not `goto`
3. Upload the **Medplus fixture PDF**
4. Assert the processing state is `toBeVisible()`,
   **never an error state**
5. Wait for completion — assert results render
6. **Assert `toHaveCount()` on parameter cards matches the number
   of parameters in the fixture**
7. **Iterate every parameter card with `.all()`** and assert each:
   - Value is `toBeVisible()`
   - Unit is `toBeVisible()` and correct
   - Range is `toBeVisible()` or the "no range" note is shown —
     **never a flag with no range**
8. **Assert specifically by name** (using `getByText()` or a
   test-id):
   - RBC: unit `Millions/cumm` `toBeVisible()`, range `3.8–4.8`
     `toBeVisible()`
   - Platelet Count: unit `Lakhs/cumm` `toBeVisible()`, range
     `1.5–4.0` `toBeVisible()`, flagged **High**
   - Fasting Glucose: range `70–100` `toBeVisible()`, flagged
     **High**
   - HbA1c: range `0–5.7` `toBeVisible()`, NOT the interpretation
     table values
9. `page.reload()` — assert **all four parameters still show their
   ranges** after reload (this is the test that catches a stored
   null that renders from the DB)
10. **Navigate to the dashboard and back** — assert the report opens
    correctly and ranges are still visible
11. Open the doctor PDF — assert `page.waitForEvent('download')`
    fires and the file is non-empty
12. **Assert the Report summary tab shows the correct flag counts**
    — High flags for Platelet and Glucose, not phantom flags

*Part 2 — Free user sees the same ranges:*
13. Sign in as a free fixture, upload the same fixture
14. Assert **all four parameters show their ranges** — free users
    are never shown blurred data, ranges are not Pro-gated
15. Assert zero console errors and **zero pageerrors** — the
    collector from step 1 must show an empty array

*Part 3 — Meera knows the ranges:*
16. Sign in as a Pro fixture on a completed report
17. Open Ask Meera, ask: *"What is my HbA1c range?"*
18. **Assert Meera references `0-5.7` or `5.7` — not the
    interpretation table values** and does not say the range
    was not printed

**Part 3 — verifiers every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7,
full vitest, `site-coverage` 0 orphans.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, NAV commits present. **If a session is running, STOP.**

---

## 🔄 ROLLBACK

```bash
git tag pre-extraction && git push origin pre-extraction
```
Revert:
```bash
git reset --hard pre-extraction
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
```
**The Edge Function must be redeployed on rollback** — the extractor
lives there.

**Abandon triggers** after five genuine attempts: `verify:pii` below
22/22; any previously-passing fixture now failing; `flagging.ts`
needing an edit.

---

## PHASE 0 — PRE-FLIGHT AND REPRODUCTION

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```

**0.4 REPRODUCE ALL FOUR FAILURE MODES BEFORE TOUCHING ANYTHING.**

Run every fixture in the fixture set through the extraction path and
paste the output — what was parsed, what was not, and what the
stored fields look like (`value`, `unit`, `ref_low`, `ref_high`,
`ref_text`, `flag`).

**Specifically state for each fixture:**
- Did the value parse correctly?
- Did the unit parse correctly, or was it split?
- Did the range parse correctly?
- Was a flag assigned? If so, is it correct?

**Do not touch the code until this output is pasted.**

**0.5 Verify the current state of RANGES fixes:**

Run the three regression fixtures (Uric Acid, Total Cholesterol,
Triglycerides) and confirm they still pass. If any has regressed,
fix that first before adding new fixes.

**0.6** Tag: `git tag pre-extraction && git push origin pre-extraction`

Commit: "extraction: pre-flight and reproduction".

---

## PHASE 1 — LINE-CONTINUATION AND UNIT NORMALISATION
### (F-MODE 1 and F-MODE 2)

**1.1 Join continuation lines before any parsing.**

When `unpdf` splits a line like `Millions/cumm` across two text
runs, the extractor must join them before attempting to identify
fields. The heuristic:

A line ending in `/` or `-` that is followed by a line that starts
with a word character and contains no digits is a continuation.
Join them with no separator:

```
"Millions/" + "cumm" → "Millions/cumm"
"Lakhs/" + "cumm" → "Lakhs/cumm"
```

**Test the heuristic against these counter-examples** — lines that
end in `/` and are NOT continuations:
- A range like `70 / 100` should not be joined to the next line
- A fraction in a method name should not be joined

**1.2 Add Indian haematology units to the normaliser:**

```
Millions/cumm  → Millions/cumm  (canonical)
million/cumm   → Millions/cumm
Mill/cumm      → Millions/cumm
Lakhs/cumm     → Lakhs/cumm     (canonical)
lakh/cumm      → Lakhs/cumm
L/cumm         → Lakhs/cumm     (only in haematology context)
cells/cumm     → cells/cumm
K/cumm         → K/cumm
```

**1.3** The vision path must also normalise these. When Gemini
transcribes `Millions/cumm` it may produce `Millions/ cumm` or
`Millions /cumm` — normalise all variants.

**PHASE 1 TESTS** (`tests/extraction-units.test.ts`):

Positive: `4.31 Millions/\ncumm` parses to value 4.31, unit
`Millions/cumm`; `4.73 Lakhs/\ncumm` parses to 4.73, `Lakhs/cumm`.

Negative — critical: **the continuation join does not fire on a
range expressed as a fraction** (assert with a counter-example);
a normal two-line parameter without a continuation marker is not
joined.

Edge: `Millions /cumm` with a space before the slash; `millions/
CUMM` in all caps; a method line containing a slash is not joined
to the next line.

Gate: 3-part standard + `verify:pii` 22/22 + canary. Commit:
"fix: join split units (Millions/cumm, Lakhs/cumm) before parsing".

---

## PHASE 2 — UNSPACED HYPHEN RANGES
### (F-MODE 3)

**2.1** The RANGES session normalised en-dash and em-dash. Confirm
whether it also normalised the no-space pattern `1.5-4.0`.

If it did not, add it now. The normalisation order must be:

1. Strip `>/=` → `>=`, `</=` → `<=`
2. Replace en-dash (–) and em-dash (—) with hyphen (-)
3. **Normalise `1.5-4.0` → `1.5 - 4.0`** (add spaces around hyphen
   when flanked by digits on both sides)
4. Then parse as before

**2.2** The tricky case — a hyphen in a parameter name:
`Glucose - Fasting` must not have its hyphen normalised to a range
separator. The rule: **a hyphen flanked by digits on both sides is
a range separator; a hyphen flanked by text is a name separator.**

**PHASE 2 TESTS** (`tests/extraction-ranges.test.ts`):

Positive: `1.5-4.0` parses to ref_low 1.5, ref_high 4.0; `70-100`
parses to ref_low 70, ref_high 100; `3.8 - 4.8` still parses (E2).

Negative — critical: `Glucose - Fasting` is not parsed as a range;
a parameter name with a hyphen does not have its name corrupted.

Edge: `1.5 -4.0` with a space before the hyphen only; `1.5- 4.0`
with a space after only; negative reference values like `-1.5 - 4.0`
(rare but real).

Gate: 3-part standard. Commit: "fix: unspaced hyphen ranges parse
identically to spaced ones".

---

## PHASE 3 — INTERPRETATION TABLE SUPPRESSION
### (F-MODE 4)

**3.1** HbA1c and several other parameters print an interpretation
table immediately after the value and range:

```
6.6 % 0-5.7
Interpretation of Results
Result (%) Interpretation
< 5.7 (<39 mmol/mol) : Normal
5.7 - 6.4 (39-47 mmol/mol) : Prediabetes
>=6.5 (48 mmol/mol) : Diabetes
```

The correct range is `0-5.7` on the value line. The interpretation
table is metadata and must not be parsed as part of the range.

**Detection heuristic:** a line matching `Interpretation of Results`
or `Result.*Interpretation` signals the start of an interpretation
table. Everything from that line until the next parameter name is
table content, not range data.

**3.2** The interpretation table in `ref_text`. The full text
`0-5.7 / < 5.7: Normal / 5.7-6.4: Prediabetes / >=6.5: Diabetes`
is useful to show the user — it explains the clinical significance.
Store it in `ref_text` so the results page can display it.

**3.3** This applies to the vision path as well. Gemini transcribes
the table; the same suppression heuristic applies to the
transcribed text.

**PHASE 3 TESTS** (`tests/extraction-interpretation.test.ts`):

Positive: HbA1c with interpretation table parses `0-5.7` as the
range, not `< 5.7`; the full interpretation text is in `ref_text`.

Negative — critical: the range is **not** taken from the
interpretation table (assert `ref_high` is 5.7, not from the
table); no value from the table rows appears as a standalone
parameter; the table text does not appear as a flag.

Edge: a parameter with an interpretation table but no printed range
above it gets no range (E3); a table with only two bands; a table
where the normal band is not the first entry.

Gate: 3-part standard + `verify:pii` 22/22. Commit: "fix: suppress
interpretation tables from range parsing; store in ref_text".

---

## PHASE 4 — MEDPLUS FIRST-PAGE SUMMARY DEDUPLICATION

**4.1** Medplus prints all parameters on page one as a summary, then
repeats each in detail on subsequent pages. The detail page has:
- The method name
- The full reference range (not truncated)
- Any interpretation table

The summary page may have a truncated range or no range at all.

**4.2** The deduplication logic must prefer the detail page (E7).
When the same parameter name appears on multiple pages:
- If the values match: keep the one with the richer data (more fields
  populated, longer `ref_text`)
- If the values differ: flag the parameter for the review step
  (already built in MULTIPAGE) rather than silently picking one

**4.3** This must not break single-page reports — a report where
the summary and detail are the same page should not have parameters
dropped.

**PHASE 4 TESTS** (`tests/extraction-dedup.test.ts`):

Positive: a parameter on page 1 (summary, no range) and page 5
(detail, with range) produces one row with the detail's range.

Negative — critical: the summary page's truncated range does not
override the detail page's full range; **no parameter is silently
dropped** when it appears on multiple pages.

Edge: a parameter appearing on three pages; a parameter where the
summary has the range but the detail page does not (prefer
whichever has more data); a single-page report is unaffected.

Gate: 3-part standard. Commit: "fix: prefer detail page in
first-page-summary deduplication".

---

## PHASE 5 — VISION PATH PARITY

**5.1** Every fix in Phases 1–4 applies to the vision (image/photo)
path as well (E4). Gemini transcribes the text; the transcribed text
goes through the same pipeline.

**5.2** Run the same fixture set through the vision path — not via
a real Gemini call, but by mocking the Gemini output as the exact
transcribed text and running it through the vision pipeline.

**5.3** The vision path may produce slightly different whitespace —
`Millions/ cumm` with a space, `1.5 -4.0` with asymmetric spaces.
The normaliser must handle all variants.

**PHASE 5 TESTS:**

Positive: all fixtures produce identical output through both paths.

Negative: a unit that parses from PDF must parse from vision output;
the interpretation table suppression fires on vision-transcribed text.

Gate: 3-part standard + `verify:pii` 22/22 + canary. Commit: "fix:
vision path parity for all four failure modes".

---

## PHASE 6 — THE FULL FIXTURE SUITE

**6.1** Run every fixture in the fixture set and paste the full
output — `value`, `unit`, `ref_low`, `ref_high`, `ref_text`, `flag`
for each.

**Every fixture must show the expected output from the fixture set
defined above.** Any that does not means the fix is incomplete.

**6.2** Run the complete regression suite including all RANGES
fixtures. None may have regressed.

**6.3** State the total number of Indian lab report patterns now
handled, and which remain known-unsupported (E3 — not invented,
just not yet handled).

Gate: every fixture passing + full regression. Commit: "extraction:
full fixture suite passing".

---

## PHASE 7 — VERIFICATION AND DEPLOY

**7.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**7.2 Deploy both the Worker and the Edge Function:**
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt
```

Confirm the Edge Function version incremented:
```bash
npx supabase functions list --project-ref ayoqespnnkoqkxdahihv
```

**7.3 Regression matrix:**

| Fixture | Value | Unit | Range | Flag | Result |
|---|---|---|---|---|---|
| RBC 4.31 | 4.31 | Millions/cumm | 3.8-4.8 | Normal | |
| Platelet 4.73 | 4.73 | Lakhs/cumm | 1.5-4.0 | High | |
| Glucose 122 | 122 | mg/dL | 70-100 | High | |
| HbA1c 6.6 | 6.6 | % | 0-5.7 | — | |
| Uric Acid 4.4 | 4.4 | mg/dL | 3.5-8.5 | Normal | |
| Cholesterol 164 | 164 | mg/dL | <200 | Normal | |
| Trig 83 | 83 | mg/dL | <150 | Normal | |

**7.4 Founder checklist — one thing only:**

**Re-upload the same Medplus report.** Check RBC, Platelet Count,
Fasting Glucose and HbA1c. Do they now show their reference ranges?

**That is the only check that matters before anything else.**

**7.5** Update `PROJECT_CONTEXT.md`: the four failure modes and their
fixes, the Indian unit list, the interpretation table heuristic, the
Medplus deduplication rule, and new lessons.

**7.6** Write `EXTRACTION_REPORT.md` with the full fixture suite
output and the patterns now supported. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not touch the code before reproducing the failures (E1)
- Must not invent a range when text cannot be parsed (E3)
- Must not edit `flagging.ts` (E5)
- Must not break any RANGES fixture (E2)
- Must not apply PDF-path fixes without also applying them to the
  vision path (E4)
- Must not silently drop a parameter that appears on multiple pages
- Must not deploy without redeploying the Edge Function
- Must not report a fixture fixed without pasting its parsed output
- Must not edit any frozen file
