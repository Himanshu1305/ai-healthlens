# ReadMyReport — Comprehensive Bug Fix + Full E2E Regression Suite

## HOW TO USE
Read this file completely before doing anything. Read
PROJECT_CONTEXT.md, FINAL_FEATURE_REPORT.md, and the SESSION1–4
report files before touching any code. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any failure, log it in PROJECT_CONTEXT.md and move on.
Do not ask for approval at any point.

---

## GLOBAL RULES

**FROZEN:** scrub.ts, flagging.ts, pii-strip.ts

**T2 line:** every new string passes diagnosticInferenceViolations()
and predictionViolations() from lib/content/synthesis-safety.ts.

**Commit per task:** "fix-N: description"

**Diagnose before fixing:** for each bug, read the relevant
component and understand the root cause before writing a single
line of fix code. State the root cause in a code comment.

**Five attempts then log and move on.**

---

## PART A — HIGH SEVERITY BUGS

## FIX 1 — Named bands not displayed (HbA1c, Cholesterol, Vitamin D)

**Root cause to diagnose first:**
`ParameterCard.tsx` line 68 calls `parseDisplayBands(p.refText)`.
Read `parseDisplayBands` — does it parse multiple named bands?
Read `ValueLine.tsx` — does it render multiple bands or only
ref_low/ref_high? Find where the bands array is used after parsing.

**The clinical issue:**
HbA1c prints three ranges on reports:
- Normal: <5.7%
- Prediabetes: 5.7-6.4%
- Diabetes: ≥6.5%

The card shows only "Your lab's range: 0–5.7%" — the normal band
only. A user at 6.9% needs to see all three bands to understand
their result in context.

Same issue for:
- Cholesterol: desirable/borderline/high
- Vitamin D: deficiency/insufficiency/sufficiency/toxicity
- Triglycerides: normal/borderline/high/very high
- HDL: low/normal (different by gender)

**The fix:**
If `parseDisplayBands` returns multiple named bands, render them
as a banded scale below the ValueLine instead of a single range.

Format:
```
< 5.7%        5.7–6.4%       ≥ 6.5%
  Normal      Prediabetes    Diabetes
     ↑ Your result: 6.9%
```

Each band is a labelled segment. The user's value is marked with
an arrow on the correct band. Calm colours — no red. Use the
design system palette only (brand, status-good, warning, neutral).

**If `parseDisplayBands` doesn't support this yet:**
Extend it to parse the named bands from `ref_text` where the
format is "Label: range; Label: range" or similar patterns found
in the TATA 1mg and MedPlus reports.

**Downstream checks:**
- Doctor PDF must show the named bands table for multi-band
  parameters — not just the single range
- The ValueLine still renders correctly for single-range params
- Meera asked about HbA1c should reference the prediabetes/
  diabetes band context when value is in that range

**TESTS:**
*Positive:* HbA1c at 6.9% shows three bands with "Prediabetes"
and "Diabetes" labels; user's value marked on correct band.
*Positive:* Vitamin D at 25.3 ng/mL shows deficiency/
insufficiency/sufficiency/toxicity bands.
*Negative:* single-range params (Calcium, Creatinine) still show
the simple ValueLine; no regression on 150+ existing params.
*Edge:* a param with 2 bands renders correctly at 390px; a param
with 5 bands doesn't overflow; bands render in doctor PDF.

Commit: `"fix-1: named bands display for HbA1c, Cholesterol, Vitamin D"`

---

## FIX 2 — Age and Gender not extracted or shown

**Root cause to diagnose first:**
Read `lib/pipeline/structured-extract.ts` — is age/gender in
the extraction schema? Read `lib/pipeline/structured-candidates.ts`
— is age/gender extracted from report demographics? Read the
`report_parameters` and `reports` table schema in
`supabase/migrations/` to understand what's stored.

**The clinical importance:**
Age and gender affect reference ranges directly:
- HDL: men >40 mg/dL, women >50 mg/dL
- HbA1c targets differ for elderly patients
- Haemoglobin: men 13-17 g/dL, women 12-15 g/dL
- Many kidney markers vary with age
- The doctor PDF currently shows name but not age or gender

**The fix has four parts:**

**Part A — Extraction:**
Add `patient_age` and `patient_sex` to the structured extractor
schema. The extractor should read the demographics section of
the report (usually at the top: "Age: 35 years, Sex: Male").
Store as:
- `patient_age`: integer (years) or null
- `patient_sex`: "male" | "female" | "other" | null

**Part B — Storage:**
Add columns to the `reports` table if not already there:
```sql
alter table public.reports
  add column if not exists patient_age integer,
  add column if not exists patient_sex text;
```
Migration: `0029_reports_age_sex.sql`
Apply with: `npx supabase db push` or via Supabase Studio.

**Part C — Doctor PDF:**
Show age and gender in the PDF header alongside name and date:
"Patient: Mr. Himanshu Dixit | Age: 38 years | Sex: Male"
Only show what was extracted — never invent values.

**Part D — Meera context:**
Pass patient_age and patient_sex to `buildContextBlock()` in
`lib/ai/agent.ts` so Meera can give age/sex-appropriate responses.
For example: "HDL normal range differs by sex — for men the
lower bound is 40 mg/dL, for women it is 50 mg/dL [NCEP ATP III]."

**TESTS:**
*Positive:* upload MedPlus report → patient_age and patient_sex
extracted and stored; PDF shows age and sex; Meera references
sex-specific HDL range.
*Negative:* a report with no demographics section → age and sex
null → PDF shows only name; Meera doesn't invent demographics.
*Edge:* age stored as "35 years" string → parsed to integer 35;
sex stored as "M" → normalised to "male".

Commit: `"fix-2: extract and display patient age and gender"`

---

## FIX 3 — Lipid combination rule not firing

**Root cause to diagnose first:**
The `tg-hdl` rule at line 128 of `combinations.ts` requires:
Triglycerides HIGH + HDL LOW. In the MedPlus report: Triglycerides
147 mg/dL (within range, 0-150) and HDL 31 mg/dL (low). Since
Triglycerides is within range, the rule doesn't fire.

The TATA 1mg report: LDL 121 (high), HDL 26 (low), Non-HDL 138
(high) — but there's no rule that matches LDL high + HDL low.

**The fix:**
Add two new combination rules:

**Rule A — High LDL + Low HDL (most common lipid pattern):**
```typescript
{
  id: "ldl-high-hdl-low",
  params: [
    { canonical: "LDL Cholesterol", pattern: "high" },
    { canonical: "HDL Cholesterol", pattern: "low" },
  ],
  groupLabel: "the LDL and HDL cholesterol markers",
  readTogether: "because a doctor reads LDL and HDL together as they have opposing effects on cardiovascular risk",
  source: NCEP,
  patternName: "an unfavourable lipid balance",
  patternSource: NCEP,
  nextTests: "a full fasting lipid profile and a cardiovascular risk assessment",
  nextTestsSource: NCEP,
  cannotConclude: "LDL and HDL together describe the lipid balance, not your overall cardiovascular risk, which a doctor weighs with blood pressure, age, history and other factors.",
  cannotConcludeSource: NCEP,
  question: ([ldl, hdl]) => `My LDL came back above range and my HDL below — what does that combination mean for me, and is there anything I should look into?`,
}
```

**Rule B — High Non-HDL + Low HDL:**
```typescript
{
  id: "non-hdl-high-hdl-low",
  params: [
    { canonical: "Non-HDL Cholesterol", pattern: "high" },
    { canonical: "HDL Cholesterol", pattern: "low" },
  ],
  groupLabel: "the non-HDL and HDL cholesterol markers",
  readTogether: "because non-HDL captures all atherogenic cholesterol and HDL offsets it",
  source: NCEP,
  patternName: "an unfavourable lipid balance",
  patternSource: NCEP,
  nextTests: "a full fasting lipid profile",
  nextTestsSource: NCEP,
  cannotConclude: "These values describe the lipid balance shape, not your overall cardiovascular risk.",
  cannotConcludeSource: NCEP,
  question: ([nhdl, hdl]) => `My non-HDL came back above range and my HDL below — what does that combination mean for me?`,
}
```

**Also add — SGPT + GGT elevated (liver pattern):**
```typescript
{
  id: "sgpt-ggt-elevated",
  params: [
    { canonical: "SGPT (Alanine Transaminase)", pattern: "high" },
    { canonical: "Gamma Glutamyltransferase (GGT)", pattern: "high" },
  ],
  groupLabel: "the liver enzyme markers",
  readTogether: "because a doctor reads ALT and GGT together to understand the pattern of liver enzyme elevation",
  source: AASLD,
  patternName: "a liver enzyme pattern",
  patternSource: AASLD,
  nextTests: "a full liver function panel and an ultrasound abdomen",
  nextTestsSource: AASLD,
  cannotConclude: "Elevated liver enzymes describe the pattern, not the cause, which depends on symptoms, medications, alcohol intake and further tests.",
  cannotConcludeSource: AASLD,
  question: ([sgpt, ggt]) => `Two of my liver-related results came back above range — could these be connected, and what would the next step usually be?`,
}
```

**Downstream checks after adding rules:**
- Summary Part B shows the new rules when params match
- Part B links to the pattern page if one exists
- Doctor PDF includes the new Part B statements
- Section D of appointment guide references new nextTests
- Meera references the new patterns when asked

**TESTS:**
*Positive:* upload TATA 1mg report → ldl-high-hdl-low rule fires
in Part B; upload a report with SGPT+GGT both high → liver rule
fires.
*Negative:* rule doesn't fire when only one param matches; no T2
violation in any rule text; MAX_PART_B cap (4) still applies.
*Edge:* three rules firing simultaneously → only top 4 shown;
new rules appear in the appointment guide Section D.

Commit: `"fix-3: new combination rules — lipid balance, liver enzyme"`

---

## FIX 4 — "Cannot tell us" hidden with no visual indicator

**Root cause:**
`ReportSummary.tsx` line 165: the `cannotDetermine` section is
inside a `<Disclosure>` component (collapsible) with no visible
preview or indicator that content exists inside. Users who don't
know to click never see it.

**The fix:**
Two changes:

**A — Show a one-line preview before expansion:**
Show the first sentence of the first `cannotDetermine` item as a
visible teaser even when collapsed. Truncate at 80 characters with
"..." so users know there's more content.

**B — Add a clear visual indicator:**
Add a chevron icon (ChevronDown/ChevronUp from lucide-react) that
clearly communicates "click to expand." The current disclosure
may not have this — add it if missing.

The section should open by default when there are critical flags
(`critical_high` or `critical_low`). For routine results it stays
collapsed but has the visible teaser.

**TESTS:**
*Positive:* first sentence of cannotDetermine visible before click;
chevron indicator visible; section expands on click.
*Negative:* section still collapsible (not always open); no T2
violation in the preview text.
*Edge:* all-clear report with only the global sentence → shows
the teaser; critical flag → section open by default.

Commit: `"fix-4: cannot-tell-us section visible indicator and teaser"`

---

## FIX 5 — Calcium card range text duplicated

**Root cause:**
`ParameterCard.tsx` line 136: `rangeLabel={p.hasRange ?
t("rangeLabel", { low: p.refLow, high: p.refHigh, unit: p.unit })`
The `t("rangeLabel")` template already includes "Your lab's range:"
but somewhere in the card rendering this label is being
concatenated with another string that also says "Your lab's range:"
producing "Your lab's range is Your lab's range: 9–10.2 mg/dL."

Find the exact concatenation point. The fix is removing the
duplicate prefix from whichever string is being prepended.

**TESTS:**
*Positive:* Calcium card shows "Your lab's range: 9–10.2 mg/dL"
exactly once.
*Negative:* no other parameter cards affected; no regression on
the rangeLabel for any of the 27 parameters in the MedPlus report.
*Edge:* a parameter with no range shows no range label at all.

Commit: `"fix-5: fix duplicate range label on parameter cards"`

---

## FIX 6 — GGT null ref_low renders as "—–55"

**Root cause:**
`ValueLine.tsx` line 57: `const lowText = refLow !== null &&
Number.isFinite(refLow) ? String(refLow) : "";`

The lowText is empty string when refLow is null. But somewhere
in the range label construction, an empty string is being
concatenated with "–" and the upper bound, producing "—–55"
instead of "<55" or "Up to 55".

**The fix:**
When `refLow` is null and `refHigh` is not null, display the
range as "<[refHigh] [unit]" (e.g. "<55 U/L") not "—–55 U/L".

When `refHigh` is null and `refLow` is not null, display as
">[refLow] [unit]" (e.g. ">40 mg/dL").

This applies to:
- GGT: upper bound only (<55 U/L)
- LDL: upper bound only (<100 mg/dL)
- Any other parameter where only one bound is printed

Update `ValueLine.tsx` and the `rangeLabel` translation string
builder to handle null bounds correctly.

**TESTS:**
*Positive:* GGT range shows "<55 U/L" not "—–55 U/L"; LDL shows
"<100 mg/dL" not "0–100 mg/dL".
*Negative:* parameters with both bounds still show "low–high
unit"; parameters with no bounds show no range label.
*Edge:* a parameter with only a lower bound (e.g. ">40") renders
correctly; the ValueLine bar still renders correctly for one-sided
ranges.

Commit: `"fix-6: null ref_low/ref_high renders as < or > not em-dash"`

---

## FIX 7 — PDF Part A caps at 4 + "listed below" confusing

**Root cause:**
The synthesis builder caps Part A at `MAX_PART_A_SENTENCES = 4`
and appends "Another N values are outside your lab's range,
listed below." This cap makes sense on screen (cards are below)
but not in the PDF (there are no cards to scroll to).

**Two separate fixes:**

**Fix A — PDF: show all flagged parameters:**
In the doctor PDF builder, bypass the MAX_PART_A_SENTENCES cap.
The PDF should list ALL flagged parameters in the "What stands out"
section — not just 4. There's no screen real estate constraint
in a PDF.

**Fix B — Screen: make "listed below" a clickable anchor:**
On the results screen, change "Another N values are outside your
lab's range, listed below." to a clickable link that smoothly
scrolls to the first parameter card that is below the fold.
Or change the wording to "Another N flagged results are shown
in the cards below ↓" so it's clearer what "below" means.

**TESTS:**
*Positive:* PDF with 9 flagged params shows all 9 in Part A;
screen still shows 4 + the "listed below" anchor.
*Negative:* PDF doesn't duplicate — parameters shown in Part A
are not shown again in the full results table under the same
heading.
*Edge:* a report with exactly 4 flagged → no "listed below"
text appears on either screen or PDF.

Commit: `"fix-7: PDF shows all flagged params; listed-below is
anchor on screen"`

---

## FIX 8 — Summary opener text duplicated

**Root cause:**
The opener ("7 of 27 results are outside your lab's reference
ranges") appears in two places:
1. Above the triage signal (correct)
2. Inside Part A as the first sentence (duplicate)

Find where Part A is assembled in `lib/results/synthesis.ts` and
remove the opener sentence from Part A. Part A should start
directly with the first flagged parameter sentence.

**TESTS:**
*Positive:* opener appears exactly once in the summary.
*Negative:* removing from Part A doesn't break the Part A
sentence count or ordering.
*Edge:* a report with zero flagged → opener says "All N results
within range" and appears exactly once.

Commit: `"fix-8: remove duplicate opener from summary Part A"`

---

## FIX 9 — Medication note showing for within-range parameters in PDF

**Root cause:**
In the doctor PDF, `medicationNote` is being shown for Vitamin B12
(311 pg/mL, within range 211–911). The medication note should only
appear in the PDF for parameters that are flagged OR for parameters
the user specifically asked about. Showing B12 medication notes
when B12 is normal adds noise and may confuse.

**The fix:**
In the PDF builder, only include `medicationNote` for:
1. Parameters that are flagged (outside the reference range), OR
2. Parameters that are in the "What's read together" section

Within-range parameters with medication notes should be excluded
from the PDF medication factors section.

On the parameter PAGE (not PDF), the medication note still shows
for all parameters regardless of flag status — it's educational.

**TESTS:**
*Positive:* PDF with B12 within range → no B12 medication note
in PDF.
*Positive:* PDF with TSH flagged → TSH medication note appears.
*Negative:* parameter page still shows medication note for all
parameters regardless of flag.
*Edge:* a parameter in "What's read together" but within range
→ medication note included in PDF.

Commit: `"fix-9: medication notes in PDF only for flagged params"`

---

## FIX 10 — Sign out doesn't clear auth state in normal browser

**Root cause:**
`AuthNav.tsx` line 41-43: `signOut()` calls
`fetch("/api/auth/signout", { method: "POST" })` then
`app/api/auth/signout/route.ts` calls
`supabase.auth.signOut()`. The server-side session is cleared
but the client-side React state (the user object in the auth
context) isn't being updated after the fetch resolves. In
incognito there's no cached state so it works.

**The fix:**
After the `fetch("/api/auth/signout")` resolves successfully,
force a client-side auth state refresh. Options:
1. Call `supabase.auth.signOut()` on the CLIENT side as well
   (belt and suspenders approach)
2. After the fetch, call `router.refresh()` to force Next.js
   to re-fetch server components with the cleared session
3. After the fetch, manually set the auth context user to null

The most robust fix is option 1 + 2: call client-side signOut
AND router.refresh(). This ensures both the Supabase client
state and the Next.js router cache are cleared.

**TESTS:**
*Positive:* sign out on normal browser → Account dropdown
disappears immediately; navigating to /dashboard redirects to
login.
*Positive:* sign out on incognito → still works.
*Negative:* sign out doesn't throw an error; the page doesn't
crash after sign out.
*Edge:* sign out while a report is processing → processing is
cancelled cleanly; sign out on mobile browser works.

Commit: `"fix-10: sign out clears client-side auth state correctly"`

---

## FIX 11 — Language hub link position on parameter pages

**Root cause:**
The "Available in 10 languages →" link is rendered below the
header section. Find where it's rendered in the parameter page
component and move it to immediately below the H1, before the
answer block.

**The fix:**
Move the language hub link to the first visible element after
the H1. It should be a subtle single line — not a large banner.
Format: "🌐 Available in 9 languages →" with a link to
`/parameters/[slug]/languages`.

**TESTS:**
*Positive:* language link appears immediately below H1 on
`/parameters/hemoglobin`.
*Negative:* link still resolves to the correct hub page; no
layout shift at 390px.
*Edge:* a parameter with no language versions shows no language
link.

Commit: `"fix-11: language hub link moved to top of parameter page"`

---

## FIX 12 — Meera doesn't reference familyContext for flagged params

**Root cause:**
`lib/ai/agent-context.ts` builds the context block passed to
Meera. Read `buildContextBlock()` in `lib/ai/agent.ts` — does
it include `familyContext` data? If not, Meera has no knowledge
of the family context fields added in Session 4.

**The fix:**
For each flagged parameter in the report, include its
`familyContext` (if set) in the context block passed to Meera.
Format:
```
Family context for [param]:
[familyContext text] ([source])
```

Similarly include `timeContext` for flagged parameters so Meera
can answer "how long will it take to improve?" with the cited
timeframe rather than a generic answer.

Also include `medicationNote` for flagged parameters in Meera's
context — so she can answer "could my supplements affect this?"
with the specific note.

**TESTS:**
*Positive:* ask Meera "Should my family get tested?" when HbA1c
is flagged → response references familyContext text for HbA1c.
*Positive:* ask Meera "How long will my ferritin take to improve?"
→ response references timeContext "3-6 months [BSH]".
*Positive:* ask Meera "Could my supplements affect my TSH?" →
references biotin note from medicationNote.
*Negative:* Meera doesn't invent familyContext for params where
it's not set; no T2 violation in Meera responses.
*Edge:* parameter not in the report → Meera references timeContext
as general knowledge, not as a specific result.

Commit: `"fix-12: Meera context includes familyContext, timeContext,
medicationNote"`

---

## FIX 13 — Meera typo "hat is a thoughtful question"

**Root cause:**
A hardcoded response template or the model output occasionally
drops the leading "T" from "That is." Find whether this is a
hardcoded string in the Meera system prompt or a model output
issue.

If hardcoded: fix the string.
If model output: add an instruction to the system prompt: "Never
start a sentence with a lowercase letter. Always check that
sentences begin with a capital letter."

**TESTS:**
*Positive:* Meera response never starts a sentence with a
lowercase letter.
*Edge:* ask "Should my family get tested?" at least 3 times and
assert no response starts with lowercase.

Commit: `"fix-13: Meera typo fix — sentence capitalisation"`

---

## PART B — FULL E2E REGRESSION SUITE

## FIX 14 — Complete E2E regression suite

Write `e2e/full-regression.spec.ts` — the comprehensive suite
that covers every surface, every user type, every flow, and
every new field added across Sessions 1-4.

This suite runs in CI on demand (not on every push — it's too
long). It is the green baseline for the product.

**SUITE STRUCTURE — 200+ steps across 20 parts:**

### PART 1 — Anonymous / public pages
1. Load `/` — assert logo `toBeVisible()`, no console errors
2. Load `/parameters` — assert search box, at least 50 cards
3. Search "hemo" — assert Haemoglobin `toBeVisible()`
4. Clear search — assert all cards return
5. Load `/parameters/hemoglobin` — assert answer block FIRST
6. Assert language link below H1 `toBeVisible()`
7. Assert food card `toBeVisible()`
8. Assert cannotTellYou `toBeVisible()`
9. Load `/parameters/tsh` — assert medicationNote `toBeVisible()`
10. Assert timeContext `toBeVisible()`
11. Load `/parameters/vitamin-d` — assert familyContext `toBeVisible()`
12. Assert lifestyleNote `toBeVisible()`
13. Load `/parameters/ldl-cholesterol` — assert NO medication note
    (not set for LDL — verify fix-9 didn't break pages)
14. Load `/patterns/low-hemoglobin-low-mcv`
15. Assert comfortNote FIRST `toBeVisible()`
16. Assert commonCauses list `toBeVisible()`
17. Assert FAQ Q1 is "Should I be worried?" `toBeVisible()`
18. Assert FAQ Q1 has no unit (no "g/dL" or "fL")
19. Assert food card `toBeVisible()`
20. Assert cannotDetermine `toBeVisible()` with chevron indicator
21. Load `/patterns/high-tsh-normal-ft4` — no food card, no lifestyle
22. Load `/conditions/diabetes` — assert "evaluating" not "diagnosing"
23. Load `/about/methodology` — `toBeVisible()`, no crash
24. Load `/about/medical-safety` — `toBeVisible()`, no crash
25. Load `/llms.txt` — contains "ReadMyReport" on first line
26. Load `/languages` — assert 9 language cards `toBeVisible()`
27. Click Telugu card — assert `/te/parameters` loads
28. Search "hemoglobin" in Telugu index — assert card found
29. Load `/te/parameters/hemoglobin` — Devanagari H1 `toBeVisible()`
30. Load `/ar/parameters/hemoglobin` — assert `dir="rtl"` present
31. Load `/hi/patterns/low-hemoglobin-low-mcv` — Devanagari H1
32. Assert Q1 is "क्या मुझे चिंता करनी चाहिए?" `toBeVisible()`
33. Load `/sitemap.xml` — returns 200, contains "readmyreport.com"
34. Zero console errors, zero pageerrors across Part 1

### PART 2 — Registration and onboarding
35. Navigate to `/signup`
36. Fill registration form with test email + password
37. Assert consent screen appears
38. Assert consents are NOT pre-ticked
39. Submit — assert activation email sent message
40. (Skip actual email activation — use seeded Pro fixture instead)

### PART 3 — Free user upload flow
41. Sign in as **free** fixture
42. Navigate to `/upload`
43. Upload the MedPlus PDF fixture
44. Assert loading indicator/spinner `toBeVisible()` during processing
    — not a blank page while waiting
45. Assert the loading state shows a calm message (not a technical
    error) if processing takes longer than 30 seconds
46. Assert results page renders — `toBeVisible()`
46. Assert opener text appears exactly ONCE
47. Assert triage signal is GATED (Pro locked section visible)
48. Assert appointment guide `toBeVisible()` — free users see it
49. Assert Part A shows flagged parameters
50. Assert "Another N values" anchor — click it, assert scroll
51. Assert Pro upsell `toBeVisible()`
52. Assert no "Couldn't read this value" cards
53. Upload invalid file (a .txt) — assert calm error message
54. Upload oversized file (mock) — assert size error, no crash

### PART 4 — Pro user upload and summary
55. Sign in as **Pro** fixture
56. Upload the MedPlus PDF fixture
57. Assert processing completes
58. Assert opener appears ONCE — contains "7 of 27" or similar
59. Assert triage signal `toBeVisible()` — NOT gated for Pro
60. Assert triage text contains "routine" or "timely" or "all-clear"
61. Assert triage signal has NO red colour
62. Assert Part A — first 4 flagged parameters `toBeVisible()`
63. Assert "Another N values" anchor link — click, assert scroll
64. Assert Part B — combination rule fires for Vitamin D + Calcium
65. Assert Part B has "Learn more →" link to pattern page
66. Click the pattern link — assert navigation to /patterns/ page
67. `page.goBack()` — assert results page still renders
68. Assert reassuring section `toBeVisible()` with named params
69. Assert "cannot tell us" — chevron visible, first sentence visible
70. Click "cannot tell us" — assert expands, full text visible
71. Assert appointment guide Section A "What to bring" `toBeVisible()`
72. Assert appointment guide Section B names flagged params
73. Assert appointment guide Section C has ≥2 questions
74. Assert Section C questions have NO units (no "mg/dL" in question)
75. Assert Section D has nextTests text (not generic fallback)
    OR assert generic fallback if no rules fired — either is OK but state which
76. `page.reload()` — assert all summary sections still render

### PART 5 — Parameter cards detail
77. Find the HbA1c card in the results
78. Assert named bands render — prediabetes/diabetes bands visible
79. Assert user's value marked on the correct band
80. Find the Calcium card — assert borderline context note visible
81. Assert borderline note NOT visible on a High/Critical card
82. Find GGT card — assert range shows "<55 U/L" NOT "—–55 U/L"
83. Find LDL card — assert range shows "<100 mg/dL" NOT "0–100"
84. Find Calcium card — assert range label appears ONCE (not twice)
85. Assert cannotTellYou visible on at least one card

### PART 6 — Meera cross-surface
86. Open Ask Meera
87. Ask "Should I be worried about my results?"
88. Assert response is calm, not alarming
89. Assert response references actual report parameters (not generic)
90. Assert response aligns with triage signal level
91. Ask "Could my supplements affect my TSH result?"
92. Assert response references biotin (from medicationNote)
93. Assert response does NOT prescribe supplements
94. Ask "How long will my ferritin take to improve?"
95. Assert response references "3-6 months" or similar timeContext
96. Ask "Should my family get tested?"
97. Assert response references HbA1c familyContext specifically
98. Assert response does NOT give generic wellness advice only
99. Ask "How should I prepare for my appointment?"
100. Assert response references the appointment guide
101. Assert NO Meera response contains a diagnosis
102. Assert NO Meera response starts with lowercase letter
103. Switch UI language to Arabic (if supported) OR navigate to
     `/ar/parameters/hemoglobin` then open Meera
     — assert Meera still responds correctly (not broken by RTL)
104. Ask Meera a question in Hindi: "मेरे रिज़ल्ट के बारे में बताओ"
     — assert Meera responds in Hindi or acknowledges the language
     (does not crash or return an error)
105. Assert Meera response for any question is under 300 words
     (Meera should be concise, not write essays)

### PART 7 — Doctor PDF
103. Click "Download for your doctor"
104. Assert `waitForEvent('download')` fires
105. Assert file starts with `%PDF`
106. Assert PDF is non-empty (size > 10KB)
107. In the PDF text content:
     - Assert appointment guide sections present
     - Assert medicationNote for flagged parameters only
     - Assert timeContext for ferritin/HbA1c/vitamin-d where flagged
     - Assert familyContext for HbA1c/vitamin-d where flagged
     - Assert ALL flagged parameters listed (not capped at 4)
     - Assert questions section present
     - Assert questions have NO "mg/dL" or "fL" in question text
     - Assert triage signal text present
     - Assert attribution footer present
     - Assert "Generated on [date]" present
     - Assert named bands shown for HbA1c if flagged
     - Assert NO within-range parameter medication notes
     - Assert progress tracker section present if 3+ reports exist
       (assert "What has improved" or "Staying steady" text in PDF)
     - Assert appointment guide all 4 sections present in PDF:
       "What to bring", "What to tell your doctor",
       "Your questions", "What your doctor may check next" 
     - Assert patient name present
     - Assert age and gender present if extracted from report
     - Assert lab name present if extracted

### PART 8 — TATA 1mg report upload
108. Upload the TATA 1mg PDF fixture
109. Assert processing completes, results render
110. Assert 9 flagged parameters (or actual count — state it)
111. Assert new lipid rule fires in Part B (LDL high + HDL low)
112. Assert SGPT + GGT rule fires if both flagged
113. Assert appointment guide Section B lists all 9 flagged params
114. Assert GGT range shows "<55 U/L" not "—–55"
115. Assert LDL range shows "<100 mg/dL" not "0–100"
116. Assert Calcium range label appears ONCE

### PART 9 — Comparison view
117. Navigate to compare view (with MedPlus + TATA 1mg reports)
118. Assert comparison table renders, no crash
119. Assert "New" tag on parameters new in latest report
120. Assert "Worsened" tag on LDL (rose from 102 to 121)
121. Assert "Moved toward range" tag on Triglycerides
122. Assert different lab ranges shown correctly per report
123. Assert footnote about different lab ranges `toBeVisible()`
124. Assert comparison summary Part B pattern fires where applicable
125. `page.reload()` — assert comparison still renders
126. Screenshot at 390px — inspect: no overflow, tags readable

### PART 10 — Annual review
127. Navigate to `/annual-review`
128. Assert page renders, no crash
129. Assert progress tracker shows if 3+ reports exist
130. If progress shown: assert "What has improved" section
131. If progress shown: assert NO red colour on any section
132. If progress shown: assert named parameters in each section
133. If <3 reports: assert NO progress section, no crash

### PART 11 — Language preference
134. Navigate to `/parameters/hemoglobin`
135. Open language picker — set preference to Telugu
136. Assert banner "available in Telugu" `toBeVisible()`
137. Click Switch — assert `/te/parameters/hemoglobin` loads
138. `page.reload()` — assert Telugu preference persists
139. Navigate to `/parameters/egfr`
140. Assert banner absent (no Telugu version for egfr if not built)
141. Clear preference via picker — assert banner disappears

### PART 12 — Settings, account, billing
142. Navigate to `/settings` (or `/account`)
143. Assert subscription status `toBeVisible()`
144. Assert invoice section renders — `toBeVisible()`
145. Click invoice download — assert `waitForEvent('download')` fires
146. Assert family member section `toBeVisible()`
147. Assert adding a family member works — fill form, submit,
     assert new member appears in list
148. Navigate to `/dashboard` — assert no crash
149. Assert subscription cancellation option `toBeVisible()`
     (even if behind a confirmation)

### PART 12B — Keyboard navigation
150. On `/parameters/hemoglobin` — tab through the page
151. Assert search box reachable by keyboard (Tab)
152. Assert food card link reachable by keyboard
153. Assert language link reachable by keyboard
154. On `/patterns/low-hemoglobin-low-mcv` — tab through FAQs
155. Assert all FAQ items reachable by keyboard
156. On the results page — assert appointment guide reachable
     by keyboard without a mouse

### PART 12C — iterate all (critical missing check)
157. On the results page — **`page.locator('[data-testid="parameter-card"]').all()`**
     — iterate every parameter card and assert:
     - Each has a visible value
     - Each has a visible unit
     - None shows "undefined" or "null" as text
     - None is completely empty
     - None shows the raw string "[object Object]"
158. On `/parameters` — **iterate all parameter cards with `.all()`**
     — assert each has a non-empty H1 and a working href
159. On `/hi/parameters` — **iterate all 44 cards with `.all()`**
     — assert each has Devanagari text visible
160. On `/languages` — **iterate all language cards with `.all()`**
     — assert each Live card has a non-empty href

### PART 13 — Sign out (the fixed flow)
147. Click sign out
148. Assert Account dropdown disappears IMMEDIATELY
149. Assert navigating to `/dashboard` redirects to login
150. Assert navigating to `/upload` redirects to login
151. Assert `/parameters/hemoglobin` still loads (public page)
152. Assert `/patterns/low-hemoglobin-low-mcv` still loads (public)

### PART 14 — Value verification (known fixture assertions)
Upload the MedPlus fixture and assert EXACT values:
153. Haemoglobin: value 15.1, unit "gm/dL", flag "normal"
154. HDL Cholesterol: value 31, flag "low"
155. HbA1c: value 6.9, flag "high"
156. Calcium: value 8.5, flag "borderline_low"
157. Vitamin D: value 25.3, flag "low"
158. Total Cholesterol: value 162, flag "normal"
159. Triglycerides: value 147, flag "normal"
160. Basophils: value 1.1, flag "high"
161. MPV: value 12.3, flag "high"

Upload the TATA 1mg fixture and assert:
162. LDL Cholesterol: value 121, flag "high"
163. HDL Cholesterol: value 26, flag "low"
164. HbA1c: value 6.7, flag "high"
165. GGT: ref_low null → renders as "<55" not "—–55"

### PART 15 — Error, edge cases and upload paths
166. Upload a corrupt PDF — assert calm error message `toBeVisible()`,
     no crash, no pageerror
167. Upload a non-lab-report PDF — assert "we couldn't read this as
     a lab report" or similar message, not a blank page
168. Upload a .txt file — assert file type error, not crash
169. Upload a very large file (>10MB) — assert size message,
     not crash or timeout
170. Upload a photo (JPEG image of a lab report) — assert the
     review step appears, processing starts, at least one parameter
     extracted from the image; no crash; no "Couldn't read this value"
     for every single parameter
171. Upload 3 JPEG images as a multi-page report — assert review
     step shows all 3 pages, user can reorder them, after confirming
     the results render correctly with parameters from all pages
172. Upload the same PDF twice (duplicate) — assert the second upload
     is either detected as a duplicate OR processed as a new report;
     either outcome is acceptable but no crash
173. Navigate to `/patterns/non-existent-slug` — assert 404 page
174. Navigate to `/parameters/non-existent-slug` — assert 404 page
175. Navigate to `/hi/patterns/non-existent-slug` — assert 404 page
176. All 404s render the custom 404 page, not a blank screen
177. Open the same results page in two browser tabs simultaneously
     — assert both render correctly, no conflicts
178. Let a session sit idle for 30 minutes (or mock token expiry)
     — assert graceful re-authentication prompt, not a blank page
179. Navigate directly to `/dashboard` when signed out
     — assert redirect to login, not crash
180. Navigate directly to `/upload` when signed out
     — assert redirect to login, not crash

### PART 16 — Mobile-specific checks (390×844)
181. Load `/parameters/hemoglobin` — assert no horizontal scroll
182. Assert language link visible at 390px
183. Assert named bands render at 390px without overflow
184. Load `/patterns/low-hemoglobin-low-mcv` — comfortNote first
185. Assert food card visible at 390px
186. Load `/ar/parameters/hemoglobin` — assert RTL, no overflow
187. Load the results page — assert triage signal readable
188. Assert appointment guide readable at 390px
189. Screenshot `/parameters/tsh` at 390px — inspect all sections
190. Screenshot `/patterns/low-hemoglobin-low-mcv` at 390px
     — inspect: comfortNote first, food card visible, no overflow
191. Screenshot doctor PDF on mobile — assert all sections readable

### PART 17 — Performance and print
Note: step numbers above may overlap — Claude Code must renumber
all steps sequentially before running the suite.

- Time to first meaningful paint on `/parameters/hemoglobin`
  — assert under 3 seconds
- Time from upload submit to results render — assert under 60s
- Assert no memory leak on navigation between 5 parameter pages
- Print layout: on `/parameters/hemoglobin` use `page.emulateMedia
  ({ media: 'print' })` and take a screenshot — assert all sections
  visible, no content cut off
- Print layout: on the results page — assert appointment guide
  prints cleanly, named bands visible in print mode
- Print layout: assert doctor PDF content matches what shows in
  print mode of the results page

### PART 18 — SEO/AEO checks
184. Assert `/parameters/hemoglobin` has `@type: MedicalWebPage`
     in JSON-LD
185. Assert `lastReviewed` is present and non-empty
186. Assert `reviewedBy` is present
187. Assert `/sitemap.xml` contains `/patterns/low-hemoglobin-low-mcv`
188. Assert `/llms.txt` accessible and contains "ReadMyReport"
189. Assert hreflang on `/parameters/hemoglobin` includes all 9 langs

### PART 19 — Cross-surface consistency
190. Upload MedPlus fixture. Check that these all agree:
     - Triage signal on results page: "routine"
     - Meera response to "should I be worried": calm, not alarming
     - Doctor PDF triage section: same level
     - Appointment guide Section D: references specific nextTests
191. HbA1c named bands on results card
     - AND in doctor PDF
     - AND Meera references the prediabetes/diabetes context
192. Vitamin D familyContext:
     - On parameter page
     - In doctor PDF
     - Meera references it when asked about family testing

### PART 20 — Final gates
193. Run `npm run verify:pii` — assert 22/22 + canary
194. Run `npm run verify:content` — assert 0/0
195. Run `npm run verify:seo` — assert 100%
196. Run `npm run verify:rls` — assert 7/7
197. Run `npm test` — assert 0 new failures
198. Zero console errors across entire suite
199. Zero pageerrors across entire suite
200. Screenshot summary: paste all screenshots taken

**AFTER THE SUITE RUNS:**
For every failure found during the suite:
1. Log it with the step number, expected vs actual
2. Fix it immediately (same session)
3. Rerun the failing step to confirm the fix
4. Commit the fix with: "regression-fix-N: description"

This is not just a test-and-report session. It is
test-fix-retest until everything is green.

---

## FINAL VALIDATION AND DEPLOY

```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && npm run build
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt public/search-index.json
git push origin develop
```

Write `BUGFIX_REPORT.md` with:
- Every bug fixed (root cause, fix applied, test result)
- Every regression found during the E2E suite and its fix
- Final gate results
- Outstanding issues that hit the 5-attempt limit

Update PROJECT_CONTEXT.md comprehensively.

Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not fix without diagnosing root cause first
- Must not skip any of the 200 E2E steps
- Must not stop after finding bugs — fix them and retest
- Must not skip the cross-surface checks (Parts 6, 7, 19)
- Must not skip value verification (Part 14)
- Must not use red colour anywhere new
- Must not cross the T2 line in any new string
- Must not edit scrub.ts, flagging.ts, pii-strip.ts
- Must not block on one failure — five attempts then log
