# ReadMyReport — Session 1: Product Intelligence Improvements

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any failure, log it in PROJECT_CONTEXT.md and move on.
Do not ask for approval at any point.

---

## CONTEXT AND WHAT ALREADY EXISTS

**Read before touching anything:**
- `lib/results/synthesis.ts` — the deterministic summary builder
- `lib/questions/combinations.ts` — the combination rules engine
- `lib/compare/summary.ts` — the comparison summary builder
- `lib/compare/build.ts` — the comparison data builder
- `components/ReportSummary.tsx` — renders Part A/B/C
- `components/CompareSummary.tsx` — renders comparison summary
- `components/ParameterCard.tsx` — renders individual parameter cards
- `components/DoctorSummaryButton.tsx` — the doctor PDF generator
- `content/parameters/types.ts` — `cannotTellYou` field already exists

**What already works (do not rebuild):**
- Part A: up to 4 sentences naming flagged values
- Part B: cited combination rules (up to 4)
- Part C: one "steady" sentence
- Compare summary: changes list + pattern layer + steady
- `cannotTellYou` field on ParameterPageContent and TumourMarkerContent
- `patternName`, `nextTests`, `nextTestsSource` on CombinationRule

**What is missing:**
1. Summary opener — aggregate count ("29 of 32 within range")
2. Hierarchy — "needs attention" vs "worth knowing" vs "reassuring"
3. "What this report cannot determine" in the summary
4. new/persistent/resolved classification on comparison
5. `cannotTellYou` not surfaced on regular (non-tumour) parameter cards
6. Doctor PDF missing trends and questions
7. Combination rules missing the highest-value patterns

---

## THE T2 LINE — NEVER CROSS IT

**The T2 rule is absolute.** Every sentence in the summary and
comparison must stay on the factual side:
- ✓ "Your HbA1c is above your lab's range"
- ✓ "Doctors read HbA1c and fasting glucose together"
- ✗ "This suggests diabetes" — NEVER
- ✗ "Your liver is damaged" — NEVER
- ✗ "You have anaemia" — NEVER

`lib/content/synthesis-safety.ts` enforces this. Every new summary
sentence must pass `diagnosticInferenceViolations()` and
`predictionViolations()`. Run the safety check on every new string
before it reaches the UI.

**FROZEN:** scrub.ts, flagging.ts, pii-strip.ts

---

## TASK 1 — Summary opener: aggregate count

**The gap:** the summary jumps straight into Part A without context.
A user seeing "Your HbA1c is above your lab's range" has no sense
of whether this is one of 1 problems or 1 of 30.

**Add to `ReportSummary` interface:**
```typescript
/** e.g. "29 of 32 results are within your lab's reference ranges." */
opener?: string;
/** Count of flagged parameters in this report. */
flaggedCount: number;
/** Total parameters with a range to compare against. */
comparableCount: number;
```

**Build the opener in `buildReportSummary()`:**
```
If comparableCount === 0 → no opener
If flaggedCount === 0 → "All [N] results with a reference range 
  are within your lab's ranges."
If flaggedCount === 1 → "1 of [N] results is outside your lab's 
  reference range."
Otherwise → "[flaggedCount] of [comparableCount] results are 
  outside your lab's reference ranges."
```

This is deterministic — no model involvement. Count only parameters
that have a refLow or refHigh (comparable). Do not count qualitative
results or parameters with no range.

**Render in `ReportSummary.tsx`** — show the opener before Part A
in a subtle, calm style. Not alarming. Not a badge.

**TESTS:**
*Positive:* opener shows "2 of 13 results are outside your lab's
reference ranges" when 2 flagged, 13 comparable.
*Negative:* opener absent when comparableCount === 0; "All N"
when flaggedCount === 0; a qualitative result does not count.
*Edge:* a report with only 1 comparable parameter; a report where
all are flagged; a report with 0 flagged.

Commit: `"task-1: summary opener with aggregate count"`

---

## TASK 2 — Summary hierarchy: reassuring findings section

**The gap:** Part C is one sentence — "Your kidney markers are
within range." A user with 25 normal results and 3 flagged ones
needs explicit reassurance, not just a brief mention.

**Extend `ReportSummary`:**
```typescript
/** 
 * "What is reassuring" — up to 3 named parameters that are within 
 * range AND clinically meaningful to a user (not trivial markers).
 * Distinct from partC which is one general sentence.
 */
reassuring: string[];
```

**Build in synthesis:** pick up to 3 within-range parameters from
the clinically meaningful set (parameters the user would recognise
and care about — HbA1c, creatinine, TSH, LDL, haemoglobin, etc.).
Prefer parameters that have a bodyRole. Format:
"Your [parameter] ([value] [unit]) is within your lab's range."

**Render in `ReportSummary.tsx`** — a new section after Part B,
before Part C, with a check icon. Label it "What's reassuring."
Only show if reassuring.length > 0.

**TESTS:**
*Positive:* shows up to 3 named reassuring parameters when they
exist and are clinically meaningful.
*Negative:* does not show trivial markers (RDW, MCHC, MPV etc.)
as reassuring; does not show flagged parameters as reassuring;
absent when no comparable within-range parameters exist.
*Edge:* all parameters flagged → no reassuring section; 1 within-
range → shows 1; more than 3 within-range → shows only 3.

Commit: `"task-2: summary reassuring findings section"`

---

## TASK 3 — "What this report cannot determine"

**The gap:** the summary never tells users what the report CANNOT
tell them. This is a major trust differentiator. "A single HbA1c
result does not confirm a diagnosis of diabetes." Users need this
as much as they need the flagged values.

**Add to `ReportSummary`:**
```typescript
/**
 * Limitations of this specific report — what cannot be concluded
 * from these values alone. Deterministic, code-assembled from the
 * combination rules that fired (their cannotConclude field) plus
 * global limitations (no symptoms, no history, no medication info).
 * Never invented; only from existing cited content.
 */
cannotDetermine: string[];
```

**Add `cannotConclude` to `CombinationRule`:**
```typescript
/**
 * What a doctor CANNOT conclude from this combination alone.
 * Required whenever patternName is set. Plain language, no jargon.
 * e.g. "These values describe the shape of the results, not a 
 * diagnosis — the cause depends on symptoms, history and further 
 * tests."
 */
cannotConclude?: string;
cannotConcludeSource?: Source;
```

**Build:** for each Part B rule that fired, if it has 
`cannotConclude`, add it to the list. Always append:
"This summary is based on the values in your report. It does not
account for your symptoms, medications, or medical history —
your doctor interprets results with all of that context."

**Render in `ReportSummary.tsx`** — a collapsible section at the
bottom of the summary, closed by default. Label: "What this report
cannot tell us." User can tap to expand. Do not show in a way that
triggers anxiety — calm, informational tone.

**Add `cannotConclude` to the top 10 existing combination rules**
that fire most often (low-hb-low-ferritin, high-hba1c-high-glucose,
high-ldl-high-triglycerides, etc.).

**TESTS:**
*Positive:* cannotDetermine section appears when combination rules
fired; the global limitation sentence always appears.
*Positive:* collapsible section is closed by default, opens on tap.
*Negative:* no T2 violation in any cannotDetermine sentence; no
diagnostic statement; no medication mention.
*Edge:* no combination rules fired → only the global sentence;
multiple rules fire → deduplicate.

Commit: `"task-3: what this report cannot determine"`

---

## TASK 4 — Comparison: new/persistent/resolved classification

**The gap:** the comparison currently shows what changed (arrows
and numbers) but not whether a flagged result is new, persistent,
resolved, or improved. "Your HbA1c is still above range" is far
more useful than just "HbA1c: 6.9 → 7.1".

**Add to `CompareChange`:**
```typescript
/** 
 * Classification of the change relative to the previous report.
 * - new: flagged now, was within range before
 * - persistent: flagged both now and before
 * - resolved: within range now, was flagged before
 * - improved: flagged both reports, but moved toward range
 * - worsened: flagged both reports, moved away from range
 * - stable: within range in both reports (not shown in changes list)
 */
changeClass: "new" | "persistent" | "resolved" | "improved" | "worsened" | "stable";
```

**Build in `buildCompareChangeSummary()`:**
Compute `changeClass` for each changed parameter by comparing the
current flag to the previous flag and the direction of movement.

**Update `CompareChange.text`** to include the classification:
- new: "Your [param] is outside your lab's range for the first time
  in this comparison."
- persistent: "Your [param] has been outside your lab's range in
  both reports."
- resolved: "Your [param] has returned to your lab's reference
  range."
- improved: "Your [param] is still outside your lab's range but
  has moved toward it."
- worsened: "Your [param] has moved further from your lab's range."

**Render in `CompareSummary.tsx`** — add a subtle badge per change
showing the classification. Use calm colours — never red for
"worsened"; use the design system colours only.

**TESTS:**
*Positive:* "persistent" when flagged in both; "new" when flagged
now but within range before; "resolved" when within range now but
flagged before.
*Negative:* no diagnostic inference from classification; "resolved"
never says "you're better"; "worsened" never says "this is serious".
*Edge:* three reports — classification uses most recent pair only;
a parameter with no previous value → "new" if flagged now; a
qualitative result → no classification.

Commit: `"task-4: comparison new/persistent/resolved classification"`

---

## TASK 5 — Surface cannotTellYou on regular parameter pages

**The gap:** `cannotTellYou` is a field on `ParameterPageContent`
and `TumourMarkerContent` but is only displayed for tumour markers.
Regular parameters have it populated (check the facts JSON files)
but it's hidden.

**Check which parameters have `cannotTellYou` populated:**
```bash
grep -r "cannotTellYou" content/parameters/facts/*.json | head -20
```

**If fewer than 20 parameters have it:** add `cannotTellYou` to
the top 20 clinically important parameters — HbA1c, TSH, ALT,
creatinine, eGFR, LDL, ferritin, vitamin D, vitamin B12, uric
acid, CRP, bilirubin, albumin, sodium, potassium, calcium,
phosphorus, bicarbonate, GGT, ALP. Format: one sentence stating
what this parameter alone cannot determine. No jargon.

**Surface in `ParameterCard.tsx` and the parameter page** — show
below the explanation, above the FAQ, with a clear label: "What
this test alone cannot tell you." Style it as informational, not
alarming.

**TESTS:**
*Positive:* cannotTellYou renders on the parameter page for HbA1c
and TSH.
*Negative:* section absent when cannotTellYou is empty or
undefined; no T2 violation in any cannotTellYou string.
*Edge:* very long cannotTellYou wraps cleanly at 390px.

Commit: `"task-5: surface cannotTellYou on regular parameter pages"`

---

## TASK 6 — Add 15 new combination rules

**The gap:** the existing rules cover some combinations. The three
AI systems identified the following as high-value and missing.
Add these rules to `lib/questions/combinations.ts`. Every rule
needs: id, params, question, groupLabel, readTogether, source,
patternName (where named), nextTests (where applicable),
cannotConclude.

**New rules to add:**

CBC patterns:
1. Low Hb + low MCV + low ferritin (iron-deficiency pattern)
2. Low Hb + high MCV (macrocytic pattern — B12/folate)
3. Low Hb + high RDW (anisocytosis pattern)
4. High WBC + high neutrophils (neutrophilia pattern)
5. Low platelets + low MPV

Thyroid patterns:
6. High TSH + normal FT4 (subclinical hypothyroid pattern)
7. High TSH + low FT4 (overt hypothyroid pattern)
8. Low TSH + high FT4 (hyperthyroid pattern)
9. High TSH + high anti-TPO

Diabetes/metabolic:
10. High HbA1c + high triglycerides + low HDL (metabolic triad)
11. High fasting glucose + normal HbA1c (acute vs chronic)

Liver:
12. High ALT + high GGT (alcohol/fatty liver pattern)
13. High ALT + high AST + high bilirubin (hepatocellular pattern)
14. High ALP + high GGT (cholestatic pattern)

Kidney:
15. Normal creatinine + low eGFR (age/muscle mass pattern)

**Sources for each:**
- CBC: BSH Guidelines, ICMR-NIN
- Thyroid: ATA 2023, AACE/ATA Guidelines
- Diabetes: ADA 2024, RSSDI 2022
- Liver: AASLD 2023
- Kidney: KDIGO 2024

**Every rule must pass `synthesis-safety.ts` checks.**

**TESTS:**
*Positive:* each rule fires correctly when all params match.
*Positive:* groupLabel, readTogether, source are all non-empty.
*Negative:* no rule fires when params don't all match; no T2
violation in any rule text.
*Edge:* two rules that share a parameter don't conflict; MAX_PART_B
cap (4) still applies.

Commit: `"task-6: 15 new combination rules — CBC, thyroid, diabetes, liver, kidney"`

---

## TASK 7 — Doctor PDF upgrade

**The gap:** the doctor PDF currently shows parameter values and
ranges. It's missing: trend since last report, questions for the
doctor, and what the report cannot determine.

**Find the PDF builder** — likely in `lib/pdf/` or used by
`DoctorSummaryButton.tsx`. Read it fully before touching.

**Add three new sections to the doctor PDF:**

**Section 1 — Trend since last report** (only when a comparison
is available):
Show the new/persistent/resolved classification from Task 4 for
each flagged parameter. Format:
"[Parameter]: [value] [unit] — [Persistent/New/Resolved] since
[date of previous report]"

**Section 2 — Questions for the doctor:**
Include the top 5 generated questions from the report. These are
already generated deterministically — just include them in the PDF.

**Section 3 — What this report cannot determine:**
Include the `cannotDetermine` list from Task 3. This is important
for the doctor context too — the doctor should know what the user
already understands about the limitations.

**The PDF footer** must include: "This summary was generated by
ReadMyReport (readmyreport.com). It is educational and not a
clinical diagnosis."

**TESTS:**
*Positive:* PDF contains trend section when comparison available;
questions section with ≥1 question; cannotDetermine section.
*Positive:* `waitForEvent('download')` fires; file starts with
`%PDF`.
*Negative:* trend section absent when no previous report; no T2
violation in any PDF text; no patient name in PDF if not stored.
*Edge:* PDF renders correctly with very long parameter names;
paginates without splitting a parameter row.

Commit: `"task-7: doctor PDF — trends, questions, limitations"`

---

## TASK 8 — Full validation sweep

**8.0 — Playwright journey (`e2e/session1.spec.ts`)**

pageerror AND console-error listeners from step 1, both viewports
(390×844 and 1280×800).

*Part 1 — Pro user: full summary flow:*
1. Sign in as **Pro** fixture
2. Upload the MedPlus fixture by clicking through `/upload`
3. Assert processing completes — results render
4. Assert opener `toBeVisible()` — contains a number and "results"
5. Assert Part A `toBeVisible()` — contains at least one parameter
   name
6. Assert Part B `toBeVisible()` — contains combination text with
   a citation
7. Assert reassuring section `toBeVisible()` — named parameters
8. Click "cannot determine" — assert it expands and text
   `toBeVisible()`
9. `page.reload()` — assert all summary sections still render
10. Take a screenshot at 390px — inspect: no overflow, all sections
    visible, opener readable

*Part 2 — Cross-surface consistency:*
11. Open the haemoglobin parameter card from the results
12. Assert cannotTellYou text `toBeVisible()` on the card
13. Navigate to the haemoglobin parameter page directly
14. Assert cannotTellYou also `toBeVisible()` on the page
15. Open Ask Meera — ask "What should I discuss with my doctor?"
16. Assert Meera's response references actual parameters from the
    report — not generic advice
17. Assert Meera does not state a diagnosis
18. Download doctor PDF — `waitForEvent('download')`, starts `%PDF`
19. Assert the PDF contains "Questions" and "cannot determine" text

*Part 3 — Comparison flow:*
20. Upload a second report (or use a pre-seeded fixture with two
    reports)
21. Navigate to the compare view
22. Assert changeClass badges `toBeVisible()` — "New", "Persistent"
    or "Resolved" on at least one parameter
23. Assert "persistent" label present when a parameter is flagged
    in both reports
24. `page.reload()` — assert comparison renders correctly

*Part 4 — Free user regression:*
25. Sign out, sign in as **free** fixture
26. Upload the MedPlus fixture
27. Assert the opener `toBeVisible()` — free users see the summary
28. Assert Part A and Part B `toBeVisible()`
29. Assert the Pro upsell `toBeVisible()`
30. Assert no features are broken for free users

*Part 5 — Dashboard and public pages:*
31. Navigate to `/dashboard` — assert `toBeVisible()`, no crash
32. Navigate to `/annual-review` — assert renders correctly
33. Sign out — assert `/parameters/hemoglobin` is fully readable
34. Assert cannotTellYou visible on the public parameter page
35. Zero console errors, zero pageerrors across all steps

**8.1 — Safety check:**
Run `synthesis-safety.ts` checks on every new string in the
summary. Assert zero T2 violations. Assert zero diagnostic
inference violations.

**8.2 — Full gates:**
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt public/search-index.json
git push origin develop
```

**Regression matrix:**

| Check | Result |
|---|---|
| Summary opener shows correct count | |
| Reassuring section shows named parameters | |
| Cannot determine section present, collapsible | |
| 15 new combination rules fire correctly | |
| Comparison shows new/persistent/resolved | |
| cannotTellYou on parameter pages | |
| Doctor PDF has trends + questions + limitations | |
| Zero T2 violations in new content | |
| verify:pii 22/22 + canary | |
| verify:content 0/0 | |
| Playwright journey passes at 390px | |
| Playwright journey passes at 1280px | |
| Free user: summary visible, Pro upsell visible | |
| Meera references actual report parameters | |
| Cross-surface: cannotTellYou on card AND page | |
| Dashboard renders, no crash | |
| Annual review renders, no crash | |

Update PROJECT_CONTEXT.md. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not cross the T2 line — never state a diagnosis
- Must not edit scrub.ts, flagging.ts, pii-strip.ts
- Must not invent combination rules without a named source
- Must not show "worsened" in alarming red colour
- Must not skip the synthesis-safety check on new strings
- Must not block on one failure — five attempts then log and move on
- Must not skip the Playwright journey
- Must not test only Pro users — free user regression is mandatory
- Must not skip the cross-surface check (card vs page vs Meera vs PDF)
- Must not skip dashboard and annual-review regression
