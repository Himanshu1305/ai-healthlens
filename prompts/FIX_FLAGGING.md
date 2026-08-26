# ReadMyReport — Critical Fix: Flagging, Deduplication, Dictionary Coverage

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–5
sequentially. Commit after every milestone. Do not ask for approval.

---

## THE BUGS — CONFIRMED WITH DATABASE EVIDENCE

A real uploaded report (`0700951d-5654-420f-a35c-b37a1404f74a`)
produced 32 parameters. Only 7 got a correct flag. Evidence from
`report_parameters`:

**BUG 1 — Flagging is incorrectly gated on canonicalization.**
Every row with `parameter_id: null` has `flag: "unparsed"` even when
`canonical_value`, `ref_low` and `ref_high` are all present:

| raw_name | value | ref_low | ref_high | flag | correct flag |
|---|---|---|---|---|---|
| Calcium - Serum | 8.5 | 8.8 | 10.6 | unparsed | **low** |
| Cholesterol - HDL | 31 | 40 | 60 | unparsed | **low** |
| Cholesterol - LDL | 102 | 0 | 100 | unparsed | **high** |
| Mean Platelet Volume | 12.3 | 7 | 11 | unparsed | **high** |
| Basophils | 1.1 | 0 | 1 | unparsed | **high** |
| Platelet Count | 1.61 | 1.5 | 4 | unparsed | **normal** |
| Triglycerides | 147 | 0 | 150 | unparsed | **normal** |
| MCV | 87.8 | 83 | 101 | unparsed | **normal** |

This is a correctness failure on a health product. A user sees
"Couldn't read this value" next to a number that is plainly on screen,
and separately sees "This result is within your lab's range" on a
value that is actually below the range. Both statements shown together
on the same card.

**The product principle this violates:** the lab's own printed
reference range is the authoritative comparison. Dictionary matching
is for enrichment (linking to the parameter page, direction chip,
related tests) — it must never be a precondition for computing a flag.

**BUG 2 — Duplicate parameters.**
Three parameters each appear twice — once with a unit, once with
`missing_unit`:
- Cholesterol - Total (162, twice)
- Hemoglobin (15.1, twice)
- Hemoglobin A1c (6.9, twice)

The extractor reads the same value from the page-1 summary table and
again from the detailed panel page later in the PDF. No deduplication.

**BUG 3 — Dictionary coverage is poor.**
24 of 32 raw names did not match the parameter dictionary, despite
all of them having parameter pages on the site. The synonym table
does not contain the raw names Indian labs actually print:
`RBC COUNT`, `Total Leucocyte Count`, `Cholesterol - HDL`,
`Cholesterol - LDL`, `Cholesterol VLDL`, `Calcium - Serum`,
`Mean Platelet Volume`, `Absolute Neutrophil Count`,
`Absolute Lymphocyte Count`, `Absolute Monocyte Count`,
`Absolute Eosinophil Count`, `Absolute Basophil Count`,
`Hematocrit`, `RDW-CV`, `MCV`, `MCH`, `MCHC`, `Neutrophils`,
`Lymphocytes`, `Monocytes`, `Eosinophils`, `Basophils`,
`Platelet Count`, `Triglycerides`.

**BUG 4 — Summary arithmetic does not account for all parameters.**
The page shows "5 of 32 results within range" and "2 results above
your lab's range" — 7 of 32. The other 25 are invisible in the
summary.

**BUG 5 — Wrong user-facing message.**
`flag: "unparsed"` renders as "Couldn't read this value" even when
the value was read perfectly and only the *flag* could not be
computed. These are two different failures and must not share a
message.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
`lib/pipeline/flagging.ts` (FROZEN — read to understand, see below),
`lib/pipeline/canonicalize.ts`,
`supabase/functions/_shared/flagging.ts` (the Edge Function copy),
`supabase/functions/_shared/` canonicalize equivalent,
`supabase/functions/process-report/index.ts`,
`lib/results/build.ts`, `app/(app)/results/[id]/page.tsx`,
`locales/en.json` (results section), `lib/types.ts`,
the parameter dictionary seed (`scripts/seed-dictionary.ts`).

**Commit after every milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause (not the symptom), fix the
cause, rerun that gate. Repeat until green. After 5 genuine attempts
on one failure, log it precisely in `PROJECT_CONTEXT.md` Open items
(file, test name, exact error, what was tried) and continue to the
next phase. **Never delete a failing test. Never weaken an assertion.
Never skip a test. Never change an expected value to match wrong
output. Never comment out a check to make a build pass.**

**NO NEW REGRESSIONS.** The flag value is consumed by at least eight
downstream systems. Every one must be verified after the change. See
the Downstream Impact Inventory below and Phase 5.

**FROZEN FILES — special handling this session:**
`lib/pipeline/flagging.ts` is frozen. **Read it first.** If the
`unparsed` default is inside `flagging.ts` itself, this is the ONE
case where the frozen file must change — because the current
behaviour is a correctness bug on a health product. If you must
edit it:
- Change ONLY the condition that gates flag computation
- Do not alter any threshold, comparison operator, or critical-value
  logic
- Update the byte-identical copy in
  `supabase/functions/_shared/flagging.ts` in the same commit
- The frozen-parity test must still pass
- Document the change and the reason in PROJECT_CONTEXT

If the `unparsed` default is set by the CALLER (canonicalize or the
pipeline) rather than inside `flagging.ts`, fix the caller and leave
the frozen file untouched. **Determine which before editing anything.**

`lib/pipeline/pii-strip.ts` and `scrub.ts` remain fully frozen.
`verify:pii` must stay 22/22 + canary throughout.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY (every one must be verified)

The `flag` field is read by these systems. Changing which parameters
get a real flag changes all of their behaviour. Each must be checked
and tested — a fix that corrects the results page but breaks the
comparison view is not a fix.

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | Results page cards | 25 more parameters now flagged | Layout/colour |
| 2 | Results summary counts | Category totals change | Arithmetic |
| 3 | **Gemini analysis prompt** | Receives flags for 25 more params | Prompt size, cost, output shape |
| 4 | **Analysis output validator** | `urgentCare` gate compares flags | May now fire correctly where it didn't |
| 5 | **Report-derived questions** | Combination rules trigger on flag patterns | More questions generated |
| 6 | **Dashboard headline value** | Picks most out-of-range parameter | Was picking from 7, now from 32 |
| 7 | **Dashboard flag count** | "N flagged" per report card | Number changes |
| 8 | **Comparison view** | Cell colouring by flag | More coloured cells |
| 9 | **Analysis-ready email** | May reference flag counts | Copy accuracy |
| 10 | **Results assistant** | Explains flags per parameter | More explainable params |
| 11 | **Existing stored reports** | Already have wrong flags in the DB | Users see the old bug |

**Before Phase 1, run this and paste the output** so nothing is missed:
```bash
grep -rln "\.flag\b\|flag ===\|flag:\s*['\"]" \
  app/ lib/ supabase/functions/ components/ \
  --include="*.ts" --include="*.tsx" 2>/dev/null | sort
```
For every file listed, state in one line what happens to it:
verified-unchanged / needs-update / needs-new-test.

---

## 🔄 ROLLBACK

```bash
git tag pre-flagfix && git push origin pre-flagfix
```
Revert if needed:
```bash
git reset --hard pre-flagfix
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

---

## 🧪 TESTING STANDARD (every phase)

**Part 1 — vitest:** positive, negative, edge named cases.
**Part 2 — Playwright at 390×844 AND 1280×800:** 200, one h1, content
visibly rendered, zero console errors/pageerrors, no horizontal scroll
at 390px, interactions work on click.
**Part 3 — Verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans.

---

## PHASE 0 — PRE-FLIGHT

**0.1** Perform every read listed in Global Rules.

**0.2** Baseline — all must be green before starting:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

**0.3 Locate the bug precisely.** Read `lib/pipeline/flagging.ts` and
answer in writing before changing anything:
- Does `computeFlag` (or equivalent) require a `parameter_id`?
- Where exactly is `unparsed` returned?
- Is the gate inside `flagging.ts` or in the calling code?
Paste the relevant code block as evidence and state which file must
change.

**0.4** Tag the commit.

Commit: "fix: pre-flight baseline for flagging bug". Begin Phase 1.

---

## PHASE 1 — FLAGGING MUST NOT DEPEND ON DICTIONARY MATCH

**The rule:** if a parameter has a numeric `canonical_value` AND a
usable reference range (`ref_low` and/or `ref_high` non-null), the
flag MUST be computed. `parameter_id` is irrelevant to flagging.

`unparsed` is reserved for exactly two cases:
1. The value could not be parsed as a number
2. No usable reference range exists (both bounds null)

**1.1** Apply the fix in whichever file Phase 0.3 identified.

The flag logic itself does not change:
- value below `ref_low` → `low`
- value above `ref_high` → `high`
- value within bounds → `normal`
- critical thresholds (where known) still take precedence
- one-sided ranges work: `ref_low: 0, ref_high: 100` with value 102
  → `high`; `ref_low: null, ref_high: 150` with value 147 → `normal`

**1.2** Apply the identical fix to the Edge Function copy at
`supabase/functions/_shared/flagging.ts`. The frozen-parity test must
pass — the two files must remain byte-identical.

**1.3** Where `parameter_id` is null, the flag is computed but
enrichment is unavailable. That means: no direction chip, no
"Learn about X" link, no related-parameters. The result card still
shows the value, the range, and the correct flag. Handle this
gracefully — never render an empty chip or a broken link.

**PHASE 1 TESTS** (`tests/fix-flagging.test.ts`):

Positive — using the real values from the failing report:
- value 8.5, range 8.8–10.6, `parameter_id: null` → `low`
- value 31, range 40–60, `parameter_id: null` → `low`
- value 102, range 0–100, `parameter_id: null` → `high`
- value 12.3, range 7–11, `parameter_id: null` → `high`
- value 1.1, range 0–1, `parameter_id: null` → `high`
- value 1.61, range 1.5–4, `parameter_id: null` → `normal`
- value 147, range 0–150, `parameter_id: null` → `normal`
- value 87.8, range 83–101, `parameter_id: null` → `normal`
- the same values WITH a `parameter_id` produce identical flags
  (assert the flag does not differ based on dictionary match)

Negative:
- `ref_low: null` AND `ref_high: null` → `unparsed` (the only
  legitimate case) — use Creatinine 1.01 from the real report
- a non-numeric value → `unparsed`
- a critical-threshold value still returns `critical_low`/
  `critical_high` and is NOT downgraded by this change

Edge:
- value exactly equal to `ref_low` → `normal` (inclusive boundary)
- value exactly equal to `ref_high` → `normal` (inclusive boundary)
- one-sided range with only `ref_high` → works
- one-sided range with only `ref_low` → works
- `ref_low: 0, ref_high: 0` (the Creatinine parsing artefact) is
  treated as no usable range → `unparsed`, not "normal"
- negative value with a valid range does not crash

**PHASE 1 PLAYWRIGHT** — no UI change yet; run the full existing
e2e suite as a regression check at both viewports. site-coverage
0 orphans, zero console errors.

Gate: 3-part standard + frozen-parity test green + `verify:pii`
22/22. Commit: "fix: compute flags from the lab's printed range
regardless of dictionary match"

---

## PHASE 2 — DEDUPLICATION

Three parameters appeared twice — once with a unit, once with
`missing_unit`. The extractor reads the same result from the page-1
summary table and again from the detail page.

**2.1** Add deduplication after extraction and canonicalization,
before storage.

Two rows are duplicates when they have the same normalised parameter
identity AND the same `canonical_value`. Identity is:
- `parameter_id` when both rows have one
- otherwise the normalised `raw_name` (lowercase, punctuation
  stripped, whitespace collapsed)

**Which row wins:** prefer the more complete row —
1. has a unit over missing unit
2. has a reference range over missing range
3. higher `extraction_confidence`
4. earlier `source_location` (the summary table is usually cleaner)

Merge rather than discard where possible: if row A has the unit and
row B has the range, keep both fields.

**2.2** Deduplicate in the Edge Function pipeline, not in the display
layer. The database must contain one row per parameter per report.

**PHASE 2 TESTS** (`tests/fix-dedup.test.ts`):

Positive:
- two rows for "Cholesterol - Total" with value 162, one with unit
  `mg/dL` and one with `missing_unit`, dedupe to ONE row that keeps
  `mg/dL`
- same for Hemoglobin 15.1 and Hemoglobin A1c 6.9
- a row with a range and a row without merge to keep the range
- dedup preserves the higher `extraction_confidence`

Negative:
- two rows with the same parameter but DIFFERENT values are NOT
  deduplicated (a genuine repeat test on the same report must be
  kept — e.g. fasting and post-prandial glucose)
- two different parameters with similar names ("Cholesterol - HDL"
  and "Cholesterol - LDL") are never merged
- dedup does not reduce a report to zero rows

Edge:
- three copies of the same parameter dedupe to one
- rows differing only in whitespace/case in `raw_name` are treated as
  the same identity
- a report with no duplicates is unchanged (assert count in == count out)
- deduplication is deterministic — running it twice gives the same
  result (idempotent)

Gate: 3-part standard + full regression. Commit:
"fix: deduplicate parameters extracted from multiple pages"

---

## PHASE 3 — DICTIONARY SYNONYM COVERAGE

24 of 32 raw names failed to match, though all have parameter pages.
Add the synonyms Indian labs actually print.

**3.1** Read `scripts/seed-dictionary.ts` and the
`parameter_synonyms` table structure. Add these raw names as
synonyms of their canonical parameters. **Verify each mapping is
clinically correct before adding it — do not guess.**

| Raw name printed by lab | Canonical parameter |
|---|---|
| RBC COUNT | RBC |
| Total Leucocyte Count, TLC | WBC |
| Cholesterol - HDL | HDL Cholesterol |
| Cholesterol - LDL | LDL Cholesterol |
| Cholesterol VLDL, Cholesterol - VLDL | VLDL Cholesterol |
| Cholesterol - Total | Total Cholesterol |
| Calcium - Serum, Serum Calcium | Calcium |
| Creatinine - Serum, Serum Creatinine | Creatinine |
| Mean Platelet Volume | MPV |
| Hematocrit, Haematocrit, PCV | Hematocrit (PCV) |
| RDW-CV, RDW CV | RDW |
| Absolute Neutrophil Count, ANC | Absolute Neutrophil Count |
| Absolute Lymphocyte Count, ALC | Absolute Lymphocyte Count |
| Absolute Monocyte Count, AMC | (create if missing) |
| Absolute Eosinophil Count, AEC | (create if missing) |
| Absolute Basophil Count, ABC | (create if missing) |
| Hemoglobin A1c, HbA1C, Glycated Hemoglobin | HbA1c |
| Vitamin B12, Vit B12, Cobalamin | Vitamin B12 |

MCV, MCH, MCHC, Neutrophils, Lymphocytes, Monocytes, Eosinophils,
Basophils, Platelet Count and Triglycerides also failed to match
despite having pages — investigate why. The canonical name may
differ from the printed name in a small way (case, spacing,
punctuation). Fix the normalisation or add the synonym, whichever
is the real cause.

**3.2** If "Absolute Monocyte Count", "Absolute Eosinophil Count" or
"Absolute Basophil Count" have no parameter page, that is acceptable
— they will still be flagged correctly after Phase 1, just without
enrichment. Do NOT create thin parameter pages just to make the
match succeed. Note them in PROJECT_CONTEXT as future content.

**3.3** After seeding, re-run canonicalization against the failing
report's raw names and report the new match rate.

**PHASE 3 TESTS** (`tests/fix-dictionary.test.ts`):

Positive: each raw name in the table above resolves to the correct
canonical parameter; matching is case-insensitive; matching tolerates
extra whitespace and hyphen/space variation ("Cholesterol - HDL",
"Cholesterol-HDL", "cholesterol hdl" all match).

Negative: "Cholesterol - HDL" does NOT match LDL Cholesterol; an
unknown name like "XYZ Marker" still returns no match (the fallback
must keep working); a synonym is never mapped to two different
canonical parameters (assert uniqueness).

Edge: a raw name that is a strict substring of another
("Cholesterol" vs "Cholesterol - HDL") resolves to the more specific
match; a name with a trailing colon or asterisk still matches; the
match rate for the failing report's 32 raw names is now ≥ 28 of 32
(assert the number).

Gate: 3-part standard + full regression. Commit:
"fix: add Indian lab synonym coverage to the parameter dictionary"

---

## PHASE 4 — RESULTS PAGE MESSAGING AND SUMMARY ARITHMETIC

**4.1 Fix the contradictory messaging.** A card must never show
"Couldn't read this value" together with "This result is within your
lab's range". Read `lib/results/build.ts` and the results page to
find where both are emitted and make them mutually exclusive.

**4.2 Distinguish the two failure modes** in `locales/en.json`:
- Value could not be parsed → "We couldn't read this value"
- Value read but no reference range printed → "Your lab did not print
  a reference range for this test, so we can't compare it. Your
  doctor can interpret this with you."
These are different situations and need different copy. Only
Creatinine in the sample report is the second case.

**4.3 Fix the summary arithmetic.** Every parameter must be
accounted for. The summary must satisfy:
`normal + low + high + critical + uncomparable == total`
Show the counts that are non-zero; do not invent categories. If some
values are uncomparable, say so plainly ("3 results could not be
compared to a range").

**4.4** Where `parameter_id` is null the card renders the value,
range and flag but no direction chip and no "Learn about" link.
Assert no empty chip and no broken link is rendered.

**PHASE 4 TESTS** (`tests/fix-results-messaging.test.ts`):

Positive: a report with 32 parameters produces a summary where the
category counts sum exactly to 32; a parameter with a value but no
printed range shows the "no reference range printed" message; a
correctly flagged low value shows the low status and not the
unreadable message.

Negative: no card renders both "couldn't read" and "within range"
(assert the two strings never co-occur in one card); the summary
never omits a parameter; a card with `parameter_id: null` renders no
direction chip and no "Learn about" link.

Edge: a report where every parameter is uncomparable renders a
sensible summary rather than "0 of N within range"; a report with
exactly one parameter renders correct singular copy; a report where
all parameters are normal shows the all-clear state.

**PHASE 4 PLAYWRIGHT** (`e2e/fix-results.spec.ts`) at 390×844 AND
1280×800, against the reprocessed real report:
- The results page returns 200 with one h1
- Calcium shows "low" (not "couldn't read")
- HDL shows "low"
- LDL shows "high"
- MPV shows "high"
- No card contains both "couldn't read" and "within range"
- HbA1c appears exactly ONCE (assert the count of occurrences)
- Hemoglobin appears exactly ONCE
- Total Cholesterol appears exactly ONCE
- The summary counts sum to the total parameter count
- Zero console errors, no horizontal scroll at 390px

Gate: 3-part standard + full regression. Commit:
"fix: results messaging, summary arithmetic, and null-parameter
card rendering"

---

## PHASE 4B — DOWNSTREAM CONSUMERS SWEEP

Every consumer from the Downstream Impact Inventory must be checked.
State the outcome of each in the final report. Do not skip one because
it "probably still works".

**4B.1 Gemini analysis prompt and validator.**
The analysis payload now contains flags for ~25 more parameters.
- Confirm the prompt still fits within token limits with 32 flagged
  parameters (previously only 7 carried a real flag)
- Confirm `tokens_in` does not grow unreasonably — record before/after
- **T8 must hold:** the AI still never decides a flag. Verify the
  prompt sends the code-computed flag as input and the validator
  still rejects any output that contradicts it
- `urgentCare` must be true if and only if a `critical_low`/
  `critical_high` flag exists. With more parameters now flagged, this
  gate may fire in cases it previously missed — confirm it is correct,
  not merely different

**4B.2 Golden set.**
Update the golden-set fixtures so the expected flags match the new
(correct) behaviour. **This is not weakening a test** — the previous
expectations encoded the bug. Document each changed expectation with
the reason. Any golden case whose expected output does not change
must still pass untouched.

**4B.3 Report-derived question engine.**
The combination rules (low B12 + high MCV, low ferritin + low Hb,
high triglycerides + low HDL, raised ALT + raised GGT, etc.) fire on
flag patterns. With 25 more parameters flagged, more rules will now
trigger.
- Confirm the rules fire correctly on the real report's new flags
  (HDL is now `low` and triglycerides `normal` → the
  "high triglycerides + low HDL" rule must NOT fire)
- Confirm the practical maximum (~12 questions, most important first)
  still holds and the user is not flooded
- Confirm no question references a value that is not in the report

**4B.4 Dashboard.**
- The headline value picks the most out-of-range parameter. It now
  selects from a much larger candidate set. Verify the selection
  logic (critical first, then furthest outside range as a proportion
  of the range) still picks a sensible parameter for the real report
- The per-report flag count changes from "2 flagged" to the correct
  larger number. Verify the count matches the stored flags
- Red is still used ONLY for critical values

**4B.5 Comparison view.**
More cells will now carry a flag colour. Verify:
- Cell colouring is correct for the newly flagged parameters
- Red only for critical
- The layout does not break with many coloured cells at 390px

**4B.6 Emails.**
If the analysis-ready email references a flag count or names flagged
values, the copy must reflect the corrected numbers. Verify the email
still sends only with email consent and that a send failure does not
change the report status.

**4B.7 Assistant.**
The bounded assistant explains flags. With more parameters flagged,
more are explainable. Verify the three intents still work and the
refusal path is unchanged.

**4B.8 usage_events / audit_log.**
Confirm the corrected pipeline still writes the usage event and audit
entry exactly once per report (no duplicate rows from the dedup
change).

**PHASE 4B TESTS** (`tests/fix-downstream.test.ts`):

Positive: the analysis payload includes all 32 parameters with their
computed flags; the golden set passes with updated expectations; the
dashboard headline picks the correct parameter for the real report;
the comparison view renders the new flags with correct colours;
`usage_events` has exactly one row per report.

Negative: the AI output contradicting a code-computed flag is still
rejected (T8 regression test); `urgentCare: false` while a critical
flag exists still fails validation; no combination rule fires when
only one of its two parameters is flagged; no duplicate `usage_events`
row is created after the dedup change; red is not used for any
non-critical flag anywhere (assert across results, dashboard and
comparison).

Edge: a report where 30 of 32 parameters are flagged does not produce
30 questions (assert the practical cap); the dashboard headline
handles a report where every parameter is flagged; the comparison
view with many flagged cells does not overflow at 390px; a report
with exactly one flagged parameter still renders the headline value.

**PHASE 4B PLAYWRIGHT** at 390×844 AND 1280×800, against the
reprocessed real report:
- Dashboard shows the corrected flag count for the report
- Dashboard headline value names a genuinely out-of-range parameter
- Comparison view (if ≥2 reports exist) renders flag colours correctly
- Results page assistant panel still opens and works
- Zero console errors on dashboard, results and comparison
- No horizontal scroll at 390px on any of the three

Gate: 3-part standard + full regression + every inventory row
accounted for in writing. Commit:
"fix: verify and update all downstream flag consumers"

---

## PHASE 4C — EXISTING STORED REPORTS

Reports already in the database were processed with the buggy
flagging and still contain `unparsed` on parameters that should be
flagged. After this fix ships, a user opening an old report still
sees the bug.

**4C.1** Count the affected rows:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('report_parameters')
  .select('id', { count: 'exact', head: true })
  .eq('flag', 'unparsed')
  .not('ref_low', 'is', null)
  .then(({ count, error }) => console.log(error ||
    'rows wrongly unparsed: ' + count));
"
```

**4C.2** Write `scripts/backfill-flags.ts` — a one-off, idempotent
repair script that:
- Selects `report_parameters` rows where `flag = 'unparsed'` AND a
  usable range exists (`ref_low` or `ref_high` non-null, and not the
  `0/0` artefact)
- Recomputes the flag using the SAME frozen flagging logic — import
  it, do not reimplement it
- Updates only the `flag` column. **Never touches `canonical_value`,
  `raw_value`, `ref_low`, `ref_high` or any other field**
- Logs a before/after summary
- Supports `--dry-run` and defaults to dry-run so it cannot be run
  destructively by accident
- Is safe to run twice (idempotent — a second run changes 0 rows)

**4C.3** Run it in dry-run first and paste the summary. Then run it
for real and paste the before/after counts.

**4C.4** Verify the previously-broken report now displays correctly
in the browser without being reprocessed.

**PHASE 4C TESTS** (`tests/fix-backfill.test.ts`):

Positive: the backfill recomputes a wrongly-`unparsed` row to the
correct flag; dry-run reports the count without writing; a second
run changes 0 rows (idempotent).

Negative: the backfill does NOT modify rows that are legitimately
`unparsed` (no usable range — e.g. Creatinine with null bounds); it
does not modify `canonical_value` or any field other than `flag`
(assert every other column is byte-identical before and after); it
does not touch rows that already have a correct flag.

Edge: a row with `ref_low: 0, ref_high: 0` is left as `unparsed`
(the parsing artefact, not a real range); a row with a non-numeric
`canonical_value` is left untouched; running on an empty result set
exits cleanly.

Gate: 3-part standard + backfill run and verified. Commit:
"fix: backfill corrected flags for existing stored reports"

---

## PHASE 5 — REPROCESS, VERIFY, DEPLOY

**5.1** Deploy both halves:
```bash
npx supabase functions deploy process-report --project-ref cpgopirrlqivkbtyupkl
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**5.2 Reprocess the failing report** to prove the fix end to end.
The original PDF may have been deleted on success, so upload the
same source report again through the deployed site and use the new
report id. If the original PDF is still in storage, reset and
reprocess `0700951d-5654-420f-a35c-b37a1404f74a` instead.

Then verify the stored flags:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('report_parameters')
  .select('raw_name, canonical_value, ref_low, ref_high, flag, parameter_id')
  .eq('report_id', '<NEW_REPORT_ID>')
  .order('raw_name')
  .then(({ data, error }) => console.log(error ||
    JSON.stringify(data, null, 2)));
"
```

**Required outcomes — paste the output as evidence:**
- Calcium 8.5 → `low`
- Cholesterol - HDL 31 → `low`
- Cholesterol - LDL 102 → `high`
- Mean Platelet Volume 12.3 → `high`
- Basophils 1.1 → `high`
- Platelet Count 1.61 → `normal`
- Triglycerides 147 → `normal`
- MCV 87.8 → `normal`
- Creatinine 1.01 → `unparsed` (legitimately, no printed range)
- HbA1c appears exactly once
- Hemoglobin appears exactly once
- Cholesterol - Total appears exactly once
- `unparsed` count is 1, not 25

If any of these is wrong, diagnose and fix before continuing.

**5.3** Full sweep, all green simultaneously:
```bash
npm run lint
npm run typecheck
npm test                  # full vitest — no test may be skipped
npm run verify:pii        # 22/22 + canary — must not regress
npm run verify:content    # 0/0
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # all specs incl. site-coverage 0 orphans
npm run build
```

**5.3b Regression matrix — confirm each in writing:**

| Area | Check | Result |
|---|---|---|
| Results page | Correct flags, no duplicates, coherent summary | |
| Dashboard | Flag count and headline value correct | |
| Comparison | Flag colours correct, red only for critical | |
| Analysis (Gemini) | T8 holds, urgentCare correct, tokens sane | |
| Golden set | Passes with documented expectation changes | |
| Questions | Combination rules fire correctly, capped | |
| Assistant | Three intents work, refusal unchanged | |
| Emails | Consent-gated, failure non-fatal | |
| Existing reports | Backfilled and displaying correctly | |
| pii-strip | 22/22 + canary unchanged | |
| Frozen parity | flagging.ts copies byte-identical | |

Any row that is not green blocks the deploy.

**5.4** Open the results page for the reprocessed report in a browser
and confirm visually: correct flags, no duplicates, coherent summary,
no contradictory messages.

**5.5** Update `PROJECT_CONTEXT.md`:
- New lesson: flagging must never depend on dictionary matching —
  the lab's printed range is the authoritative comparison and the
  dictionary is enrichment only
- New lesson: extraction can read the same parameter from a summary
  table and a detail page; deduplicate before storage
- The Indian lab synonym coverage added
- If `flagging.ts` was edited, document exactly what changed and why
  the frozen rule was overridden
- Open item: three "Absolute count" parameters have no page yet

**5.6** Write `FLAGFIX_REPORT.md` with the before/after flag table
for all 32 parameters, and push to develop.
