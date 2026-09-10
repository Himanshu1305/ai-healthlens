# ReadMyReport — Session 3: Patient-First Pattern Pages + Lifestyle + Food

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any failure, log it in PROJECT_CONTEXT.md and move on.
Do not ask for approval at any point.

---

## CONTEXT AND WHAT EXISTS

**Read before touching anything:**
- `content/patterns/types.ts` — PatternPage interface
- `content/patterns/data.ts` — the 20 PATTERN_PAGES
- `app/patterns/[slug]/page.tsx` — the pattern page route
- `lib/results/synthesis.ts` — Part B builds pattern statements
- `lib/questions/combinations.ts` — COMBINATION_RULES with
  patternName, nextTests, cannotConclude
- `components/FoodSummaryCard.tsx` — already built, works on
  parameter pages
- `content/foods/data.ts` — foodSummaryForParameter() already works
- `content/parameters/types.ts` — benignCauses, cannotTellYou fields

**What already works (do not rebuild):**
- 20 pattern pages at /patterns/[slug] with cannotDetermine, nextTests, FAQs
- FoodSummaryCard component rendering food hub data
- foodSummaryForParameter() function
- benignCauses on parameter pages (tumour markers)
- Part B in the summary names the pattern and links to nextTests

**What is missing:**
1. Pattern pages have no `comfortNote` — no emotional acknowledgment
2. Pattern pages have no `benignCauses` — benign causes not listed first
3. Pattern pages have no food hub connection
4. Pattern pages have no lifestyle note
5. FAQs on pattern pages are clinical, not patient-perspective
6. Summary Part B doesn't link to the pattern page
7. Worry triage signal missing from the summary
8. Borderline context missing from parameter cards
9. No `lifestyleNote` field on parameter pages
10. Doctor questions are number-centric, not experience-centric

---

## THE T2 LINE — ABSOLUTE

Every new sentence must pass `diagnosticInferenceViolations()` and
`predictionViolations()` from `lib/content/synthesis-safety.ts`.

- ✓ "This combination is one of the more common patterns seen in blood reports"
- ✓ "Iron deficiency is among the most frequent reasons for this pattern"
- ✓ "Foods that are good sources of iron include..."
- ✗ "You have iron deficiency anaemia" — NEVER
- ✗ "This means your liver is damaged" — NEVER
- ✗ "You should take iron supplements" — NEVER (prescribing)

**FROZEN:** scrub.ts, flagging.ts, pii-strip.ts

---

## TASK 1 — Add comfort, benign causes, food and lifestyle to PatternPage

**1.1 Extend `PatternPage` interface in `content/patterns/types.ts`:**

```typescript
/**
 * Opening comfort note — 1-2 sentences acknowledging that seeing
 * flagged results feels worrying, normalising the pattern as common,
 * and reassuring the reader without making clinical claims.
 * Written in second person, plain language, calm register.
 * Example: "Seeing two values flagged on a report can feel unsettling.
 * This combination is one of the most frequently seen patterns in
 * blood reports in India, and it often has straightforward causes."
 */
comfortNote: string;

/**
 * Benign/common causes listed FIRST — the most important ordering
 * decision. Each cause is plain-language and cited. Serious causes
 * are never listed here — this field is for reassurance only.
 * Example: [{ cause: "Not getting or absorbing enough iron from food",
 *             source: BSH }]
 */
commonCauses: Array<{ cause: string; source: PatternSource }>;

/**
 * The food hub slug this pattern connects to, when a relevant
 * food hub exists. Links to /foods/[slug] via FoodSummaryCard.
 * Example: "iron-rich-foods"
 */
foodHubSlug?: string;

/**
 * A lifestyle note — 1-2 sentences on evidence-backed lifestyle
 * factors relevant to this pattern. Named source required.
 * Only set where strong evidence exists. Never prescriptive.
 * Example: "Regular aerobic activity is cited by NCEP ATP III as
 * one of the most effective lifestyle factors for this pattern."
 */
lifestyleNote?: string;
lifestyleSource?: PatternSource;
```

**1.2 Add these fields to all 20 PATTERN_PAGES in `content/patterns/data.ts`.**

Guidelines for each field:

**comfortNote** — always opens with acknowledgment ("Seeing two
values flagged..."), normalises frequency ("one of the most
common patterns"), never promises outcome. 1-2 sentences max.

**commonCauses** — list 2-4 causes, benign and common first.
NEVER list serious conditions. Each must be cited. Plain language.
Examples of good causes:
- "Not getting or absorbing enough iron from food [BSH]"
- "Viral infection, which commonly causes a temporary dip [WHO]"
- "Recent illness, which the body recovers from over weeks [WHO]"
- "Vitamin B12 or folate that is lower than needed [BSH]"

**foodHubSlug** — use existing hub slugs:
iron-rich-foods, vitamin-b12-rich-foods (if exists), vitamin-d-rich-foods,
calcium-rich-foods, magnesium-rich-foods, omega-3-rich-foods,
protein-rich-foods, folate-rich-foods (if exists).
Only link when a relevant hub genuinely exists.

**lifestyleNote + lifestyleSource** — only for patterns where
evidence is strong. Good candidates:
- Lipid patterns → NCEP ATP III on aerobic exercise
- Blood sugar patterns → ADA on walking after meals
- Vitamin D patterns → ICMR on sun exposure
- Do NOT add for CBC patterns (weak lifestyle evidence)
- Do NOT add for thyroid patterns (lifestyle has minimal effect)
- Do NOT add for kidney patterns (lifestyle is complex/risky)

**1.3 Pattern-specific content for the top 5 most important patterns:**

`low-hemoglobin-low-mcv`:
- comfortNote: "Seeing two blood count values flagged can feel worrying. This is one of the most commonly seen patterns in Indian blood reports, and it frequently has straightforward, addressable causes."
- commonCauses: iron from food not being absorbed well [BSH], increased iron needs during pregnancy or growth [WHO], lower dietary iron intake [ICMR-NIN]
- foodHubSlug: "iron-rich-foods"
- lifestyleNote: null (CBC — lifestyle evidence weak)

`high-tsh-normal-ft4`:
- comfortNote: "A TSH above your lab's range with a normal T4 is a common finding. Many people with this pattern feel completely well, and it is frequently discovered incidentally during routine testing."
- commonCauses: thyroid working slightly harder than usual without a significant drop in hormone output [ATA], a normal variation that resolves on its own [AACE/ATA], early-stage change that doctors often monitor before any action [ATA]
- foodHubSlug: null (no specific food hub relevant)
- lifestyleNote: null (thyroid — lifestyle minimal effect)

`high-hba1c-high-triglycerides-low-hdl`:
- comfortNote: "Seeing three lipid and sugar-related values together can feel overwhelming. This is a pattern that doctors commonly see together, and lifestyle factors play a meaningful role in it."
- commonCauses: diet high in refined carbohydrates and sugars [ADA], low physical activity levels [RSSDI], family tendency toward this pattern [ADA]
- foodHubSlug: "omega-3-rich-foods" (if exists) else null
- lifestyleNote: "Regular aerobic activity — even 30 minutes of brisk walking on most days — is cited by both the ADA and RSSDI as one of the most effective approaches for this pattern."
- lifestyleSource: ADA

`high-alt-high-ggt`:
- comfortNote: "Two liver-related values outside your lab's range can feel alarming. This pattern has several common, reversible causes and is frequently seen in routine health checks."
- commonCauses: fatty deposits in the liver, which are very common and often respond to dietary changes [AASLD], recent use of certain medications or supplements [AASLD], higher alcohol intake than usual [AASLD]
- foodHubSlug: null
- lifestyleNote: null (alcohol is the key factor — too sensitive for a lifestyle note without clinical context)

`normal-creatinine-low-egfr`:
- comfortNote: "Seeing a normal creatinine but a lower eGFR can be confusing. This combination is not uncommon, especially as we age, and often reflects how the calculation accounts for age and body size."
- commonCauses: normal variation based on age, sex and body composition [KDIGO], muscle mass being lower than the calculation assumes [KDIGO]
- foodHubSlug: null
- lifestyleNote: "Staying well-hydrated supports kidney function. Your doctor is the right person to advise on any specific steps."
- lifestyleSource: KDIGO

**TESTS:**
*Positive:* all 20 PatternPage objects have comfortNote and
commonCauses; foodHubSlug present where relevant.
*Negative:* no T2 violation in any comfortNote or commonCauses
string; no prescriptive language ("take iron", "stop eating");
no serious condition named in commonCauses; verify:content 0/0.
*Edge:* a patternPage with foodHubSlug null renders without a
food card; lifestyleNote null renders without a lifestyle section.

Commit: `"task-1: PatternPage — comfort note, common causes, food, lifestyle"`

---

## TASK 2 — Rewrite the pattern page UI with patient-first structure

**The current pattern page structure is clinical.** Rewrite
`app/patterns/[slug]/page.tsx` so the structure is:

```
1. comfortNote (first, prominent, calm)
2. "What this combination means" (whyTogether, cited)
3. "Common reasons for this pattern" (commonCauses — benign first)
4. "What doctors look at" (parameters + nextTests)
5. Food hub card (FoodSummaryCard, if foodHubSlug exists)
6. Lifestyle note (if lifestyleNote exists)
7. "What this cannot determine" (cannotDetermine)
8. FAQs (patient-perspective — rewritten in Task 3)
9. RelatedContent (links to parameter pages, panel, condition)
```

**2.1 Render comfortNote** — at the very top, before any clinical
content. Styled distinctly — slightly larger text, calm background,
no warning colours. This is the emotional landing.

**2.2 Render commonCauses** — as a plain list, each with its
citation. Label: "Common reasons doctors see this pattern." Never
"possible diagnoses." Each item ends with its source.

**2.3 Render FoodSummaryCard** — only when foodHubSlug is set.
Use the existing `foodSummaryForParameter` approach — get the hub
and top food rows and pass to FoodSummaryCard. The label should
be: "Foods that support this area of health" — not "treatment."

**2.4 Render lifestyleNote** — only when set. In a distinct section
with a movement/activity icon. Label: "Lifestyle factors worth
knowing." Cite the source inline.

**2.5 Keep cannotDetermine** — this is important for trust. Move
it to after the food and lifestyle sections so it doesn't lead
with limitation.

**TESTS:**
*Positive:* comfortNote renders first on the page `toBeVisible()`;
commonCauses list renders with citations; FoodSummaryCard renders
when foodHubSlug set; lifestyle section renders when lifestyleNote
set.
*Negative:* no food card when foodHubSlug null; no lifestyle
section when lifestyleNote null; no T2 violation; no broken links.
*Edge:* page renders at 390px without overflow; comfortNote wraps
cleanly on small screens.

Commit: `"task-2: pattern page — patient-first structure and UI"`

---

## TASK 3 — Rewrite pattern page FAQs as patient-perspective questions

**The current FAQs are number-centric and clinical.** Rewrite all
FAQs across all 20 pattern pages so they reflect what a worried
patient actually wants to know.

**The principle:** start from the patient's experience, not from
the data. The question should be something a person would actually
say to their doctor or search on Google.

**Bad (number-centric):**
"My haemoglobin is 10.4 g/dL and my MCV is 72 fL — could these be related?"

**Good (experience-centric):**
"I've been feeling tired — could my blood results explain why?"
"Is this something I need to treat right away, or can we monitor it?"
"Could my diet be causing this?"
"Will this get better on its own, or does it need treatment?"
"Should my family members get tested too?"

**For each of the 20 patterns, rewrite the FAQs to include at
least these 4 question types:**

1. **"Should I be worried?"** — always the first FAQ. The answer
   normalises the pattern, lists common benign causes briefly,
   and says the doctor will determine the cause.

2. **"What does this mean for my daily life?"** — practical,
   lived-experience question. Answer: usually no immediate
   restrictions, but worth discussing with your doctor what to
   watch for in the meantime.

3. **"Could my diet/lifestyle be a factor?"** — only where
   evidence exists (iron, lipids, blood sugar, vitamin D).
   For thyroid and kidney patterns: honest that lifestyle has
   less direct impact.

4. **"What happens next?"** — what the doctor will likely do,
   referencing nextTests. Framed as "your doctor may want to
   check..." Never prescriptive.

**Additional question types for specific patterns:**

For anaemia patterns: "Should I take iron supplements on my own?"
(Answer: not without knowing the cause — self-supplementing before
knowing why can mask the problem)

For thyroid patterns: "I feel completely fine — is that normal?"
(Answer: yes, many people with this pattern feel well, especially
with subclinical changes)

For metabolic patterns: "Is this reversible?" (Answer: this
pattern often responds to lifestyle changes, your doctor can
discuss specific steps)

**Rules for all rewritten FAQs:**
- Question in first person ("I", "my", "should I")
- Answer under 50 words
- No number in the question (the user doesn't know their number
  means something — they know they feel a way)
- No T2 violation in any answer
- No prescriptive advice ("take X", "stop Y")
- Cite source where a specific claim is made

**TESTS:**
*Positive:* FAQ 1 on low-hemoglobin-low-mcv is "Should I be
worried?" and the answer mentions common causes; no FAQ contains
a bare number.
*Negative:* no T2 violation; no prescriptive answer; no FAQ
question contains "g/dL" or "fL" or any unit.
*Edge:* 4+ FAQs on every pattern page; all render at 390px.

Commit: `"task-3: pattern page FAQs — patient-perspective questions"`

---

## TASK 4 — Add worry triage signal to the summary

**The most asked question nobody answers:** "Should I be worried?"

**Add to `ReportSummary` interface:**
```typescript
/**
 * Calm triage signal — one of three states based on flag severity.
 * Never red, never alarming. Computed deterministically from flags.
 */
triageLevel: "all-clear" | "routine" | "timely";
triageText: string;
```

**Three states — computed from existing flag data:**

`all-clear` — zero flagged parameters (or all borderline):
triageText: "All results with a reference range are within your
lab's ranges. Worth keeping for your next routine check-up."

`routine` — 1+ flagged (but none critical_high or critical_low):
triageText: "Some results are worth mentioning at your next
routine appointment. There is no need to rush."

`timely` — any critical_high or critical_low present:
triageText: "One or more results are significantly outside your
lab's range. Consider contacting your doctor this week rather
than waiting for your next routine appointment."

**CRITICAL RULES for the triage signal:**
- Never use the word "urgent", "danger", "serious", "alarming"
- Never say "you have" anything
- Never use red colour — use the design system's calm palette
- The `timely` state uses amber/warning at most, never red
- This is a nudge toward a conversation, never a medical alert
- Run through synthesis-safety.ts before shipping

**Render in `ReportSummary.tsx`** — at the very top, before the
opener count. Small, calm, unobtrusive. An icon (calendar for
routine, clock for timely, check for all-clear) and one sentence.

**TESTS:**
*Positive:* "routine" state renders when 2 flagged, none critical;
"all-clear" when zero flagged; "timely" when any critical flag.
*Negative:* no red colour; no T2 violation; no word "urgent" or
"danger"; no diagnosis; synthesis-safety passes.
*Edge:* a report with only borderline flags → "routine" not
"timely"; a report with 1 critical and 10 normal → "timely";
`page.reload()` — triage signal still renders.

Commit: `"task-4: worry triage signal on report summary"`

---

## TASK 5 — Borderline context on parameter cards

**The gap:** a borderline result feels alarming to a user who
doesn't know reference ranges include 95% of healthy people.

**Add to parameter cards** when `flag === "borderline_low"` or
`flag === "borderline_high"`:

A small, calm context note below the flag:
"Reference ranges are set to include 95% of healthy people — 1 in
20 people in good health will have a result just outside the range.
A borderline result is usually discussed at a routine appointment."

This is medically accurate and deeply calming. It must only appear
on borderline flags, never on high/critical flags.

**Source:** Clinical Laboratory Standards Institute (CLSI) EP28-A3c,
which defines reference intervals as covering 95% of a reference
population.

**TESTS:**
*Positive:* borderline context note renders on a borderline_low
or borderline_high parameter card.
*Negative:* note absent on high, critical_high, low, critical_low,
normal flags; no T2 violation; no diagnosis.
*Edge:* long borderline context wraps at 390px; renders in the
doctor PDF for borderline parameters.

Commit: `"task-5: borderline context note on parameter cards"`

---

## TASK 6 — Add lifestyleNote to parameter pages

**Add `lifestyleNote` and `lifestyleSource` to `ParameterPageContent`**
in `content/parameters/types.ts`:

```typescript
/**
 * Evidence-backed lifestyle note — 1-2 sentences on lifestyle
 * factors relevant to this parameter. Named source required.
 * Only set where strong evidence exists from a named body.
 * Never prescriptive. Never set for parameters where lifestyle
 * evidence is weak or complex (thyroid, kidney, most CBC).
 */
lifestyleNote?: string;
lifestyleSource?: CitationRef;
```

**Add to the facts JSON for these parameters only:**

- `ldl-cholesterol`: "Regular aerobic activity is cited by NCEP
  ATP III as one of the most effective lifestyle factors for LDL
  levels. Even 30 minutes of brisk walking on most days is
  considered meaningful."
- `hdl-cholesterol`: "Aerobic exercise is one of the few lifestyle
  factors with consistent evidence for raising HDL, according to
  NCEP ATP III."
- `triglycerides`: "Reducing refined carbohydrates and sugars, and
  increasing physical activity, are cited by NCEP ATP III as
  first-line lifestyle approaches for elevated triglycerides."
- `hba1c`: "Walking after meals is cited by the ADA as one of the
  most practical lifestyle approaches for blood sugar management."
- `fasting-glucose`: "The ADA cites 150 minutes of moderate
  aerobic activity per week as a meaningful lifestyle factor for
  blood sugar."
- `vitamin-d`: "Spending 15-20 minutes in midday sunlight on
  most days, with arms and legs exposed, is cited by ICMR as
  supporting vitamin D levels. This is especially relevant in
  India where deficiency is common despite abundant sunshine."
- `uric-acid`: "Staying well-hydrated is consistently cited as
  supporting healthy uric acid levels. Reducing red meat and
  alcohol intake is also cited by relevant guidelines."
- `non-hdl-cholesterol`: "Same as LDL — aerobic exercise cited
  by NCEP ATP III."

**Render on the parameter page** — below the food hub card, above
the FAQ. Label: "Lifestyle factors." Only show when set.

**TESTS:**
*Positive:* lifestyle section renders on the LDL page; cites
NCEP ATP III.
*Negative:* no lifestyle section on haemoglobin, TSH, creatinine
(not set for these); no prescriptive language; no T2 violation.
*Edge:* renders at 390px; absent when null.

Commit: `"task-6: lifestyleNote on parameter pages — 8 parameters"`

---

## TASK 7 — Link pattern pages from summary Part B

**The gap:** Part B in the summary names the pattern but doesn't
link to the pattern page. The user has no way to learn more.

**Update `PartBStatement` interface in `lib/results/synthesis.ts`:**
```typescript
/** The /patterns/[slug] page for this rule, if one exists. */
patternPageSlug?: string;
```

**In `buildSynthesisPartB()`:** for each rule that fires, check
if a pattern page exists with the same slug as the rule's id
or a matching slug. If yes, populate `patternPageSlug`.

**In `ReportSummary.tsx`:** render each Part B statement with a
"Learn more →" link to the pattern page when `patternPageSlug`
is set.

**TESTS:**
*Positive:* Part B statement for b12-mcv rule includes a link to
`/patterns/low-hemoglobin-high-mcv`; link resolves 200.
*Negative:* no link when no matching pattern page exists; the
link text is not the pattern name (avoid sounding diagnostic).
*Edge:* link is keyboard-reachable; renders at 390px.

Commit: `"task-7: link pattern pages from summary Part B"`

---

## TASK 8 — Upgrade doctor questions to patient perspective

**The gap:** current questions contain the user's actual numbers
("My haemoglobin is 10.4 g/dL...") which means nothing to the
patient and often confuses the doctor too.

**The fix:** the question should lead with the patient's experience
or concern, and let the doctor bring in the numbers.

**Rewrite the question builder in `lib/questions/generate.ts`
(or wherever questions are assembled):**

For combination rules, generate questions in this format:

Instead of:
"My haemoglobin is 10.4 g/dL and my MCV is 72 fL — could these
be related, and what would you suggest?"

Generate:
"Two of my results came back flagged together — my red cell count
and red cell size. Could these be connected, and is there
something I should look into?"

The principle: name what the parameter measures in plain language,
not the number. Reference the number only when it adds genuine
context (e.g. "significantly above" vs "just slightly above").

**Four question templates for combination rules:**

1. **Connection question:** "Two of my results came back flagged
   together — [plain description]. Could these be connected?"

2. **Next-steps question:** "What would the next step usually be
   when [plain description of the pattern] shows up together?"

3. **Lifestyle question:** "Is there anything I could try in terms
   of diet or activity that might help with [plain description]?"
   (Only generated when the pattern has a lifestyleNote or
   foodHubSlug)

4. **Timeline question:** "Is this the kind of thing that changes
   quickly, or is it usually slow-moving?"

**For individual flagged parameters, update the question format:**

Instead of: "My ferritin is 8 ng/mL — should I be concerned?"

Generate: "My iron store result came back low — what does that
usually mean, and should I be doing anything about it?"

**Run synthesis-safety on every new question template.**

**TESTS:**
*Positive:* the first question for a combination rule doesn't
contain "g/dL" or "fL" or any unit; it describes the parameters
in plain language.
*Negative:* no prescriptive question ("should I take iron?"); no
T2 violation; no drug name; no dose.
*Edge:* a report with 10 flagged parameters generates at most
the top 6 questions; questions are grouped by bucket correctly.

Commit: `"task-8: patient-perspective doctor questions"`

---

## TASK 9 — Backlog: document future builds in PROJECT_CONTEXT

Add to PROJECT_CONTEXT.md under a "Future sessions" section:

**Appointment preparation guide** — a dedicated screen/page that
aggregates: what to bring, what to tell the doctor upfront, the
top questions from this report, what the doctor will likely do
next. Patient-facing, not doctor-facing.

**Medication and supplement interference** — a `medicationNote`
field on parameter pages listing common medications/supplements
that affect this test. Biotin → TSH, metformin → B12, NSAIDs →
creatinine, exercise → ALT, dehydration → creatinine.

**Progress tracker** — when a user has 3+ reports, show a
timeline with plain-language interpretation of the trend. "Your
HbA1c has dropped from 7.2 to 6.8 over six months — a meaningful
improvement at this pace."

**Family context notes** — a `familyNote` field suggesting whether
family members should consider testing for this parameter.

**Time context** — a `timeContext` field: "Iron stores typically
take several months to rebuild even with treatment [BSH]."

**Pattern pages in Hindi and Spanish** — the top 10 patterns
in Hindi first, then Spanish. Native writing via Gemini.

**Language preference** — localStorage-based language preference.
User picks once, remembered. Banner on parameter pages: "View in
Telugu →". One click to switch.

Commit: `"task-9: future session backlog in PROJECT_CONTEXT"`

---

## TASK 10 — Full validation and deploy

**10.0 — Playwright journey (`e2e/session3.spec.ts`)**

pageerror AND console-error from step 1. Both viewports.

*Part 1 — Pattern page patient-first experience:*
1. Navigate to `/patterns/low-hemoglobin-low-mcv`
2. Assert comfortNote `toBeVisible()` as the first text element
3. Assert commonCauses list `toBeVisible()` with at least 2 items
4. Assert FoodSummaryCard `toBeVisible()` (iron-rich-foods hub)
5. Assert cannotDetermine section `toBeVisible()`
6. Assert FAQ 1 question does not contain "g/dL" or "fL"
7. Assert FAQ 1 question starts with "I" or "Should" or "Is"
8. `page.reload()` — assert page renders
9. Navigate to `/patterns/high-tsh-normal-ft4`
10. Assert comfortNote `toBeVisible()`
11. Assert NO food card (no foodHubSlug for this pattern)
12. Assert NO lifestyle section (thyroid — not set)
13. Zero pageerrors on both pattern pages

*Part 2 — Summary triage signal:*
14. Sign in as Pro, upload MedPlus fixture
15. Assert triage signal `toBeVisible()` at top of summary
16. Assert triage text contains "routine" or "timely" or "all-clear"
17. Assert no red colour on the triage signal
18. Assert Part B statement has a "Learn more →" link
19. Click the link — assert navigation to a /patterns/ page
20. `page.reload()` — assert summary and triage render

*Part 3 — Borderline context:*
21. Find a parameter with a borderline flag on the results page
22. Assert the borderline context note `toBeVisible()`
23. Assert a high/critical flag does NOT show the borderline note

*Part 4 — Lifestyle and food on parameter pages:*
24. Navigate to `/parameters/ldl-cholesterol`
25. Assert lifestyle section `toBeVisible()` with NCEP ATP III
26. Navigate to `/parameters/hemoglobin`
27. Assert NO lifestyle section (not set for haemoglobin)
28. Assert food hub card `toBeVisible()` (iron-rich-foods)

*Part 5 — Questions patient-perspective:*
29. Upload the MedPlus fixture, open the questions tab
30. Assert the first combination question does NOT contain "g/dL"
31. Assert the question describes parameters in plain language
32. `page.reload()` — assert questions still render

*Part 6 — Doctor PDF regression:*
33. Download the doctor PDF from the results page
34. Assert `waitForEvent('download')` fires, file starts `%PDF`
35. Assert the PDF contains the triage text (all-clear/routine/timely)
36. Assert the PDF contains at least one patient-perspective question
    (assert it does NOT contain "g/dL" or "fL" in the questions section)

*Part 7 — Meera cross-surface check:*
37. Open Ask Meera on the results page
38. Ask "Should I be worried about my results?"
39. Assert Meera does NOT state a diagnosis
40. Assert Meera references the actual report — not generic advice
41. Assert Meera's response aligns with the triage signal
    (if triage is "routine", Meera should not sound alarming)
42. Ask "What foods might help with my iron levels?"
43. Assert Meera mentions iron-rich foods or references the food section
44. Assert Meera does NOT prescribe supplements

*Part 8 — Dashboard and comparison regression:*
45. Navigate to `/dashboard` — assert `toBeVisible()`, no crash
46. Navigate to `/annual-review` — assert renders correctly
47. If two reports exist, navigate to compare view
48. Assert comparison still shows changeClass tags from Session 1
49. `page.reload()` on compare — assert renders

*Part 9 — Visual inspection (screenshots):*
50. Screenshot `/patterns/low-hemoglobin-low-mcv` at 390px
    — inspect: comfortNote is first, no overflow, food card visible
51. Screenshot `/patterns/high-tsh-normal-ft4` at 390px
    — inspect: no food card, no lifestyle section, clean layout
52. Screenshot the summary triage signal at 390px
    — inspect: no red colour, calm appearance, readable
53. Screenshot the borderline context note at 390px
    — inspect: subtle, informational, not alarming

*Part 10 — Iterate all pattern page links:*
54. Navigate to the summary Part B section
55. **Iterate all Part B statements with `.all()`**
56. Assert each that has a patternPageSlug has a visible link
57. Click the first link — assert 200, comfortNote visible

*Part 11 — Language page regression:*
58. Navigate to `/hi/parameters/hemoglobin`
59. Assert the Hindi page still renders — no regression from new fields
60. Navigate to `/ar/parameters/hemoglobin`
61. Assert `dir="rtl"` still present — RTL not broken

*Part 12 — Free user and signed out:*
62. Sign out, sign in as **free** fixture
63. Upload the MedPlus fixture
64. Assert triage signal `toBeVisible()` for free users
65. Assert free users see comfortNote on pattern pages
66. Sign out completely
67. Navigate to `/patterns/low-hemoglobin-low-mcv` directly
68. Assert fully readable, comfortNote `toBeVisible()`
69. Navigate to `/parameters/ldl-cholesterol`
70. Assert lifestyle section `toBeVisible()` when signed out

71. Zero console errors, zero pageerrors across all steps

**10.1 — Safety check:**
Run synthesis-safety on every new string in the triage signal,
comfortNote, commonCauses, and question templates. Assert zero
T2 violations.

**10.2 — Gates:**
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run build
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt public/search-index.json
git push origin develop
```

**Regression matrix:**

| Check | Result |
|---|---|
| comfortNote first on all 20 pattern pages | |
| commonCauses renders, benign causes only | |
| FoodSummaryCard on iron/lipid/vitamin patterns | |
| lifestyleNote on LDL, HDL, triglycerides, HbA1c, VitD | |
| Triage signal: all-clear / routine / timely | |
| Triage signal: no red, no "urgent", no T2 | |
| Borderline context on borderline flags only | |
| Part B links to pattern pages | |
| FAQ questions contain no units (g/dL, fL etc) | |
| Questions describe experience not numbers | |
| Zero synthesis-safety violations | |
| verify:pii 22/22 + canary | |
| verify:content 0/0 | |
| verify:seo 100% | |
| Playwright journey passes at 390px | |
| Playwright journey passes at 1280px | |
| Free user: triage signal visible | |
| Signed-out: pattern pages readable | |
| Doctor PDF: triage text present | |
| Doctor PDF: questions contain no units | |
| Meera: does not diagnose, aligns with triage | |
| Meera: mentions food for iron pattern | |
| Dashboard renders, no crash | |
| Comparison: changeClass tags still present | |
| Screenshots: comfortNote first, no overflow | |
| Screenshots: no red on triage signal | |
| Part B links iterated with .all() | |
| Hindi page renders — no regression | |
| Arabic RTL not broken | |

Update PROJECT_CONTEXT.md. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not cross the T2 line on any string
- Must not list serious conditions in commonCauses
- Must not add lifestyleNote to thyroid or kidney parameters
- Must not use red colour on the triage signal
- Must not put numbers (g/dL, fL) in doctor questions
- Must not say "take X supplement" or prescribe anything
- Must not skip synthesis-safety check on new strings
- Must not block on one failure — five attempts then log and move on
- Must not skip the Playwright journey — all 71 steps
- Must not skip screenshots — visual inspection is mandatory
- Must not skip Meera cross-surface check
- Must not skip dashboard and comparison regression
