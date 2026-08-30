# ReadMyReport — Results & Comparison Fixes, Age/Sex Context, Then Cancer Markers

## HOW TO USE
Read this file completely before doing anything. Execute PART A
(phases 0–8) then PART B (phases 9–14) sequentially. Commit after
every numbered milestone. Do not ask for approval.

**This is a long session.** The founder is away for several hours and
has asked for it to run unattended. Work carefully rather than
quickly — a phase reported as done but actually broken costs more time
than a phase done slowly.

---

## STRUCTURE AND WHY THIS ORDER

**PART A — nine fixes to the results and comparison pages**, all
found by the founder testing the live product after the redesign.
These come first because PART B's final verification checks that
tumour markers render correctly *within* these pages — verifying
against a layout that is about to change would mean doing it twice.

**PART B — the 21 tumour marker content pages**, which were written
as a separate prompt and are folded in here.

---

## THE NINE FINDINGS — QUOTED AS REPORTED

The founder tested `/dashboard/compare` and a results page after the
redesign shipped and found:

1. **"Explanation is given before the values. I feel the parameter
   name and value should be before the explanation."** — On both the
   comparison table and the change summary, the explanation arrives
   before the reader knows what it is explaining.

2. **Ranges are missing from the comparison entirely.** The founder's
   proposal, which is correct: *"if the reports are from the same lab,
   then we can do another column for the range for each parameter. If
   the reports are from different labs, then we can display the range
   below each parameter value instead of a separate column."*

3. The doctor PDF downloads correctly. **No action — confirm it still
   works after Part A's changes.**

4. **"'Doctor visit summary — KAMLESH DIXIT' — I think this summary is
   incorrect because it is not the doctor visit summary. It's
   questions that a person can ask a doctor."** The name describes the
   wrong thing.

5. Same ordering problem as (1), on the results page.

6. **"2 About retesting sections."** A duplicate is rendering.

7. **"Too many questions for the doctor and too basic questions. They
   are just like reading the reports. Some questions are simply asking
   for the explanations."**

8. **"We should capture gender and age as well and ask questions
   accordingly."** Refined in discussion: *"no need to collect this
   info. Pick it from the report directly as it will be part of almost
   all reports. In case it is missing, then skip it."*

9. **"Lab is incorrectly captured as 'Lab: MDx Joints & Bones
   Wellness'."** That is a package or panel name printed on the
   report, not the laboratory.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, the plain-language standard S1–S8, the
Content V2 citation standard, the REDESIGN decisions (128–135) and
lessons (55–58), and `REDESIGN_REPORT.md`. Then read:
`components/ParameterCard.tsx`, `components/ValueLine.tsx`,
`app/(app)/results/[id]/page.tsx`, `app/(app)/dashboard/compare/page.tsx`,
`lib/results/build.ts`, `lib/results/summary.ts`,
`lib/results/synthesis.ts`, `lib/questions/generate.ts`,
`lib/questions/combinations.ts`, `prompts/analysis-v3.ts` (or the
current version), `lib/ai/validate.ts`,
`supabase/functions/_shared/report-meta.ts` (lab name extraction),
`supabase/functions/_shared/vision-extract.ts`,
`lib/pipeline/pii-strip.ts` (**READ ONLY — frozen**),
`app/api/reports/[id]/doctor-summary/route.ts`,
`content/parameters/types.ts`, `content/parameters/data.ts`,
`lib/publish.ts`, `scripts/verify-content.ts`, `scripts/verify-seo.ts`,
`locales/en.json`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause, fix the cause, rerun that gate.
Repeat until green. After five genuine attempts on one failure, log it
precisely in `PROJECT_CONTEXT.md` Open items (file, test name, exact
error, what was tried, why it could not be fixed) and continue. Do not
abandon a phase before five attempts, and do not spend more than five
on one failure. **Never delete a failing test. Never weaken an
assertion. Never skip a test. Never change an expected value to match
wrong output. Never comment out a check to make a build pass.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
This session **calls** `pii-strip.ts` with age band and sex; it must
not modify it. `verify:pii` must stay 22/22 + canary.

**Tailwind v4** — tokens in `app/globals.css` under `@theme`. Never
create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, status = colour + icon + text,
**red ONLY for critical medical values**, mobile-first, 44px touch
targets, no horizontal scroll at 390px.

---

## ⛔ SAFETY RULES (absolute)

**S1. A critical value is never collapsed, tabbed, gated, blurred, or
wrapped in an error boundary.** It renders first, expanded, visible to
free users.

**S2. The AI never decides a flag.** Flags come from the frozen
`flagging.ts` against the lab's printed range.

**S3. Age and sex reach the AI only as an age BAND and sex**, never a
date of birth or exact age, via the frozen allowlist. See Phase 4.

**S4. No diagnosis, no medication names, no doses, no prediction about
what will happen to the reader, no claim about what doctors think.**

**S5. Data is never blurred** — values, units, ranges, flags and
one-liners are always visible including to free users. Only
interpretation is gated.

---

## 🧪 TESTING STANDARD — THE PERMANENT RULE

**The visibility-not-presence standard (lessons 55–58) applies in
full.** It exists because earlier sessions reported fixes that had not
actually shipped — a session claimed in-range explanations were fixed
while MCV showed nothing, and claimed the doctor PDF worked while it
was erroring in production.

**Every Playwright assertion must be one of:**

1. **`toBeVisible()`**, never `toBeAttached()` or a bare query. An
   element inside a collapsed accordion, a `display: none` parent, or
   clipped by `overflow: hidden` is present and invisible.
2. **A specific expected string.** Assert the actual text a reader
   would see, not that "an element exists in this slot."
3. **A real interaction outcome.** Click the accordion and assert
   content becomes visible. Click download and assert a download event
   fires.
4. **Zero console errors and zero pageerrors**, asserted explicitly.
5. **Both viewports: 390×844 and 1280×800.**
6. **Both plan states** where gating applies.

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

---

### 🎯 THE PLAYWRIGHT SPECS MUST MIMIC THE FOUNDER'S MANUAL TESTING

**This is the requirement that previous sessions failed.** Every bug
in this session's list was found by the founder using the product, not
by the test suite — after sessions reported those areas as verified.
The tests were checking the wrong things.

**A mandatory end-to-end journey spec** (`e2e/fixes2-journey.spec.ts`)
must exist, run at **390×844 and 1280×800**, and follow the path a
real person takes. Not isolated component checks — the actual journey:

1. **Sign in** as a pro/unlimited fixture
2. **Navigate to the dashboard by clicking**, not by URL
3. **Open a report by clicking its card**
4. On the results page, assert **by iterating every parameter card**
   (not sampling) that each shows: a visible value, a visible
   `ValueLine`, and **visible explanation text**
5. Assert `toHaveCount(1)` on "About retesting" — an **exact count**,
   not `>0`
6. **Click each tab** and assert its panel content becomes visible
7. **Click a collapsed in-range group** and assert the card inside
   becomes visible **including its one-liner**
8. **Click the doctor-sheet download** and assert
   `page.waitForEvent('download')` fires and the file is non-empty
9. **Navigate to `/dashboard/compare` by clicking**
10. Assert parameter name and value render **above** the explanation
    (compare bounding boxes, not DOM presence)
11. Assert ranges are visible in the correct form for the fixture's
    lab configuration
12. **Reload the page** (`page.reload()`) and assert it renders
    correctly on a cold load, still signed in — this is the exact
    scenario that produced the client-side crash
13. Assert **zero console errors and zero pageerrors** across the
    entire journey, collected from the start

**A second journey as a free user**, asserting the gating line holds:
values, ranges, flags and one-liners all visible; only interpretation
locked; a critical value never hidden.

**A third journey covering upload** (`e2e/fixes2-upload.spec.ts`):
sign in, go to `/upload` by clicking, upload a fixture PDF, assert the
processing screen appears **and never an error state**, wait for
completion, assert the results page renders. This is the flow the
founder walks every time and it has never had an end-to-end spec.

**Rules for these specs:**
- Collect console errors from page load, assert empty at the end
- Use `toHaveCount(n)` for anything that should appear an exact number
  of times
- Iterate collections with `.all()` and assert on **every** item,
  never `.first()` or a sample
- Compare bounding boxes where visual order matters
- Any step that a human would perform with a click must be a click in
  the spec, not a `goto`

**If a spec cannot cover something a human must still check, say so
explicitly in the report** rather than leaving the founder to discover
it.

**Part 3 — verifiers, every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest suite, `e2e/site-coverage.spec.ts` 0 orphans,
`e2e/mobile-density.spec.ts` within budget.

**Fixture creation.** Reuse `tests/fixtures/plans.ts` for plan states.
Add fixtures for: a report with mixed flags (the founder's real shape
— Hemoglobin borderline-low, RBC low, MCV normal, Platelet normal); two
reports from the **same** lab; two reports from **different** labs; a
report with `Age/Sex` present; a report with it absent; a report with a
`critical_high` value. **Never use the founder's own account.**

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, REDESIGN commits present. **If a session is running,
STOP.**

`prompts/DOCGATE.md` is also queued and must not run concurrently.

---

## 🔄 ROLLBACK

```bash
git tag pre-fixes2 && git push origin pre-fixes2
```
Revert:
```bash
git reset --hard pre-fixes2
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
```

**Abandon triggers** — revert after five genuine attempts if:
- `verify:pii` drops below 22/22
- A critical value can be hidden by any change here
- Age or sex reaches the AI as anything other than a band
- Any tumour marker in Part B cannot be written to its standard —
  **that marker stays gated rather than shipping weak**

---

# PART A — THE NINE FIXES

## PHASE 0 — PRE-FLIGHT AND HONEST BASELINE

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read. Run and paste:
```bash
grep -rln "questionGroups\|about_retesting\|labName\|lab_name\|ageBand\|patient_name" \
  app/ lib/ components/ supabase/ --include="*.ts" --include="*.tsx" \
  2>/dev/null | sort
```
State for each: verified-unchanged / needs-update / needs-new-test.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. The 3 live-DB failures in
`tests/batch2-phase1.test.ts` are pre-existing (lesson #35).

**0.4 Reproduce each finding before fixing it.** For findings 1, 5, 6,
7 and 9, establish factually what is happening now:
- Where does the explanation currently render relative to the value?
- How many "About retesting" sections render, and why?
- How many questions are generated for the founder's report shape?
- What text is `lab_name` currently extracting, and from where?

**Paste the findings.** A fix without a reproduced cause is a guess.

**0.5** Tag: `git tag pre-fixes2 && git push origin pre-fixes2`

Commit: "fixes2: pre-flight baseline and reproduction".

---

## PHASE 1 — ORDERING: VALUE BEFORE EXPLANATION (findings 1, 5)

**1.1** The reader needs the anchor first — *what am I looking at, and
what is the number?* — then the elaboration. Currently the explanation
arrives before the reader knows what it explains.

Fix the order in **both** places:
- **The comparison table** (`/dashboard/compare`): parameter name and
  unit, then the value, then the one-liner explanation
- **The change summary** on the same page: the parameter and its
  change first, then what the parameter does

Worked example of the target for the change summary:
> "Your Hemoglobin fell from 15.1 to 11.4 gm/dL. Haemoglobin is what
> carries oxygen from your lungs to the rest of your body."

Currently it is the reverse.

**1.2** Confirm `ParameterCard` on the results page already orders
correctly (name, value, ValueLine, then explanation). If it does not,
fix it there too.

**PHASE 1 TESTS** (`tests/fixes2-ordering.test.ts`):

Positive: in the comparison table, the parameter name precedes the
explanation in DOM order; in the change summary, the value change
precedes the explanation; `ParameterCard` orders correctly.

Negative: no rendered surface places an explanation before the value
it describes (assert DOM ordering, not just presence, across every
component that renders both).

Edge: a parameter with no explanation available renders the value
alone without a gap or empty element; a very long explanation does not
push the value out of view at 390px.

**PHASE 1 PLAYWRIGHT** at 390×844 and 1280×800: on `/dashboard/compare`
with a two-report fixture, assert the parameter name's bounding box is
**above** the explanation's; assert both are `toBeVisible()`; zero
console errors; no horizontal scroll.

Gate: 3-part standard. Commit: "fix: value before explanation on
comparison and results".

---

## PHASE 2 — RANGES IN THE COMPARISON (finding 2)

**2.1** The founder's design, which is correct and should be built as
specified:

- **All reports from the same lab** → one range column beside the
  parameter name, because it genuinely applies to every value in the
  row
- **Reports from different labs** → the range renders **below each
  value**, in its own cell, because showing a single range would
  falsely imply it applies to all three

**2.2 Determining "same lab".** Compare `lab_name` across the reports
being shown. **If `lab_name` is null for any report, treat it as
"different" and use the per-cell form** — this is the honest default,
since we cannot assert two reports share a range when we do not know
where one came from. Note that finding 9 means lab extraction is
currently unreliable, so this default matters.

**2.3** A stricter check, if achievable cheaply: even within the same
lab, compare the actual `ref_low`/`ref_high` values per parameter. If
they differ between reports for the same parameter, use the per-cell
form for that row regardless of lab name. **Ranges do change.**

**2.4** Consider a compact `ValueLine` per cell rather than text —
evaluate whether it reads well at 390px in a three-column table. If it
does not, plain text is acceptable. State which was chosen and why.

**PHASE 2 TESTS** (`tests/fixes2-compare-ranges.test.ts`):

Positive: two reports from the same lab with identical ranges render a
single range column; two reports from different labs render the range
under each value; the range values match the stored `ref_low`/
`ref_high` exactly.

Negative — critical: a null `lab_name` on any report does NOT produce
a shared range column (assert the per-cell form is used); two reports
from the same lab with *different* stored ranges for a parameter do
not share a column for that row; no range is displayed that was not
printed on that specific report.

Edge: a parameter present in one report and absent from another
renders `—` without a range; a parameter with no range at all
(`ref_low` and `ref_high` both null) renders the honest no-range note,
not a blank or a zero; three reports with three different labs render
correctly.

**PHASE 2 PLAYWRIGHT** at both viewports: with the same-lab fixture,
the range column is `toBeVisible()`; with the different-lab fixture,
per-value ranges are visible; the table scrolls within its container
at 390px without the page scrolling horizontally; zero console errors.

Gate: 3-part standard. Commit: "feat: reference ranges in the
comparison, per-lab-aware".

---

## PHASE 3 — DUPLICATE SECTION AND PDF NAMING (findings 4, 6)

**3.1 The duplicate.** Two "About retesting" sections render. Find the
cause — likely the question groups rendering both inline and in the
tab introduced by REDESIGN, or the same group appearing twice in the
generated data. **Diagnose before fixing**; the correct fix differs
depending on which.

**3.2 The PDF name.** *"Doctor visit summary"* describes the wrong
artefact — it is not a summary of a visit, it is a sheet you take
**into** one. Rename throughout: the button label, the tab label, the
PDF's own heading, and the downloaded filename.

Suggested: **"For your doctor"** or **"Notes for your appointment"**.
Choose one, use it consistently everywhere, and state the choice.

**3.3** Check the same wording is not duplicated elsewhere with a
different label — the button, tab, heading and filename must agree.

**PHASE 3 TESTS** (`tests/fixes2-duplicate-naming.test.ts`):

Positive: exactly one "About retesting" section renders (assert a
count of 1, not `>0`); the new PDF name appears on the button, the tab,
the document heading and the filename.

Negative: the old "Doctor visit summary" string does not appear
anywhere in the codebase or rendered output (assert by grep and by
rendered text); no question group renders more than once.

Edge: a report with no retesting questions renders no section rather
than an empty heading; a report with many question groups renders each
exactly once.

**PHASE 3 PLAYWRIGHT** at both viewports: count "About retesting"
occurrences in the visible page — must be exactly 1; the download
button shows the new label and **a real download event fires** on
click.

Gate: 3-part standard. Commit: "fix: duplicate retesting section and
correct the doctor-sheet naming".

---

## PHASE 4 — AGE AND SEX FROM THE REPORT (finding 8)

**4.1 Check whether this is already extracted before building
anything.** The OCR output from a real Medplus report showed
`Age/Sex = 46 years / Male` as a detected form field. Determine
whether it is currently captured and discarded, or never captured.
**State which — this changes the size of the work substantially.**

**4.2** Extract age and sex from **both** paths:
- PDF: extend `supabase/functions/_shared/report-meta.ts`, which
  already extracts report date and lab name from text
- Image: the vision extraction prompt already returns `patientName`;
  extend it to return age and sex as separate fields

Common Indian lab formats to handle: `Age/Sex: 46 years / Male`,
`Age: 46 Y  Sex: M`, `46Y/M`, `Age/Gender`.

**4.3 STORE AND USE AS A BAND, NEVER AN EXACT AGE.** The frozen
allowlist passes an age *band* and sex. Convert at extraction:
46 → a band such as `40-49`. **Store the band, not the exact age** —
there is no product need for the exact figure, and storing less is
consistent with the minimisation stance elsewhere.

Sex as reported (`Male`/`Female`/other as printed), stored alongside.

**4.4** Both are PII-adjacent. The band and sex reach the AI *because
the frozen allowlist permits them* — do not modify the allowlist, only
populate what it already accepts.

**4.5 Absent means skipped, not guessed.** A report without age or sex
produces questions without that context. It must never infer age from
a name, a parameter value, or anything else.

**4.6** New migration adding `age_band` and `sex` to `reports`,
nullable.

**PHASE 4 TESTS** (`tests/fixes2-agesex.test.ts`):

Positive: `Age/Sex: 46 years / Male` extracts to band `40-49` and sex
`Male`; the alternative formats listed in 4.2 all parse; the band and
sex are stored on the report row.

Negative — critical: the **exact age is never stored** (assert the
stored value is a band string, not a number); a report without age/sex
stores null for both and does not infer them; the exact age never
reaches the AI payload (assert against the outbound body); the frozen
`pii-strip.ts` is unmodified (assert via `git diff`).

Edge: an ambiguous format that cannot be parsed confidently stores
null rather than a wrong band; an age at a band boundary (40, 49) maps
correctly; a sex value not in the expected set is stored as printed
rather than coerced.

Gate: 3-part standard + `verify:pii` 22/22 + canary. Commit: "feat:
age band and sex extracted from the report, never collected".

---

## PHASE 5 — BETTER DOCTOR QUESTIONS (finding 7)

**5.1 The problem, precisely.** The founder: *"Too many questions and
too basic. They are just like reading the reports. Some questions are
simply asking for the explanations."*

He is right. A question like *"My Hemoglobin is 11.4, which is below
range — what does that mean for me specifically?"* is the reader
reading their own report back to the doctor. It uses consultation time
to ask something the app has already explained on the same page.

**5.2 What makes a question worth asking a doctor.** It should be
something the app **cannot** answer:
- Requires the doctor's knowledge of the patient's history
- Concerns what to do next, not what the number means
- Concerns whether and when to retest
- Concerns how results relate to each other clinically
- Concerns something age or sex specific (now available from Phase 4)

**5.3 Cut the volume.** State the current count for the founder's
report shape from Phase 0.4, then cap it. **Fewer, better questions.**
A doctor's appointment is short; twelve questions is not a list
someone can use. Aim for the most useful few per group, and state the
cap chosen.

**5.4 Use age and sex where present.** With band and sex available,
questions can be genuinely specific — but **only where clinically
citable**, following the same rule as everywhere else. Never invent a
relevance because age is known.

**5.5** Remove questions that ask for explanation of a value the page
already explains. That is now redundant by construction.

**PHASE 5 TESTS** (`tests/fixes2-questions.test.ts`):

Positive: questions are generated for a flagged parameter; the total
count is at or below the cap; a question uses age/sex context when
available and citable.

Negative — critical: no question asks what a value means when the page
already explains it (assert against a banned-pattern list including
"what does that mean", "can you explain"); no question names a
medication or a diagnosis; no question is generated that the app's own
content already answers; when age/sex are absent, no question implies
them.

Edge: a report with one flagged parameter generates a small sensible
set, not a padded one; an all-normal report generates questions about
maintenance/retesting rather than none at all — or none, if that is
the honest outcome; state which and why.

**PHASE 5 PLAYWRIGHT** at both viewports: the questions tab shows the
capped set; each question is `toBeVisible()`; zero console errors.

Gate: 3-part standard. Commit: "fix: fewer, genuinely useful doctor
questions using age and sex context".

---

## PHASE 6 — LAB NAME EXTRACTION (finding 9)

**6.1** `lab_name` extracted *"MDx Joints & Bones Wellness"* — a
package or panel name printed prominently on the report, not the
laboratory.

**6.2 Diagnose the cause.** Read `report-meta.ts`. Likely it takes the
most prominent heading near the top rather than looking for
lab-specific signals. Determine the actual logic before changing it.

**6.3 Fix using signals that identify a laboratory**, not prominence:
- Match against the known-labs list already in the code (MedPlus, SRL,
  Thyrocare, Metropolis, Dr Lal PathLabs, Apollo, Redcliffe, Agilus,
  Vijaya, Lucid, Tata 1mg)
- Look for accreditation markers near the name (NABL, CAP, ISO) which
  appear beside a laboratory's name, not a package name
- Look for words like Laboratory, Labs, Diagnostics, Pathology
- **Exclude** strings containing package/panel language — Wellness,
  Package, Profile, Checkup, Panel, Health Plan

**6.4 Return null rather than a wrong answer.** A missing lab name is
honest; a wrong one is worse, and Phase 2 depends on lab identity to
decide the range display. **Getting this wrong corrupts that too.**

**6.5** Note in the report how many existing reports have a likely
wrong `lab_name`. **Do not backfill** — the source files are deleted.

**PHASE 6 TESTS** (`tests/fixes2-labname.test.ts`):

Positive: a MedPlus report extracts "MedPlus"; a report with a known
lab name in the list extracts it; a lab name near an NABL marker is
found.

Negative — critical: *"MDx Joints & Bones Wellness"* is **not**
extracted as a lab name (assert this exact string is rejected — it is
the reported bug); no string containing Wellness, Package, Profile,
Checkup or Panel is returned; an unrecognisable report returns null,
not a best guess.

Edge: a report from a lab not in the known list but with "Diagnostics"
in the name is found; a report with two candidate strings picks the
one with accreditation context; a report with no lab name anywhere
returns null and the comparison falls back to per-cell ranges
(Phase 2.2).

Gate: 3-part standard. Commit: "fix: lab name extraction rejects
package names".

---

## PHASE 7 — PART A DOWNSTREAM SWEEP

**7.1** The doctor PDF (finding 3, working) must still work after
every Part A change — assert with a real download event.

**7.2** The PDF should reflect the new naming (Phase 3), the reordered
content (Phase 1), and the reduced questions (Phase 5).

**7.3** The results assistant must not contradict the changed question
set or ordering.

**7.4** Mobile density budgets — the comparison page gains a range
column or per-cell ranges. Verify it stays within budget at 390px.

**7.5** Confirm `content/parameters/data.ts` is unchanged in Part A
(assert via `git diff`) — Part B will modify it.

Gate: every row addressed + full regression. Commit: "fixes2: Part A
downstream sweep".

---

## PHASE 8 — PART A VERIFICATION AND DEPLOY

**8.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**8.2 Part A regression matrix:**

| Finding | Check | Result |
|---|---|---|
| 1, 5 | Value before explanation everywhere | |
| 2 | Ranges shown, per-lab-aware, null-lab safe | |
| 3 | PDF still downloads (real event) | |
| 4 | Renamed consistently, old string gone | |
| 6 | Exactly one retesting section | |
| 7 | Fewer questions, none redundant | |
| 8 | Age band (not exact age) and sex extracted | |
| 9 | Package names rejected as lab names | |
| — | Critical values still first, ungated | |
| — | verify:pii 22/22 + canary | |

**8.3** Deploy both halves — extraction changes live in the Edge
Function:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt
```
Verify the Edge Function version incremented:
```bash
npx supabase functions list --project-ref ayoqespnnkoqkxdahihv
```

Commit: "fixes2: Part A complete and deployed".

---

# PART B — TUMOUR MARKER PAGES

**Do not begin Part B until Part A is committed and deployed.** Part B
verifies markers render within the pages Part A just changed.

---

## WHY THIS PART EXISTS

Three tumour marker pages (PSA, Beta-hCG, Thyroglobulin) were built
earlier and gated to staging pending a reviewer who was never found.
The founder's decision:

> "Why can't we have cancer pages now? We already have other pages. We
> need to be careful, like for others, and create pages — only use
> citable info and provide that... we should not shy away from
> creating the content."

**The reasoning:** someone who gets a CA-125 result and searches for
it lands on a site listing worst-case outcomes with no context.
Silence is not neutral — it pushes a frightened person somewhere
worse.

**What makes this category different is not the rules — they are
identical. It is the reader's emotional state.** Phrasing that reads
as neutral in the abstract reads as confirmation to someone
frightened. The response is applying the existing rules with more
discipline, and leading every page with what the marker cannot tell
you.

---

## THE MARKER SET — 21 PAGES

| Group | Markers |
|---|---|
| Prostate | PSA (Total), Free PSA, Free:Total PSA ratio |
| Gynaecological | CA-125, HE4, ROMA score, Beta-hCG (as tumour marker) |
| Gastrointestinal | CEA, CA 19-9, AFP |
| Breast | CA 15-3, CA 27-29 |
| Thyroid | Thyroglobulin, Anti-Thyroglobulin antibody, Calcitonin |
| Haematological | LDH, Beta-2 Microglobulin, SPEP, Free Light Chains |
| Other | NSE, Chromogranin A, SCC antigen |

PSA, Beta-hCG and Thyroglobulin exist in staging and must be
**rewritten to this standard**, not merely ungated.

---

## ⛔ THE CATEGORY STANDARD — EXISTING RULES PLUS SIX

Every truth rule and the Content V2 citation standard apply unchanged.
These add what is specific to tumour markers.

**C1. EVERY PAGE LEADS WITH WHAT THE MARKER CANNOT TELL YOU.** Before
what it measures, before why it is ordered. Not a footer disclaimer —
the first substantive thing read, because it is the most reassuring
and most honest thing on the page.

Worked example, PSA:
> "PSA is not a test for cancer. It measures a protein made by the
> prostate, and many things other than cancer can raise it. A raised
> PSA does not mean cancer is present. A normal PSA does not rule it
> out. Your doctor uses it alongside other information [AUA, 2023]."

**C2. BENIGN CAUSES BEFORE SERIOUS ONES, ALWAYS, EACH CITED.** Most
raised tumour markers have a benign explanation, and this is the most
protective information on the page.

PSA: benign prostatic hyperplasia, prostatitis, recent ejaculation,
recent cycling, a recent DRE — before prostate cancer. CA-125:
menstruation, endometriosis, fibroids, PID, pregnancy — before ovarian
cancer. CEA: smoking, IBD, pancreatitis — before colorectal cancer.

**C3. A SINGLE READING WITHOUT CLINICAL CONTEXT IS INCOMPLETE, AND
TRENDS MATTER MORE THAN ONE VALUE.** Stated on every page, cited where
a source supports it.

**C4. A CATEGORY BANNER**, more conservative than the standard
disclaimer:
> "Tumour marker results are complex. This page explains what the test
> measures — your doctor or specialist interprets your result in full
> clinical context, alongside your history and other tests."

**C5. THE CRITICAL-FLAG RULE (S1) APPLIES WITH ZERO EXCEPTION.** If a
tumour marker returns at a critical level, the urgent-care message
renders at full strength, **unsoftened by this category's calmer
framing**. C1 and C4 sit alongside it, after it, never instead of it.
**This is the one place where the benign-first instinct must not
apply.**

**C6. AGE AND SEX SPECIFICITY WHERE CITABLE.** PSA is not relevant for
a female patient; CA-125 is not for a male patient; PSA references are
commonly age-stratified. Follow the Content V2 `groupRanges` pattern —
cite it or omit it, never invent it. **Phase 4 now provides age band
and sex**, so this can be genuinely applied.

**No value bands unless a named source publishes one.** Most of these
21 have no clean uncaveated band. Where true, say so honestly and
point to the reader's own printed range — the established fallback.
**Do not invent a band to make a page feel complete.**

---

## PHASE 9 — VERIFIER EXTENSION AND CONTENT TYPE

**9.1 Extend `verify-content.ts` BEFORE writing any page:**
- Every tumour marker has a non-empty `cannotTellYou`, rendered before
  purpose/mechanism (assert field order or an explicit
  `leadsWithLimitation: true` flag)
- `benignCauses` is a distinct list, non-empty, and precedes
  `seriousCauses`
- The C4 banner string is present verbatim
- No numeric band without a named source; where none, the honest
  fallback string is present
- Every cause carries a citation with a document title

Run it — it will fail on the three existing staging pages, which
predate this standard. Expected; they are rewritten in Phase 10.

**9.2** Extend `content/parameters/types.ts`:
```ts
interface TumourMarkerContent extends ParameterPageContent {
  isTumourMarker: true;
  cannotTellYou: string;
  benignCauses: Array<{ cause: string; source: CitationRef }>;
  seriousCauses: Array<{ cause: string; source: CitationRef }>;
  trendNote: string;
}
```

**9.3** `components/TumourMarkerBanner.tsx` rendering C4 — calm, an
information icon not a warning icon, **never the critical-red token**.

**PHASE 9 TESTS:** the type compiles; the banner renders the exact C4
string; a non-tumour-marker page does not render it; the banner never
uses red.

Gate: 3-part standard. Commit: "feat: tumour marker type, banner and
verifier rules".

---

## PHASE 10 — RESEARCH AND WRITE (21 markers, in batches)

**Work in this order, committing and running `verify-content` after
each batch**, so an incomplete session leaves the highest-traffic
markers done:

1. PSA, Free PSA, Free:Total PSA ratio
2. CA-125, HE4, ROMA score
3. CEA, CA 19-9, AFP
4. Beta-hCG (tumour marker), CA 15-3, CA 27-29
5. Thyroglobulin, Anti-Thyroglobulin antibody, Calcitonin
6. LDH, Beta-2 Microglobulin, SPEP, Free Light Chains
7. NSE, Chromogranin A, SCC antigen

**10.1 Page order, per marker:**
1. `cannotTellYou` (C1, first)
2. `inPlainWords` and `answerLede`
3. `purpose` — Content V2 shape
4. `benignCauses` (C2, cited)
5. `seriousCauses` — cited, understand/explain framing, never
   diagnostic
6. `trendNote` (C3)
7. Reference range **or** the honest no-band fallback
8. Doctor questions — grouped, specific, never alarmist. **Apply the
   Phase 5 standard: fewer and genuinely useful, not explanatory.**
9. FAQ, minimum 4 pairs
10. Sources — full document titles, verified URLs where genuinely
    resolvable. **Never invent a URL.**

**10.2 Approved bodies**, additional to the standing list: AUA, ACS
(factual/educational only, never prognostic), NCCN where publicly
summarised, Society of Gynecologic Oncology, ATA, College of American
Pathologists, named peer-reviewed studies.

**10.3** Rewrite PSA, Beta-hCG and Thyroglobulin to this standard.
Read what exists first and state what changed.

**10.4** If a citable basis cannot be found for a marker's core
claims, **do not publish it.** State which, why, and leave it
`publishEnv: 'staging'`. **Publishing 18 of 21 well beats 21 with one
weak page.**

**PHASE 10 TESTS** (run after each batch):

Positive: every published marker has `cannotTellYou` first;
`benignCauses` non-empty and preceding `seriousCauses`; every cause
cited with a document title; the banner renders.

Negative — critical: no diagnostic statement ("you have", "this means
you have"); no probability or risk percentage without a named cited
source (**do not let the model invent a statistic**); no invented
band; a held-back marker is confirmed `staging`.

Edge: a marker with few benign causes lists them before any serious
one; a marker with no well-established benign cause states that rather
than padding; the Content V2 repetition rule holds across the new
fields; a marker citable only to one society guideline still passes if
properly titled.

**PHASE 10 PLAYWRIGHT** at 390×844 AND 1280×800, after the final
batch, across every published marker:
- 200, exactly one h1
- The `cannotTellYou` text is **the first substantive content
  visible** above the fold
- The benign list is **visibly rendered before** the serious list
  (assert DOM order, not just presence)
- The banner is visible and uses no red token
- Zero console errors on every page in the set
- No horizontal scroll at 390px
- Each reachable by **clicking** from `/parameters`

Gate per batch: `verify-content` 0/0. Final: all pass together + full
regression. Commit per batch: "content: tumour marker batch N".

---

## PHASE 11 — MARKERS INSIDE THE REDESIGNED RESULTS PAGE

This is where Part A and Part B meet. The results page now renders
every parameter through `ParameterCard` and `ValueLine`.

**11.1 The collapsing problem.** The redesigned page collapses
in-range parameters behind "all within range". **A tumour marker that
comes back in range is exactly the result a reader most wants context
on** — "my PSA is normal, but what does that mean?" — and collapsing
removes the C1 framing when it is most reassuring.

Decide and document:
- Tumour markers are never collapsed, even in range, or
- They collapse but the header names them explicitly, or
- They collapse normally and C1 is present on expand

**Recommend the first.** State the decision and reasoning.

**11.2 The `ValueLine` problem.** Most of these markers have no clean
band. `ValueLine` must render its honest no-range state — the value
with a plain note — **never a fabricated band, never a broken line.**
Verify against a real fixture, not in theory.

**11.3 Banner placement.** C4 was designed for a parameter page "above
the fold". On the results page a marker is a card among others. Decide
per-card or once at page level — **per-card is likely correct**, since
a reader scanning cards should not need to have read a page-level
banner.

**PHASE 11 TESTS** (`tests/fixes2-cancer-results.test.ts`):

Positive: a fixture report containing PSA renders the C1 framing on
the results page; a marker with no band renders the honest no-range
state; the banner appears per the 11.3 decision.

Negative — critical: an in-range tumour marker's C1 framing is not
hidden by collapsing (assert per the 11.1 decision); no fabricated
band; the banner never uses red; a `critical_high` tumour marker still
renders its urgent message first, ungated, outside any boundary (C5).

Edge: several markers in one report do not render the banner
repeatedly as noise — state how handled; a marker alongside ordinary
parameters does not disrupt triage ordering.

**PHASE 11 PLAYWRIGHT** at both viewports, visibility-not-presence:
- The cannot-tell-you text is `toBeVisible()` with its specific string
- An in-range marker's framing is reachable per 11.1 — if collapsed,
  click and assert it becomes visible
- A no-band marker shows the honest text; no broken line renders
- Zero console errors; no horizontal scroll at 390px

Gate: 3-part standard + full regression. Commit: "feat: tumour markers
within the redesigned results page".

---

## PHASE 12 — PUBLISH GATING, PER MARKER

**12.1** For each marker passing Phase 10 in full, change
`publishEnv` from `'staging'` to `'production'` — **one at a time,
reviewed. Not a blanket find-and-replace**, which risks publishing a
page that has not met the standard.

**12.2** Held-back markers stay staging-only. List them explicitly.

**PHASE 12 TESTS:**

Positive: each passing marker is `production` and returns 200 under
production publish gating.

Negative: each held-back marker is `staging` and returns 404 under
production gating (reuse the existing gating test pattern).

Gate: 3-part standard. Commit: "content: publish verified tumour
marker pages".

---

## PHASE 13 — PART B DOWNSTREAM SWEEP

**13.1** The parameters index lists the new markers, reachable within
two clicks — `site-coverage` 0 orphans.

**13.2** The doctor PDF (now `pdf-lib`) carries the C4 banner and
benign-first framing for any marker in the report; print-safe and
greyscale-legible (colour + icon + word).

**13.3** Regenerate the search index and `llms.txt`; **restore the
committed staging artefact** after `cf:build` per lesson #27.

**13.4** Full SEO per published page — all 26 rules. Unique title ≤60
chars with the keyword in layman's phrasing ("PSA Test", not "PSA");
meta description 120–155 chars that itself gestures at C1;
`MedicalWebPage` + `FAQPage` + `BreadcrumbList` JSON-LD parseable with
publisher and date fields; `alt`/`aria-label` on the banner icon; ≥3
contextual internal links; in `sitemap.ts` and `llms.txt`.

**13.5** Decide and state whether the nav should surface this
category. **Recommend "reachable, not promoted"** — this content
should be found by someone who needs it, not pushed at every visitor.

Gate: every row addressed + full regression. Commit: "fixes2: Part B
downstream sweep".

---

## PHASE 14 — FINAL VERIFICATION AND DEPLOY

**14.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**14.2 Full regression matrix — Part A and Part B:**

| Area | Check | Result |
|---|---|---|
| Ordering | Value before explanation everywhere | |
| Ranges | Per-lab-aware, null-lab safe | |
| Retesting | Exactly one section | |
| Naming | New PDF name consistent, old string gone | |
| Questions | Capped, none redundant, age/sex aware | |
| Age/sex | Band not exact age; absent means skipped | |
| Lab name | Package names rejected | |
| Markers | C1 first, benign before serious, all cited | |
| In-range markers | Framing not lost to collapsing | |
| No-band markers | Honest state, no fabricated band | |
| Critical | Urgent message unsoftened, ungated (C5) | |
| Held back | Correctly staging-gated | |
| Doctor PDF | Real download; carries banner | |
| pii-strip | 22/22 + canary unchanged | |

**14.3** Deploy both halves and verify the Edge Function version.

**14.4** Live verification:
```bash
for p in /parameters/psa /parameters/ca-125 /parameters/cea \
         /dashboard/compare; do
  printf "%-24s " "$p"
  curl -o /dev/null -sw "%{http_code} %{time_total}s\n" \
    "https://readmyreport.com$p"
done
```

**14.5 Founder checklist — deliberately short**, because the journey
specs are meant to have done the work. **State in the report which of
these four the automated journey specs already assert**, so the
founder knows what is genuinely being re-checked versus merely
confirmed:
1. Open `/dashboard/compare` — is the parameter and value before the
   explanation, and are ranges visible?
2. Open a report — is there exactly one "About retesting" section, and
   are the questions fewer and more useful?
3. Open `/parameters/psa` — does it lead with what PSA cannot tell you?
4. Download the doctor sheet — does it work, and is it named correctly?

**If any fail, the automated tests were wrong and the session must say
so rather than claim success.**

**14.6** Update `PROJECT_CONTEXT.md`: the tumour marker category
standard as permanent, which markers published and which held back and
why, the age/sex extraction and band-not-exact-age rule, the question
standard, the lab-name signals, and new lessons.

**14.7** Write `FIXES2_REPORT.md` with both regression matrices, the
published/held-back marker list with reasons, and the citation audit.
Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not store an exact age — band only
- Must not infer age or sex when absent from the report
- Must not return a wrong lab name rather than null
- Must not share a range column when lab identity is unknown
- Must not publish a marker without a citable basis
- Must not order serious causes before benign ones
- Must not state a probability or risk percentage without a source
- Must not invent a reference band
- Must not soften a critical-flag message with category framing
- Must not blanket-flip `publishEnv`
- Must not modify any frozen file
- Must not report success on a phase whose founder-visible outcome is
  still broken
