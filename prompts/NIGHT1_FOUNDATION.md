# NIGHT 1 — FOUNDATION + ARCHITECTURE

**Project:** ReadMyReport (ai-healthlens)
**Session:** Night 1 of 3
**Created:** 12 September 2026
**Scope:** 13 tasks — extraction hardening, noindex mechanism, 14 new parameter pages, 4 combination rules, 13-system taxonomy, longitudinal layer, named bands

---

## HOW TO RUN

```bash
# Windows (Git Bash)
cd ~/ai-healthlens
claude --dangerously-skip-permissions

# Mac
cd ~/Development/ai-healthlens
caffeinate -is claude --dangerously-skip-permissions
```

Then:

```
Read prompts/NIGHT1_FOUNDATION.md and execute it completely.
```

---

## SESSION HEADER

DO NOT ask for approval. Auto-accept.

Read PROJECT_CONTEXT.md carefully before starting. Execute all 13 tasks sequentially. Each task gets its own commit. Update PROJECT_CONTEXT.md at the end. Open a PR to main when green — do not merge.

---

## STEP 0 — BASELINE CAPTURE

Do this before touching any code. Run and record the exact numbers. Everything later is measured against this.

- `npm test` → record pass/fail/skip counts
- `verify:pii` → record result
- `verify:content` → record result
- `verify:seo` → record page count and %
- `npx playwright test` → record pass/fail

Write these into `BASELINE_NIGHT1.md` and commit it. If any of these is already failing before you start, log which and continue.

---

## STANDING RULES

Apply to every single task.

- `scrub.ts`, `flagging.ts`, `pii-strip.ts` are FROZEN — never modify
- **T2 line:** never state a diagnosis, never predict an outcome. Every new user-facing string must pass `diagnosticInferenceViolations()` and `predictionViolations()` from `lib/content/synthesis-safety.ts`
- Never `git add -A`
- Run `git checkout public/llms.txt public/search-index.json` after any `cf:build`
- Never `npx wrangler` — always `./node_modules/.bin/wrangler`
- DDL goes to a NOTES file for manual Supabase Studio execution — never run migrations yourself
- **Evidence-first:** before changing behaviour, grep and paste the current behaviour into the commit message. Before/after snippets required.

---

## MANDATORY TEST PROTOCOL

Every task, no exceptions. A task is NOT complete until all seven steps below pass. If you find yourself moving to the next task without these, stop and go back.

### 1. Unit tests — Positive / Negative / Edge, explicitly labelled

- **Positive:** the intended input produces the intended output
- **Negative:** wrong/absent/malformed input is handled without crashing and without silently producing a wrong answer
- **Edge:** boundary values, nulls, empty strings, zero, very large numbers, unicode/Indic script, and the specific real-world examples named in the task

Name tests so the category is visible:

```
describe('Task N — <name>')
  it('POSITIVE: ...')
  it('NEGATIVE: ...')
  it('EDGE: ...')
```

### 2. Manual-testing simulation — Playwright journeys that mimic a real person

Do not test components in isolation only. Write journeys that behave like a human using the product end to end:

- Land on the page cold, no prior state
- Scroll the full page top to bottom
- Click every interactive element the task touched (expand, collapse, tab, chevron, toggle, selector)
- Read values off the rendered page and assert them against expected
- Navigate away and back; confirm state behaves correctly
- Use browser back button
- Reload mid-flow

Requirements for every journey:

- `pageerror` listener attached from step 1, failing the test on any console error
- `toBeVisible()` — never DOM presence alone
- Both viewports: 390×844 and 1280×800
- Both user types: free and Pro
- At least one journey per task must start from an actual report upload and end at the doctor PDF, not from a direct URL

### 3. Visual verification

Take Playwright screenshots of every surface the task changed, at both viewports. Actually look at them. Check for: overlapping text, clipped content, empty containers, broken layout, missing values, dash-only ranges, untranslated strings. Save to a `screenshots/` folder and reference them in the commit message.

**A test that passes while the page renders broken is a failed task.**

### 4. Cross-surface check

After ANY change to results data or content, verify all four surfaces agree with each other:

- Results page
- Doctor PDF (verify headlessly via `scripts/verify-print.mjs`)
- Ask Meera (query her about the changed parameter, confirm her answer matches what the page shows)
- Parameter page

Inconsistency between surfaces is a bug even if every individual surface passes its own test.

### 5. Multilingual regression

Any content or layout change must be checked across all 9 languages: Hindi, Telugu, Kannada, Malayalam, Tamil, Spanish, Portuguese, Bengali, Arabic.

Specifically check: Indic script renders (not boxes/mojibake), Arabic RTL layout is not broken, long translations do not overflow containers, and no English string leaks into a translated page.

### 6. T2 safety gate

Run every new user-facing string through `diagnosticInferenceViolations()` and `predictionViolations()`. Report the count checked and the count passed. If any string fails, rewrite it — do not weaken the checker.

### 7. Fix-retest loop

If anything in steps 1–6 fails:

1. Diagnose with evidence — paste the failing output, do not guess
2. Fix
3. Re-run the ENTIRE test set for that task, not just the failing test
4. Repeat until green
5. After five genuine attempts on the same failure, log it in PROJECT_CONTEXT.md with the full error and what you tried, then move on to the next task

Never mark a task done with a known-failing test. Never delete, skip, or weaken a test to make it pass.

### Definition of done

All 7 steps above pass, the commit message contains before/after evidence, and the full suite is no worse than `BASELINE_NIGHT1.md`.

---

## TASK 1 — Parameter alias canonicalization

Build a canonicalization layer that runs BEFORE a parameter is treated as unknown. Real collisions from a TATA 1mg report: "Blood Urea Nitrogen" vs "Urea"; "SGOT (Aspartate Aminotransferase)" vs "AST"; "SGPT (Alanine Transaminase)" vs "ALT"; "Glomerular Filtration Rate (estimated)" vs "eGFR"; "Thyroid Stimulating Hormone - Ultrasensitive" vs "TSH".

- Create `lib/parameters/aliases.ts` with an explicit alias→canonical map
- Cover Indian lab prefixes: `S.`, `Serum `, `Plasma `, trailing method names in parentheses, `- Total`/`- Direct` suffixes, extra whitespace, case
- **CRITICAL:** BUN and Urea are related but NOT identical — different units and different values in the same report (BUN 9 mg/dL, Urea 19.26 mg/dL). Map them as distinct canonical parameters that cross-reference each other, NOT as aliases of one another. Same for Bilirubin Total vs Direct vs Indirect.
- Apply in the extraction pipeline before the "no content page match" branch
- If no alias match: log it (Task 4), do not guess

### Tests

- **POSITIVE:** each alias in the map resolves to its canonical parameter
- **NEGATIVE:** BUN does not resolve to Urea; Urea does not resolve to BUN; Bilirubin-Direct does not resolve to Bilirubin-Total; an unknown string passes through unchanged and is logged rather than force-matched
- **EDGE:** empty string, whitespace-only, mixed case, double spaces, trailing period, parenthetical method appended, Devanagari/Telugu parameter name, a name that is a substring of another canonical name
- **MANUAL:** upload a real multi-parameter report, confirm BUN and Urea both appear as separate rows with their own values

---

## TASK 2 — Handle parameters with no printed reference range

Five parameters in a standard 1mg panel arrive with no Bio. Ref. Interval: eAG, SGOT/SGPT ratio, eGFR, Beta Cell Function (%B), Insulin Sensitivity (%S).

**FIRST:** grep and report what the UI renders today when `ref_low` AND `ref_high` are both null. Paste the current behaviour before changing anything. This is DISTINCT from the already-fixed null-`ref_low`-only case (GGT, LDL) which renders `<X`.

- Render value with no range, no flag
- Never flag as out-of-range; never render an empty dash range
- Flagging engine must skip cleanly, not treat null as zero
- Must still appear in doctor PDF and in Ask Meera's context
- Must not be counted in the out-of-range total (Task 11 depends on this)

### Tests

- **POSITIVE:** value renders, no range shown, no flag
- **NEGATIVE:** not counted in out-of-range totals; does not appear in Part A; null is never coerced to 0 and compared
- **EDGE:** all five real examples; `ref_low` present but `ref_high` null; `ref_high` present but `ref_low` null; both present but equal; range present as an empty string rather than null
- **MANUAL:** upload a report containing all five, screenshot the results page at both viewports, confirm no dash-only ranges and no false flags

---

## TASK 3 — Preserve the Method column

Indian reports carry an assay Method per parameter: HPLC (NGSP certified), CMIA, Turbidimetry, Enzymatic, Arsenazo III, Kinetic Alkaline Picrate, Biuret, Bromocresol Green, NADH w/o P-5'-P, Diazonium Salt, Diazo, CMPG3 Substrate, Urease, Uricase, GOD-POD, Glycerol Phosphate Oxidase, Accelerator Selective Detergent, Calculated.

- Capture during extraction when present; store on the parameter record
- Display as secondary metadata on the results page parameter card
- Include in the doctor PDF parameter table
- **NEVER invent or infer a Method.** Absent means absent — render nothing.

### Tests

- **POSITIVE:** Method captured and displayed when present in source
- **NEGATIVE:** nothing rendered when absent; no placeholder, no "N/A", no guessed value; a Method is never carried over from a different parameter
- **EDGE:** very long method string (does it overflow the card?), method with special characters (`w/o`, hyphens, apostrophes), method present for some parameters in a report but not others
- **MANUAL:** screenshot the parameter card with and without Method at both viewports; confirm the PDF table column does not break layout

---

## TASK 4 — Missing-parameter frequency logging

- Log every extracted parameter with no matching content page, AFTER canonicalization from Task 1
- Record ONLY: parameter name, count, timestamp
- Record NO PII, NO patient values, NO report IDs, NO user IDs, NO lab name
- Write DDL to a NOTES file for manual Supabase Studio execution

### Tests

- **POSITIVE:** logging fires on an unmatched parameter; count increments on repeat occurrence
- **NEGATIVE:** no value, no identifier, no PII is ever written — assert on the actual payload shape, not just intent; a MATCHED parameter is not logged
- **EDGE:** parameter name containing a number that could look like a value; Indic script parameter name; extremely long parameter name; simultaneous writes
- Run `verify:pii` and report the result explicitly for this task

---

## TASK 5 — noindex per-page mechanism

- Add `reviewPending` boolean to the parameter content model
- In `app/parameters/[slug]/page.tsx` `generateMetadata`, return `robots: { index: false, follow: true }` when `reviewPending`, else `{ index: true, follow: true }`
- Same for all 9 language variants
- `app/sitemap.ts` excludes `reviewPending` pages
- `scripts/verify-seo.ts` understands the exception — `reviewPending` pages must not fail the gate but must not count as indexed
- `scripts/build-llms.ts` KEEPS `reviewPending` pages in the taxonomy (deliberate)
- **Ship with ZERO pages flagged**, proving the switch works without changing current indexing

### Tests

- **POSITIVE:** flag off → indexed, in sitemap, in llms.txt
- **NEGATIVE:** flag on → meta robots noindex present in rendered HTML, absent from sitemap.xml, still present in llms.txt; flag does not leak across language variants
- **EDGE:** flag toggled on a page that is also linked from a pattern page (the link must still work and still be followed); flag on all pages at once; flag on zero pages
- **MANUAL:** build, then curl/inspect the actual rendered HTML head of a flagged and unflagged page. Do not trust the config — read the output.
- `verify:seo` must pass in BOTH states. Report both.

---

## TASK 6 — Derived and calculated parameter pages (12 pages)

Full English parameter pages, same template and quality bar as the existing 151:

1. Cholesterol : HDL Ratio
2. LDL : HDL Ratio
3. Cholesterol - VLDL
4. A/G Ratio (Albumin/Globulin)
5. Globulin
6. SGOT/SGPT Ratio (De Ritis ratio)
7. Bilirubin - Indirect
8. BUN/Creatinine Ratio
9. eGFR
10. eAG (Estimated Average Glucose)
11. Beta Cell Function (%B)
12. Insulin Sensitivity (%S)

Each needs the full existing structure: answer-first block, MedicalWebPage schema with `reviewedBy` and `lastReviewed`, food hub links where relevant, lifestyle notes, medication notes, time context, family context, `cannotTellYou`, borderline context, related parameters network.

### Framing requirements

- These are CALCULATED, not directly measured — state plainly on each page that if an input value moves, the ratio moves with it
- **eGFR:** KDIGO G1–G5 named bands, cite KDIGO 2024 Clinical Practice Guideline
- **Cholesterol ratios:** cite Lipid Association of India 2024 Consensus Statement IV where relevant
- **eAG:** derived from HbA1c, moves with it by definition, not independent information — say so
- Place the citation adjacent to the specific claim, not only on `/about/methodology`

### Tests

- **POSITIVE:** all 12 pages render; schema validates; answer-first block present; internal links resolve
- **NEGATIVE:** no page states a diagnosis; no page predicts an outcome; no duplicate titles or meta descriptions against the existing 151; no broken internal link
- **EDGE:** a report containing all 12; a report containing none; a report with a ratio present but its input parameters absent
- **T2 GATE:** report the exact count of strings checked and passed
- **MANUAL:** full journey — upload a report with ratios, view results, expand the parameter, click through to the parameter page, generate the doctor PDF, confirm consistency across all four surfaces

---

## TASK 7 — HOMA IR / insulin cluster

Create parameter pages for **Insulin (fasting)** and **HOMA IR**. With %B and %S from Task 6, these four arrive as one panel — link them as a cluster via the related-parameters network.

Note on each page: the HOMA IR calculator v2.2 accepts insulin only within 2.9–57.6 µU/mL and glucose only within 54.1–450.5 mg/dL; outside those the index is not valid. It also cannot assess beta-cell function in people taking exogenous insulin.

### Tests

- **POSITIVE:** pages render; cluster links resolve in both directions
- **NEGATIVE:** an insulin value outside the validated range does not silently produce a HOMA IR interpretation
- **EDGE:** insulin at exactly 2.9 and exactly 57.6; glucose at exactly 54.1 and 450.5; insulin present but glucose absent
- **MANUAL:** upload the sample report values (Insulin 35.80, HOMA IR 4.63, %B 187.00, %S 21.60, Glucose 110) and confirm all four render coherently as a group

---

## TASK 8 — Combination rules for ratio parameters (4 new rules)

Current count 28 → target 32.

1. Cholesterol:HDL high + LDL:HDL high → lipid ratio pattern
2. Low HDL + high non-HDL + high ratios → combined atherogenic picture (LAI notes low HDL-C is common in the Indian population)
3. Fasting insulin high + HOMA IR high + fasting glucose high-normal → insulin resistance pattern
4. BUN/Creatinine low + normal creatinine + normal eGFR → context note

Each links to the relevant pattern page.

### Tests

- **POSITIVE:** each rule fires on a report matching its conditions and links correctly
- **NEGATIVE:** each rule does NOT fire when only some conditions are met; no rule fires on an all-normal report; rules do not double-fire or contradict each other
- **EDGE:** values exactly at threshold; one input parameter missing entirely; all four rules firing simultaneously on one report
- **T2 GATE:** mandatory — combination rules are inference and sit closest to the T2 line. Report count checked and passed.
- **MANUAL:** construct a report triggering all four, screenshot Part B, confirm readable and not overwhelming at 390×844

---

## TASK 9 — Body-system taxonomy: data layer

Define 13 systems:

```
heart-cholesterol, blood-sugar, liver, kidney, thyroid,
blood-haemoglobin, vitamins-minerals, bone-calcium, pancreas,
inflammation-immunity, hormones, cancer-markers, infection
```

**CRITICAL:** mapping is MANY-TO-MANY. Add TWO fields to every parameter — `primarySystem` (exactly one, drives breadcrumb and canonical grouping) and `secondarySystems` (array, drives cross-listing).

### Worked examples proving why

| Parameter | primarySystem | secondarySystems |
|---|---|---|
| Calcium | bone-calcium | [kidney] |
| Albumin | liver | [kidney] |
| hsCRP | inflammation-immunity | [heart-cholesterol] |
| PSA | cancer-markers | [hormones] |
| Vitamin D | vitamins-minerals | [bone-calcium] |
| Uric Acid | kidney | [inflammation-immunity] |

Map all 151 existing parameters plus the 14 from Tasks 6 and 7. Tag all 20 English and 10 Hindi pattern pages, and all 8 condition pages.

### Tests

- **POSITIVE:** every parameter has exactly one `primarySystem`; every system has at least one parameter
- **NEGATIVE:** no parameter has zero systems; `secondarySystems` never contains the primary; no orphan system; no parameter assigned to a non-existent system slug
- **EDGE:** a parameter with three or more secondary systems; a system with only secondary members and no primaries
- Write an assertion that **FAILS the build** if any parameter is unmapped

---

## TASK 10 — Body-system taxonomy: hub pages

- `/systems` index listing all 13 with parameter counts
- `/systems/[slug]` hub per system: description, parameter list (primaries first, cross-listed secondaries clearly marked as such), links to relevant pattern and condition pages
- Language variants `/[lang]/systems` and `/[lang]/systems/[slug]` × 9
- System breadcrumbs on parameter pages
- hreflang across system pages
- Add to sitemap and llms.txt

**NON-NEGOTIABLE:** do not change any existing parameter page URL. `/parameters/[slug]` stays exactly as-is and remains canonical. There are 361 indexed pages. Write a test that FAILS if any existing URL changes.

### Tests

- **POSITIVE:** all 13 hubs render in all 9 languages; counts accurate; links resolve
- **NEGATIVE:** no existing parameter URL changed (assert against a snapshot of the current sitemap); no 404 from any breadcrumb; no duplicate title/meta across hubs
- **EDGE:** system with one parameter; system with the most parameters; RTL layout on the Arabic hub; longest translated system name
- **MANUAL:** navigate `/systems` → a hub → a parameter → back via breadcrumb → browser back button, at both viewports, in English and Arabic
- `verify:seo` must still report 100%. Report the new total page count.

---

## TASK 11 — Results page grouped by system

- Group results by body system instead of a flat list
- Three buckets: Out of range / Normal / Not tested in this report
- Per-system out-of-range fraction (e.g. "5/9")
- Header triplet: total tested / out of range / within range
- Positive-framing chip: "N parameters within healthy range → View all"
- **"Not tested" block: informational ONLY.** No test suggestions, no ordering links, no "add test" language. Completeness disclosure, consistent with the existing cannot-tell-us philosophy.
- Collapsible per system; expanded by default for out-of-range systems

### Tests

- **POSITIVE:** grouping correct; every counted number matches the underlying data; expand/collapse works
- **NEGATIVE:** counts do not include no-reference-range parameters (Task 2); a parameter appears once in its primary group, not duplicated into secondaries; the Not-tested block contains no commercial language (assert on the actual strings)
- **EDGE:** report with zero out-of-range; report with everything out of range; report with one parameter only; report with 40+ parameters; a parameter whose system has no other members
- **CROSS-SURFACE:** results page, doctor PDF, Ask Meera, parameter pages must all agree on the counts
- **MANUAL:** full journey from upload to PDF, both viewports, free AND Pro, expanding and collapsing every system, screenshots of each state

---

## TASK 12 — Longitudinal layer

- Progress tracker gate: 3+ reports → **2+ reports**
- Doctor PDF: previous value AND previous reference range inline per parameter, formatted as `6.7 (4 - 5.6)` beneath the current value. Ranges differ between labs and over time — showing the previous range is what makes the comparison honest.
- Support up to three prior values per parameter in the PDF table
- Two-part PDF: Part 1 clinically significant summary with an explicit note that this is a generated summary, to be read alongside the original report and correlated clinically. Part 2 all parameters.
- Time-range selector on progress charts: 3M / 6M / 1Y / All

### Tests

- **POSITIVE:** trends appear at exactly 2 reports; previous value and previous range both render; selector filters correctly
- **NEGATIVE:** nothing rendered at 1 report (no empty chart, no "no data" crash); a parameter present in the current report but absent from the previous shows no fabricated previous value; a changed reference range between reports is displayed as-is, not normalised
- **EDGE:** 2 reports exactly; 3 reports; 10 reports; two reports on the same date; a parameter that appeared, disappeared, and reappeared; a previous value with different units
- **MANUAL:** verify the PDF headlessly via `scripts/verify-print.mjs` AND screenshot page 1 and 2 — confirm the two-part split renders, the framing note is present, and the table does not overflow
- Confirm print repeat still works (`thead`/`tfoot`) after the table change

---

## TASK 13 — Extend named bands

Existing: HbA1c, Cholesterol, Vitamin D, Triglycerides. Add two, published citable scales only.

**eGFR — KDIGO G1–G5:**

| Category | GFR (mL/min/1.73m²) | Term |
|---|---|---|
| G1 | ≥ 90 | Normal or high |
| G2 | 60–89 | Mildly decreased |
| G3a | 45–59 | Mildly to moderately decreased |
| G3b | 30–44 | Moderately to severely decreased |
| G4 | 15–29 | Severely decreased |
| G5 | < 15 | Kidney failure |

Cite KDIGO 2024 Clinical Practice Guideline.

**Fasting glucose — ADA:**

| Fasting Plasma Glucose (mg/dL) | Category |
|---|---|
| 99 or below | Normal |
| 100–125 | Pre-diabetes |
| 126 or above | Diabetes |

Cite American Diabetes Association.

Render via `BandedScale` on parameter page, results card, and doctor PDF.

**CRITICAL T2 CONSTRAINT:** show which band the value falls in WITHOUT stating the person has that condition. "Your value falls in the range KDIGO labels X" — never "you have X." This is the single highest T2 risk in Night 1. Verify every band label string explicitly and report the results.

Also: verify the existing HbA1c full named bands render correctly (open item in PROJECT_CONTEXT.md) and log the outcome.

### Tests

- **POSITIVE:** correct band highlighted for values in each band
- **NEGATIVE:** no band label asserts the person has a condition (assert on the literal strings); a value with no reference range does not get banded
- **EDGE:** values at every boundary (exactly 90, 89, 60, 59, 45, 44, 30, 29, 15, 14 for eGFR; exactly 99, 100, 125, 126 for glucose); value of 0; negative value; value far above the top band
- **T2 GATE:** mandatory, report count checked and passed
- **MANUAL:** screenshot `BandedScale` at both viewports on parameter page, results card, and PDF; confirm the band is legible on mobile and does not clip

---

## FINAL VERIFICATION

1. Full unit suite. Report counts and **COMPARE against `BASELINE_NIGHT1.md`**. Any test that passed at baseline and fails now is a regression — fix it, do not log it and move on.
2. `verify:pii`, `verify:content`, `verify:seo` — report all three with numbers.
3. Full E2E regression: `e2e/full-regression.spec.ts`, both viewports.
4. Write a NEW E2E spec `e2e/night1-regression.spec.ts` covering the complete journey through everything built tonight: upload → system-grouped results → expand a system → open a derived parameter page → check a named band → view trends at 2 reports → generate the two-part doctor PDF → verify previous values and ranges present. Both viewports, free and Pro.
5. Run the whole thing one more time from clean. Report final numbers.
6. Update PROJECT_CONTEXT.md: dated entry covering all 13 tasks, the 13-system taxonomy, the primary/secondary design decision and why, the noindex mechanism and how to flip it, anything logged after five failed attempts, and the baseline-vs-final test comparison.
7. Open a PR to main. Report PR URL, CI status, and the test delta. **DO NOT MERGE.**

---

## KNOWN RISK POINTS FOR THIS SESSION

Flagged for the founder's own review of the PR:

- **Tasks 9–11** are the biggest change in this batch and touch the results page, the most-tested surface. If the session degrades, this is where it shows. Check `ReportSummary.tsx` and `ParameterCard.tsx` first in the diff.
- **Task 13** is the highest T2 risk. Banded scales for eGFR and fasting glucose sit closest to "you have diabetes." Read every band label string before merging.
- **Screenshots** in `screenshots/` need a human eyeball pass — particularly Arabic RTL and 390px shots, where layout breaks hide.
