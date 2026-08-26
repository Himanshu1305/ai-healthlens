# ReadMyReport — Content Review Batch 1

## HOW TO USE
Read this file completely. Execute phases 0–3 sequentially.
Commit after every phase. Do not ask for approval.

---

## GLOBAL RULES

Read PROJECT_CONTEXT.md first. Read lib/brand.ts. Read the plain-
language standard S1–S8 in PROJECT_CONTEXT before writing a single
word of content.

Commit after every phase with a descriptive message.

Test-fix-retest. Run verify:content and verify:seo after every phase.
Never weaken a rule, never suppress a violation.

FROZEN: lib/pipeline/pii-strip.ts, scrub.ts, flagging.ts, migrations/.
These are not touched in this session.

---

## CONTENT STANDARDS (apply to every word written today)

S1. One idea per sentence. Maximum 25 words.
S2. Every parameter/concept opens with an "In plain words" line —
    one sentence, no digits, no jargon, ≤20 words.
S3. Ground abstractions in lived experience where clinically honest.
S4. Everyday word over clinical term. Introduce clinical term once
    in brackets.
S5. No unexplained abbreviations.
S6. Active voice, second person.
S7. Numbers always contextualised, never bare.
S8. Calm register. Standard escalation: "worth discussing with
    your doctor."

**EXPERT AUTHORITY STANDARD (new — applies to all pages today):**
Every page must signal scientific credibility through:
- Named citations inline [Body, Year] for every claim
- A Sources section at the bottom
- Specific, science-backed statements not vague reassurances
- Doctor questions that show clinical expertise — specific,
  value-aware, grouped by theme

---

## 🧪 TESTING STANDARD

Every phase ends with a gate. A phase is not done until all three
parts are green.

**Part 1 — Content assertions (vitest).** Every content change needs
named test cases:

Positive: the change is present and correct
Negative: the old wrong content is absent
Edge: boundary conditions (empty, null, very long values)

**Part 2 — Playwright at 390×844 AND 1280×800.** For every page
changed:
- Page returns 200 and renders its h1
- New content is visibly present (not just in DOM — use visibility
  assertions)
- Zero console errors or pageerrors
- No horizontal scroll at 390px
- Interactive elements work when clicked

**Part 3 — Verifiers.** verify:content 0/0, verify:seo 100%,
verify:pii 22/22 + canary after every phase. If any verifier fails:
read the exact error, fix the offending string, rerun. Never suppress
a rule.

**Fix-and-retest protocol.** On any failure: read the actual error,
diagnose the real cause, fix, rerun. After 5 genuine attempts on one
failure, log it in PROJECT_CONTEXT.md Open items and continue. Never
delete a failing test, never weaken an assertion.

**Regression:** re-run the full vitest suite in every phase gate.
A phase that breaks an earlier phase is not done.

---

## PHASE 0 — PRE-FLIGHT

Run the baseline before touching anything:
```bash
npm run verify:content && npm run verify:seo && npm run test
```
Record counts. All must be green before Phase 1.

---

## PHASE 1 — MARK APPROVED PAGES AS REVIEWED

In the relevant content files, change `reviewed: false` to
`reviewed: true` for the following slugs. Surgical changes only —
nothing else changes.

**Parameters (content/parameters/data.ts):**
hemoglobin, mcv, mch, mchc, rdw, neutrophils, lymphocytes,
monocytes, eosinophils, basophils, esr, mpv, pdw,
absolute-neutrophil-count, absolute-lymphocyte-count,
reticulocyte-count, nucleated-rbc

**Learn/report-mechanics pages** (find in content/learn/ or
content/report-mechanics/ — search for these slugs):
biological-reference-interval, values-printed-in-red,
why-ranges-differ-between-labs, previous-results-columns,
reading-your-report (the pillar page),
formats (the pillar page),
formats/reference-range-column,
formats/previous-visit-columns,
formats/panel-grouped-multipage,
formats/method-and-flag-columns

After changing:
1. npm run build — clean. The amber draft banner must be GONE on
   /parameters/hemoglobin and still present on /parameters/rbc
2. npm run test — full suite green
3. Run verify:seo — the reviewed pages must still pass all
   26 rules (removing the draft banner must not break any SEO
   assertion).

4. **Tests (tests/review-batch1-phase1.test.ts):**

   Positive: `reviewed` is `true` for each of the 27 slugs listed
   (assert by importing the content and checking the field).

   Negative: slugs NOT in the approved list still have
   `reviewed: false` — specifically assert `rbc`, `wbc`,
   `platelet-count`, `hematocrit-pcv` are still false.

   Edge: the total count of `reviewed: true` parameters increases
   by exactly 17 (the parameter count above); the total count of
   `reviewed: true` learn pages increases by the correct amount;
   no slug appears twice in the content file with conflicting values.

5. **Playwright** (`e2e/review-phase1.spec.ts`) at 390×844 and
   1280×800:
   - /parameters/hemoglobin — NO amber draft banner visible
   - /parameters/rbc — amber draft banner STILL visible
   - /learn/reading-your-report — NO amber draft banner visible
   - Zero console errors on each
   - No horizontal scroll at 390px

6. Commit: "content: mark 27 pages as founder-reviewed
   (CBC cluster + report mechanics)"

---

## PHASE 2 — TONE FIXES (B pages)

Two pages are accurate but need warmth. The fix: add one sentence
at the start of each major section that acknowledges why the user
is reading it. Not gushing — just human. "That column of numbers
can look confusing. Here is what it actually means."

**2.1 /parameters/platelet-count**
Read the current content fully before editing. Add:
- An opening acknowledgment sentence before the first H2
- A lived-experience grounding line (S3): what a person might
  notice when platelets are low (easy bruising, slow-healing cuts)
  or high — only where clinically honest and citable
- Expand doctor questions to at least 4, grouped:
  "About my result" / "What to do next" / "About retesting"
- Every question must name a specific value or situation,
  not be generic

**2.2 /parameters/hematocrit-pcv**
Same treatment as platelet-count above. Additionally:
- The "In plain words" line must avoid the word "percentage"
  (too abstract) — use an analogy instead: "Haematocrit tells
  you what share of your blood is made up of red blood cells —
  like asking what fraction of a jar of mixed nuts are almonds."
- Add the India context: anaemia is highly prevalent in India,
  particularly in women of reproductive age [ICMR, 2017] —
  one sentence, calmly stated, not alarming

After each fix: verify:content 0/0, verify:seo pass.

**Tests (tests/review-batch1-phase2.test.ts):**

Positive: platelet-count has ≥4 doctor questions; hematocrit-pcv
`inPlainWords` contains no digit and no word "percentage"; the
ICMR 2017 anaemia citation is present in hematocrit-pcv content;
the jar/almonds analogy (or equivalent) is present in the
hematocrit-pcv `inPlainWords`.

Negative: platelet-count has fewer than 4 questions → test fails
(asserts the minimum); hematocrit-pcv `inPlainWords` does not
contain the word "percentage" (assert its absence).

Edge: each doctor question group ("About my result", "What to do
next", "About retesting") is non-empty; questions contain no drug
names or diagnostic claims.

**Playwright** at both viewports: platelet-count and
hematocrit-pcv pages render; new content visible; grouped doctor
questions visible; zero console errors; no horizontal scroll.

Commit: "content: tone fix platelet-count and hematocrit-pcv (B)"

---

## PHASE 3 — REWRITES (C pages)

### C1: /learn/reading-your-report/h-and-l-flags

**Issue 1 — Terminology:** The word "flag" is confusing because it
evokes a visual symbol (which labs don't use) and our UI does use
a flag icon. Rename throughout this page to "H and L markers" and
"H and L letters". The letters H and L are what the lab actually
prints. Update any icon reference to show the letters H and L
in a styled chip, not a flag symbol.

**Issue 2 — Weak FAQ answers.** Rewrite these two Q&As:

Replace:
"How does the lab decide to add a flag?
The machine compares your result with the reference interval for
that test. If the value is above the top, it adds H. If it is
below the bottom, it adds L [CLSI, 2010].
Some reports use other letters too, such as HH or LL for a very
high or very low result."

With something that explains the MACHINE makes this decision
automatically, it is not a human judgment, it is a purely
mathematical comparison, and HH/LL means the value is far outside
the range — not just slightly outside. Cite CLSI.

Replace:
"Can a flag appear by mistake?
Occasionally a sample problem can shift a value. If a flag is
unexpected, your doctor may repeat the test."

With a fuller explanation: yes, pre-analytical factors (the
conditions before the sample was taken) can shift a value
outside the range without any underlying health change. Give two
specific examples: dehydration raising haemoglobin, or intense
exercise raising ALT. Cite Australian Prescriber or CLSI. Link
to the "why results vary" page for more detail.

**Authority signals to add:**
- A "What the science says" note: the CLSI defines the
  reference interval as encompassing the central 95% of healthy
  people — meaning 5% of healthy people will have a result
  outside the interval by chance [CLSI, C28-A3]. This is the
  most reassuring fact on the page and must be prominent.
- Doctor questions: at least 4, specific and science-backed.
  Example: "My [parameter] shows H — is this likely a
  pre-analytical variation or does it need follow-up?"

### C2: /learn/reading-your-report/the-method-column

**Issue:** HPLC/ELISA explanation is unclear. The user doesn't
need to understand chromatography — they need to understand
why the method matters for THEIR result.

Rewrite the HPLC/ELISA answer to focus on what it means for
the result, not what the technique does:

"Different methods measure the same substance in different ways.
The number your lab reports depends on which method their machine
uses. This is why the reference range on your report is set
specifically for that method — and why you should compare your
result against your lab's range, not one from a different source
[CLSI, C28-A3]."

Then give one plain-language example per method:
- HPLC: "Used for HbA1c. Different HPLC machines can give
  slightly different HbA1c values. This is why the same blood
  sample sent to two labs might show 6.8% at one and 7.0% at
  another."
- ELISA: "Used for hormone tests like TSH and Vitamin D.
  Different ELISA kits use different antibodies, which is why
  TSH reference ranges vary between 3.5 and 5.0 mIU/L across
  different labs [ATA, 2012]."
- Enzymatic: "Used for cholesterol and glucose. Results are
  highly consistent across labs."

Add a "What to do" section: if you always test at the same lab,
your trend comparisons are reliable. If you switch labs, tell
your doctor — they may want to interpret any change cautiously.

### C3: /learn/reading-your-report/sample-type

**Issue:** EDTA/serum/plasma explanation is technically correct
but doesn't tell the user why it matters for their result.

Rewrite to focus on practical meaning:

Replace the current EDTA/serum/plasma explanation with:
- "In plain words" opening: what sample type means in terms
  a patient understands ("different tests need blood prepared
  in different ways — like needing different ingredients for
  different recipes")
- A table (real HTML <table> with <th>) showing:
  Sample type | How it's prepared | Common tests that use it
  EDTA whole blood | Anticoagulant prevents clotting | CBC, HbA1c
  Serum | Clotting allowed, fluid separated | Cholesterol, liver tests
  Plasma | Anticoagulant, fluid separated | Coagulation tests
  Urine | Midstream catch | Urine routine, microalbumin
- Why it matters: "If the wrong tube is used, results can be
  affected. Your lab's collection staff know which to use —
  this column confirms they used the right one [CLSI, 2010]."
- Add the reassurance: seeing this column is a QUALITY SIGNAL —
  it means the lab is being transparent about their method.

### C4: /learn/reading-your-report/formats

**Issue:** Page is too thin. It's a pillar page for four
sub-pages and currently gives almost no value of its own.

Add to the formats pillar page:
- An opening that explains WHY Indian lab report formats vary
  (labs design their own templates; there is no single national
  standard; NABL accreditation governs accuracy, not layout)
- A brief description of what each of the four sub-pages covers,
  with a link to each (this is the nav function of a pillar)
- A "What all formats have in common" section:
  Every NABL-accredited report must include: your result, the
  reference interval for that result, the units, and the method
  used [NABL guidelines]. The layout differs; these four elements
  are always present.
- A "How to read any unfamiliar format" section:
  Find the column of numbers (your results). Find the adjacent
  column with two numbers separated by a dash (the range).
  Compare. That works on every format.
- At least 4 doctor questions
- Sources: NABL, CLSI

### C5: /parameters/rbc

**Issue:** Thin content. First two answers weak. Only 2 doctor
questions. Page does not demonstrate expertise.

Full rewrite of these specific sections:

**"What is RBC?"** — rewrite to:
"RBC stands for Red Blood Cell count. It tells you how many red
blood cells are in one microlitre of your blood. Red blood cells
carry a protein called haemoglobin (Hb), which picks up oxygen
in your lungs and delivers it to every organ and muscle [WHO,
2011]. When you feel tired or breathless, the RBC count is one
of the first things a doctor checks."

**"Why is RBC tested?"** — rewrite to:
"Your doctor uses the RBC count alongside haemoglobin and other
red cell measurements to build a complete picture of how well
your blood is carrying oxygen [British Journal of Haematology,
2017]. It helps identify anaemia (too few red cells), which is
among the most common blood findings in India, particularly in
women and children [ICMR, 2017]. It can also identify
polycythaemia (too many red cells), which has its own clinical
significance [WHO, 2011]."

**Doctor questions** — expand to at least 6, grouped:

Group "About my result":
- "My RBC is [value] — is this low enough to explain why I
  feel tired?"
- "Should my haemoglobin, MCV and MCH be looked at together
  with my RBC?"

Group "What to do next":
- "What is the most likely reason for my RBC being [high/low]
  given my other results?"
- "Do I need any additional tests to understand this further?"

Group "About retesting":
- "How soon would you want to retest this?"
- "What change in my RBC would you consider significant at
  my next test?"

**"In plain words" line** — add:
"RBC counts how many red blood cells are in your blood —
these are the cells that carry oxygen from your lungs to the
rest of your body."

Add India context (one calm sentence):
"Anaemia — when the RBC count or haemoglobin is low — is
among the most common findings on blood tests in India,
particularly in women, children, and people with low dietary
iron [ICMR, 2017]."

### C6: /parameters/wbc

Same issues as RBC — thin content, weak opening answers, too few
doctor questions.

Apply the same treatment:

**"What is WBC?"** — rewrite:
"WBC stands for White Blood Cell count. It tells you how many
white blood cells are in one microlitre of your blood. White
blood cells are your body's defence system. They identify and
destroy bacteria, viruses, and other threats [British Journal
of Haematology, 2017]. When you have an infection, the WBC
count often rises."

**"Why is WBC tested?"** — rewrite:
"Your doctor uses the WBC count to check how your immune system
is responding [British Journal of Haematology, 2017]. A high
count can indicate infection, inflammation, or other conditions.
A low count can suggest the immune system is under stress. The
WBC is rarely read alone — the five subtypes (neutrophils,
lymphocytes, monocytes, eosinophils, basophils) tell a much
more specific story [CLSI, 2010]."

**"In plain words" line:**
"WBC counts your immune cells — the defenders your body sends
out when it detects an infection or threat."

**Doctor questions** — expand to at least 6, grouped same as RBC:
- "My WBC is [value] — what is the most likely explanation
  given my other results?"
- "Should the WBC differential (the five subtypes) be checked
  alongside this?"
- "Is this level high or low enough to need investigation now,
  or is it worth retesting first?"
- "What infections or conditions could explain this WBC level?"
- "How soon would you want to repeat this test?"
- "At what WBC level would you consider this urgent?"

---

## PHASE 3 TESTS (run after all C rewrites are done)

**tests/review-batch1-phase3.test.ts:**

Positive:
- h-and-l-flags: content contains "H and L markers" and "H and L
  letters"; does NOT contain the word "flag" as a noun (grep for
  standalone "flag" — the word is banned on this page now); the
  CLSI 95% statistic is present; ≥4 doctor questions present.
- the-method-column: content contains HPLC-specific example with
  "HbA1c"; contains ELISA-specific example with "TSH"; contains
  the practical "What to do" section; ≥1 citation per method type.
- sample-type: an HTML table is present in the content string
  (assert `<table>` exists); table has `<thead>` and `<th>`;
  four sample types are covered; CLSI is cited.
- formats pillar: the four sub-page links are present; the NABL
  reference is present; the "how to read any unfamiliar format"
  section is present; ≥4 doctor questions.
- rbc: `inPlainWords` is present and ≤20 words with no digit; ≥6
  doctor questions; doctor questions are grouped; ICMR 2017 India
  context is present; WHO 2011 cited for RBC function.
- wbc: same structure as rbc; ≥6 doctor questions; differential
  subtype reference present; CLSI cited.

Negative:
- h-and-l-flags: "flag" as a standalone noun does not appear in
  user-facing content (assert absence — the word "flag" should only
  appear in code/slug references, not in prose)
- rbc: does NOT contain "see your doctor" as the only escalation
  phrase — must use specific grouped questions instead
- wbc: doctor questions do not contain any drug name or diagnostic
  claim (assert against banned list)
- sample-type: no horizontal scroll at 390px (the table must be
  responsive — assert the table has overflow-x-auto wrapper or
  equivalent)

Edge:
- rbc with 6 questions renders without overflow at 390px
- wbc with 6 questions renders without overflow at 390px
- the formats pillar with new sections does not exceed the mobile
  height budget (assert under 8000px at 390px)
- h-and-l-flags FAQ renders all questions visible without needing
  horizontal scroll

**Playwright** (`e2e/review-phase3.spec.ts`) at 390×844 AND
1280×800:
- /learn/reading-your-report/h-and-l-flags: "H and L markers"
  visible in page body; "flag" as noun absent from visible text
  (search page body text); CLSI citation visible; ≥4 questions
  visible; zero console errors; no horizontal scroll
- /learn/reading-your-report/the-method-column: HPLC example
  visible; "HbA1c" appears in the HPLC section; zero console errors
- /learn/reading-your-report/sample-type: table visible with
  headers; no horizontal scroll at 390px; EDTA, Serum, Plasma,
  Urine all visible as row content
- /learn/reading-your-report/formats: sub-page links clickable and
  navigate correctly; new sections visible; zero console errors
- /parameters/rbc: ≥6 doctor questions visible; India context
  sentence visible; "RBC stands for Red Blood Cell count" in h1 or
  opening; no horizontal scroll
- /parameters/wbc: ≥6 doctor questions visible; "WBC stands for
  White Blood Cell count" in opening; no horizontal scroll
- Navigate from /parameters/rbc to /parameters/wbc by clicking a
  related-parameter link — must complete without CPU error or
  console error (regression check for the asset routing fix)

Full vitest suite + site-coverage 0 orphans must pass after Phase 3.

---

## PHASE 4 — VERIFICATION AND DEPLOY

After all phases:

```bash
npm run lint
npm run typecheck
npm run verify:content    # 0/0
npm run verify:seo        # 100%
npm run verify:pii        # 22/22 + canary
npm run test              # full suite green
npm run test:e2e          # all specs, 0 orphans
npm run build
```

Playwright spot-check at 390×844 and 1280×800:
- /parameters/hemoglobin — draft banner GONE, content renders
- /parameters/rbc — new content visible, 6+ doctor questions
  visible, no console errors
- /parameters/wbc — new content visible
- /learn/reading-your-report/h-and-l-flags — "H and L markers"
  terminology used (not "flag"), CLSI 95% stat prominent
- /learn/reading-your-report/the-method-column — method-specific
  examples visible
- /learn/reading-your-report/sample-type — table renders with
  headers at both viewports, no horizontal scroll at 390px
- /learn/reading-your-report/formats — new sections visible,
  links to sub-pages work

Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

Verify live:
- /parameters/hemoglobin loads under 1 second (no CPU errors)
- /parameters/rbc loads under 1 second
- /learn/reading-your-report/h-and-l-flags loads under 1 second

Commit: "content: B/C rewrites batch 1 — h-and-l-flags, method-
column, sample-type, formats, rbc, wbc + 27 pages reviewed"
Push to develop.
