# NIGHT 1B — ARCHITECTURE + CONTENT

**Project:** ReadMyReport (ai-healthlens)
**Created:** 12 September 2026
**Branch:** continue on `night1-foundation`
**Scope:** 9 tasks carried forward from the previous session

---

## HOW TO RUN

```bash
cd ~/Development/ai-healthlens
git checkout night1-foundation
git pull
caffeinate -is claude --dangerously-skip-permissions
```

Then:

```
Read prompts/NIGHT1B_ARCHITECTURE.md and execute it completely.
```

---

## READ THIS FIRST — SESSION EXPECTATIONS

This is a **single session covering all 9 tasks below**. It is not a multi-session scope. Comparable sessions on sibling repos have delivered 1,500+ tests and 3,600+ pages in one run. This is smaller than that.

**You must complete all 9 tasks.** Do not stop early. Do not declare partial completion. Do not decide the scope is too large and hand back a subset — that judgment has already been made and the answer is that this fits.

The only permitted stopping conditions are:

1. A single task fails after **five genuine, distinct** fix attempts — log it in PROJECT_CONTEXT.md with the full error and what was tried, then **move to the next task**
2. All 9 tasks are complete and final verification has run

Anything else — running long, the work feeling large, uncertainty about the testing bar — is not a stopping condition. Keep going.

**You are not being asked to assess whether this scope is achievable.** That assessment is already made. Do not spend a turn reasoning about session length or whether to hand back a subset. Start Task 3 and work through to Task 13.

**Do not ask whether to continue.** There is no approval gate between tasks.

### Progress reporting — required

After each task completes, emit exactly one line before starting the next:

```
[N/9 DONE] Task <number> — <name> — <tests added> tests — commit <sha>
```

This is not optional. It is how forward motion is tracked. Nine of these lines must appear by the end.

The test protocol below is the working method, not an obstacle. It is designed to be executed continuously alongside the work, not treated as a separate phase that makes the scope infeasible. Write tests as you build each piece rather than batching them at the end — batching is what makes the protocol feel heavy.

---

## SESSION HEADER

DO NOT ask for approval. Auto-accept.

Read PROJECT_CONTEXT.md carefully before starting, including the "NIGHT 1" entry from the previous session. Execute all 9 tasks sequentially. Each task gets its own commit. Update PROJECT_CONTEXT.md at the end. Push to `night1-foundation`.

---

## WHAT THE PREVIOUS SESSION ESTABLISHED

Already complete on this branch — do not redo:

- **Task 1** — alias canonicalization in `lib/parameters/aliases.ts`, wired into `canonicalize.ts`. BUN deliberately not aliased to Urea; bilirubin subtypes distinct. 8 tests.
- **Task 2** — no-printed-range handling. Verified already correct in production code (`flagFromBounds` → unparsed, never null→0; counted uncomparable; excluded from Part A). No change needed. 6 lock-in tests added.
- **Task 4** — missing-parameter logging, anonymised name-only payload, `NOTES_MISSING_PARAMETERS.sql` for manual DDL. 7 tests.
- **Task 5** — noindex mechanism: `reviewPending` + `robotsFor`, metadata/sitemap/verify-seo across EN + 9 language variants. Ships zero flagged. 13 tests.

**Baseline for this session:** vitest 3783 pass, 4 known live-DB residuals. verify:pii / verify:content / verify:seo all PASS. 361 indexed pages.

### Corrections discovered last session — apply these

- **Combination rules number 24, not 28.** PROJECT_CONTEXT.md is wrong. Correct it as part of Task 8.
- **eGFR and fasting glucose bands already exist in `VALUE_BANDS`.** Task 13 is therefore smaller than originally scoped — the remaining work is BandedScale wiring on the results card and PDF, plus the T2 label audit.

---

## STANDING RULES

- `scrub.ts`, `flagging.ts`, `pii-strip.ts` are FROZEN
- **T2 line:** never state a diagnosis, never predict an outcome. Every new user-facing string passes `diagnosticInferenceViolations()` and `predictionViolations()` from `lib/content/synthesis-safety.ts`
- Never `git add -A`
- Run `git checkout public/llms.txt public/search-index.json` after any `cf:build`
- Never `npx wrangler` — always `./node_modules/.bin/wrangler`
- DDL to a NOTES file for manual Supabase Studio execution — never run migrations
- Before changing behaviour, grep and paste current behaviour into the commit message

---

## TEST PROTOCOL

Applies to every task. Execute alongside the work, not as a separate phase.

**Unit tests** — labelled POSITIVE / NEGATIVE / EDGE:

```
describe('Task N — <name>')
  it('POSITIVE: ...')
  it('NEGATIVE: ...')
  it('EDGE: ...')
```

**Playwright journeys** — mimic a real person, not isolated components. Land cold with no prior state, scroll the full page, click every interactive element the task touched, read rendered values and assert them, navigate away and back, use the browser back button, reload mid-flow.

Every journey: `pageerror` listener from step 1 failing on any console error; `toBeVisible()` never DOM presence; both viewports 390×844 and 1280×800; both free and Pro. At least one journey per task starts from an actual report upload and ends at the doctor PDF.

**Screenshots** — every changed surface, both viewports, saved to `screenshots/`. Look at them. Check for overlapping text, clipped content, empty containers, broken layout, missing values, dash-only ranges, untranslated strings. A test that passes while the page renders broken is a failed task.

**Cross-surface** — after any results-data change, verify results page, doctor PDF (`scripts/verify-print.mjs`), Ask Meera, and parameter pages all agree. Disagreement is a bug even if each passes individually.

**Multilingual** — any content or layout change checked across Hindi, Telugu, Kannada, Malayalam, Tamil, Spanish, Portuguese, Bengali, Arabic. Indic script renders (no boxes/mojibake), Arabic RTL intact, no overflow from long translations, no English leaking into translated pages.

**T2 gate** — every new user-facing string checked. Report count checked and passed. If a string fails, rewrite it — never weaken the checker.

**Fix-retest loop** — on failure: diagnose with pasted evidence (never guess), fix, re-run the entire task's test set, repeat until green. Five genuine attempts then log and move on. Never mark done with a known-failing test. Never delete, skip, or weaken a test to make it pass.

---

## TASK 3 — Preserve the Method column

Indian reports carry an assay Method per parameter: HPLC (NGSP certified), CMIA, Turbidimetry, Enzymatic, Arsenazo III, Kinetic Alkaline Picrate, Biuret, Bromocresol Green, NADH w/o P-5'-P, Diazonium Salt, Diazo, CMPG3 Substrate, Urease, Uricase, GOD-POD, Glycerol Phosphate Oxidase, Accelerator Selective Detergent, Calculated.

- Capture during extraction when present; store on the parameter record
- Display as secondary metadata on the results page parameter card
- Include in the doctor PDF parameter table
- **Never invent or infer a Method.** Absent means absent — render nothing.

**Tests** — POSITIVE: captured and displayed when present. NEGATIVE: nothing rendered when absent, no placeholder, no "N/A", no guessed value, never carried over from a different parameter. EDGE: very long method string (card overflow?), special characters (`w/o`, hyphens, apostrophes), present for some parameters in a report but not others. MANUAL: screenshot the card with and without Method at both viewports; confirm the PDF column doesn't break layout.

---

## TASK 6 — Derived and calculated parameter pages (12 pages)

**This is the largest single task in the session and it is entirely tractable.** The repo already contains 151 pages built on this exact template — you are following an established pattern, not designing a new one. Read two or three existing entries in `content/parameters/data.ts` first, then produce all 12 in the same shape. Do not treat this as a multi-session job; it is one data-file addition plus content.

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

**Framing:**

- These are CALCULATED, not directly measured — state plainly that if an input value moves, the ratio moves with it
- **eGFR:** KDIGO G1–G5 named bands, cite KDIGO 2024 Clinical Practice Guideline
- **Cholesterol ratios:** cite Lipid Association of India 2024 Consensus Statement IV where relevant
- **eAG:** derived from HbA1c, moves with it by definition, not independent information — say so
- Citations adjacent to the specific claim, not only on `/about/methodology`

**Tests** — POSITIVE: all 12 render, schema validates, answer-first present, internal links resolve. NEGATIVE: no diagnosis, no prediction, no duplicate titles or meta descriptions against the existing 151, no broken links. EDGE: report with all 12, report with none, report with a ratio present but its inputs absent. T2 GATE: report exact count checked and passed. MANUAL: upload → results → expand → parameter page → doctor PDF, confirming all four surfaces agree.

---

## TASK 7 — HOMA IR / insulin cluster

Create parameter pages for **Insulin (fasting)** and **HOMA IR**. With %B and %S from Task 6, these four arrive as one panel — link as a cluster via the related-parameters network.

Note on each page: the HOMA IR calculator v2.2 accepts insulin only within 2.9–57.6 µU/mL and glucose only within 54.1–450.5 mg/dL; outside those the index is not valid. It also cannot assess beta-cell function in people taking exogenous insulin.

**Tests** — POSITIVE: pages render, cluster links resolve both directions. NEGATIVE: an insulin value outside the validated range does not silently produce a HOMA IR interpretation. EDGE: insulin at exactly 2.9 and 57.6, glucose at exactly 54.1 and 450.5, insulin present but glucose absent. MANUAL: upload the real sample values (Insulin 35.80, HOMA IR 4.63, %B 187.00, %S 21.60, Glucose 110) and confirm all four render coherently as a group.

---

## TASK 8 — Combination rules for ratio parameters

**First: correct PROJECT_CONTEXT.md.** The documented count of 28 is wrong — the real count is 24. Fix the record as part of this task.

Add 4 new rules, 24 → 28:

1. Cholesterol:HDL high + LDL:HDL high → lipid ratio pattern
2. Low HDL + high non-HDL + high ratios → combined atherogenic picture (LAI notes low HDL-C is common in the Indian population)
3. Fasting insulin high + HOMA IR high + fasting glucose high-normal → insulin resistance pattern
4. BUN/Creatinine low + normal creatinine + normal eGFR → context note

Each links to the relevant pattern page. Depends on Tasks 6 and 7 — run after them.

**Tests** — POSITIVE: each rule fires on a matching report and links correctly. NEGATIVE: does not fire when only some conditions are met, does not fire on an all-normal report, rules don't double-fire or contradict. EDGE: values exactly at threshold, one input parameter missing, all four firing at once. T2 GATE: mandatory — combination rules are inference and sit closest to the T2 line. MANUAL: construct a report triggering all four, screenshot Part B, confirm readable at 390×844.

---

## TASK 9 — Body-system taxonomy: data layer

Define 13 systems:

```
heart-cholesterol, blood-sugar, liver, kidney, thyroid,
blood-haemoglobin, vitamins-minerals, bone-calcium, pancreas,
inflammation-immunity, hormones, cancer-markers, infection
```

**Mapping is MANY-TO-MANY.** Add two fields to every parameter: `primarySystem` (exactly one, drives breadcrumb and canonical grouping) and `secondarySystems` (array, drives cross-listing).

| Parameter | primarySystem | secondarySystems |
|---|---|---|
| Calcium | bone-calcium | [kidney] |
| Albumin | liver | [kidney] |
| hsCRP | inflammation-immunity | [heart-cholesterol] |
| PSA | cancer-markers | [hormones] |
| Vitamin D | vitamins-minerals | [bone-calcium] |
| Uric Acid | kidney | [inflammation-immunity] |

Map all 151 existing parameters plus the 14 from Tasks 6 and 7. Tag all 20 English and 10 Hindi pattern pages, and all 8 condition pages.

**Tests** — POSITIVE: every parameter has exactly one `primarySystem`, every system has at least one parameter. NEGATIVE: no parameter with zero systems, `secondarySystems` never contains the primary, no orphan system, no assignment to a non-existent slug. EDGE: a parameter with three or more secondaries, a system with only secondary members. Write an assertion that **fails the build** if any parameter is unmapped.

---

## TASK 10 — Body-system taxonomy: hub pages

- `/systems` index listing all 13 with parameter counts
- `/systems/[slug]` hub per system: description, parameter list (primaries first, cross-listed secondaries clearly marked), links to relevant pattern and condition pages
- Language variants `/[lang]/systems` and `/[lang]/systems/[slug]` × 9
- System breadcrumbs on parameter pages
- hreflang across system pages
- Add to sitemap and llms.txt

**NON-NEGOTIABLE:** do not change any existing parameter page URL. `/parameters/[slug]` stays as-is and remains canonical. 361 pages are indexed. Write a test that fails if any existing URL changes.

**Tests** — POSITIVE: all 13 hubs render in all 9 languages, counts accurate, links resolve. NEGATIVE: no existing URL changed (assert against a sitemap snapshot), no 404 from any breadcrumb, no duplicate title/meta across hubs. EDGE: system with one parameter, system with the most, Arabic RTL hub, longest translated system name. MANUAL: `/systems` → hub → parameter → breadcrumb back → browser back, both viewports, English and Arabic. `verify:seo` still 100% — report the new page count.

---

## TASK 11 — Results page grouped by system

- Group by body system instead of a flat list
- Three buckets: Out of range / Normal / Not tested in this report
- Per-system out-of-range fraction (e.g. "5/9")
- Header triplet: total tested / out of range / within range
- Positive-framing chip: "N parameters within healthy range → View all"
- **"Not tested" block is informational ONLY.** No test suggestions, no ordering links, no "add test" language. Completeness disclosure, consistent with the cannot-tell-us philosophy.
- Collapsible per system; expanded by default for out-of-range systems

**Tests** — POSITIVE: grouping correct, every count matches underlying data, expand/collapse works. NEGATIVE: counts exclude no-reference-range parameters, a parameter appears once in its primary group and is not duplicated into secondaries, the Not-tested block contains no commercial language (assert on literal strings). EDGE: zero out-of-range, everything out of range, one parameter only, 40+ parameters, a parameter whose system has no other members. CROSS-SURFACE: results page, doctor PDF, Ask Meera, parameter pages all agree on counts. MANUAL: upload → PDF, both viewports, free AND Pro, expanding and collapsing every system, screenshots of each state.

---

## TASK 12 — Longitudinal layer

- Progress tracker gate: 3+ reports → **2+ reports**
- Doctor PDF: previous value AND previous reference range inline per parameter, formatted `6.7 (4 - 5.6)` beneath the current value. Ranges differ between labs and over time — showing the previous range is what makes the comparison honest.
- Support up to three prior values per parameter in the PDF table
- Two-part PDF: Part 1 clinically significant summary with an explicit note that this is a generated summary, to be read alongside the original report and correlated clinically. Part 2 all parameters.
- Time-range selector on progress charts: 3M / 6M / 1Y / All

**Tests** — POSITIVE: trends at exactly 2 reports, previous value and range both render, selector filters correctly. NEGATIVE: nothing at 1 report (no empty chart, no crash), a parameter absent from the previous report shows no fabricated previous value, a changed reference range is displayed as-is not normalised. EDGE: 2 reports, 3, 10, two reports same date, a parameter that appeared/disappeared/reappeared, a previous value in different units. MANUAL: verify PDF via `scripts/verify-print.mjs` AND screenshot pages 1 and 2 — two-part split renders, framing note present, table doesn't overflow. Confirm print repeat (`thead`/`tfoot`) still works after the table change.

---

## TASK 13 — BandedScale wiring + T2 label audit

**Scope reduced:** the previous session found eGFR and fasting glucose bands already exist in `VALUE_BANDS`. Remaining work is wiring and audit only.

- Wire `BandedScale` for eGFR and fasting glucose onto the results card and the doctor PDF (parameter page may already have it — verify first and report)
- Verify the existing HbA1c full named bands render correctly (open item in PROJECT_CONTEXT.md) and log the outcome

**CRITICAL T2 CONSTRAINT — highest risk in this session.** Show which band the value falls in WITHOUT stating the person has that condition. "Your value falls in the range KDIGO labels X" — never "you have X." Audit every band label string across all four existing banded parameters (HbA1c, Cholesterol, Vitamin D, Triglycerides) plus eGFR and glucose. Report every string checked and its verdict.

**Tests** — POSITIVE: correct band highlighted for values in each band. NEGATIVE: no band label asserts the person has a condition (assert on literal strings), a value with no reference range is not banded. EDGE: every boundary value (90, 89, 60, 59, 45, 44, 30, 29, 15, 14 for eGFR; 99, 100, 125, 126 for glucose), zero, negative, far above the top band. MANUAL: screenshot BandedScale at both viewports on parameter page, results card, and PDF — legible on mobile, not clipped.

---

## FINAL VERIFICATION

1. Full unit suite. Report counts and compare against the 3783 baseline. Any test passing at baseline and failing now is a regression — fix it, don't log it and move on.
2. `verify:pii`, `verify:content`, `verify:seo` — report all three with numbers.
3. Full E2E regression: `e2e/full-regression.spec.ts`, both viewports.
4. Write `e2e/night1b-regression.spec.ts` covering the complete journey: upload → system-grouped results → expand a system → open a derived parameter page → check a named band → view trends at 2 reports → generate the two-part doctor PDF → verify previous values and ranges present. Both viewports, free and Pro.
5. Run everything once more from clean. Report final numbers.
6. Update PROJECT_CONTEXT.md: dated entry covering all 9 tasks, the 13-system taxonomy and the primary/secondary design decision, the corrected combination-rule count, the T2 label audit results, anything logged after five failed attempts, and the baseline-vs-final comparison.
7. Push to `night1-foundation`. Report the final commit SHA and test delta.

---
