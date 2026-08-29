# ReadMyReport — Results Page Redesign: Built From the Reader's Perspective

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–9
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

The founder reviewed the live results page and rejected it. His words:

> "If a parameter is outside the range, the reader also knows that.
> What next? So what? What does it do? What is that parameter? Is it
> important? Where is that info? I had clearly mentioned to think from
> the user/report reader's perspective."

And on the per-parameter cards:

> "Where is the one-liner for Hemoglobin? You want the reader to go to
> the parameters page for all parameters one by one? Does that make
> any sense?"

And on layout:

> "There is a lot of space wasted as all the parameters are below each
> other, as a result a lot of scrolling needs to be done."

**The product currently formats a lab report. It does not explain
one.** Previous sessions patched symptoms — an in-range explanation
here, a summary field there. This session redesigns the page around
what a person actually needs when they open their own results.

---

## 📚 THE RESEARCH THIS DESIGN IS BASED ON

Peer-reviewed findings, not intuition. Cite these in
`PROJECT_CONTEXT.md` when documenting the decisions.

**Number lines beat tables.** Participants shown number-line displays
had reduced perceived urgency and reduced desire to contact a provider
for values *outside but near* the standard range — while extreme
values still correctly triggered concern. Horizontal coloured bars
contextualising a value against its range "outperformed tables in
terms of perceived usefulness."
(Zikmund-Fisher et al., JMIR 2018; Torsvik et al., BMC Med Inform
Decis Mak 2018)

**Colour-coding alone is documented as insufficient.** One study found
patients "underestimating the need for action, even when abnormal
values were highlighted or grouped together," and explicitly raised
patient-safety concerns about this. Highlighting is not explaining.
(BMC Med Inform Decis Mak 2018)

**Visual search efficiency predicts comprehension.** Participants who
correctly understood when action was needed "showed a higher visual
search efficiency, suggesting a better strategy to cope with
information overload." **The layout problem and the comprehension
problem are the same problem.**

**The validated pattern** (Nystrom et al.) is: visual range display,
plus a non-technical description of *both the test and the result*,
plus a link to learn more. Note the ordering — explanation inline,
link supplementary.

**What patients actually ask:** "Is this result normal?", "Should I be
concerned?", "What happens next?" — and the interface should answer
these *before* they need to contact anyone.
(ux.healthcare, 2026)

**Progressive disclosure constraint:** "The pattern works best when
the collapsed state communicates enough context that users can decide
whether to expand. Good accordion headers answer the implicit
question: 'What will I find if I click this?'" **This rules out
collapsing parameters behind bare names** — the reader would have to
expand each one to know if it matters.

---

## ⛔ A DELIBERATE DESIGN REJECTION — DO NOT REINTRODUCE

The research strongly supports adding a "harm anchor" — a second
marker reading *"many doctors are not concerned until here"* — which
substantially reduced unnecessary alarm about near-normal results.

**The founder rejected this, correctly, and it must not be built:**

> "I don't think we should decide on behalf of a doctor. We are
> generalising it. If a doctor gives importance but we say generally
> doctors don't, then the patient might have a different feeling for
> the doctor."

Speaking for doctors collectively would undermine a real doctor's
judgement and risks a patient discounting genuine advice. It is
exactly the "AI doctor" positioning this product has avoided from the
start.

**What is kept from that research:** the number line itself. The
reassurance comes from *visual proportion* — seeing 11.4 sitting
barely left of a 12–15 range — not from any claim about clinical
opinion. Build the line. Never the anchor. Never a claim about what
doctors think.

---

## 🎯 THE DESIGN

### Structure — triage by attention, not by panel

**1. The summary, first.** Must answer "so what?", not restate
numbers the reader can already see. See Phase 2 — this is a
substantive rewrite, not a layout change.

**2. Results needing attention — fully expanded, nothing hidden.**
Every out-of-range parameter (low, high, borderline, critical) renders
as a full card with its number line, one-liner, and explanation
visible without any interaction. For a typical report this is 5–8
cards, not 20. This is where visual search efficiency comes from.

**3. Results within range — collapsed by panel, with informative
headers.** "Complete Blood Count — 8 results, all within range."
The header answers "what will I find if I click this?" — nothing that
needs you. Tap to expand.

**Critically: expanding shows the SAME full card, including the
one-liner.** Collapsing saves space for readers who don't care; it
never removes explanation from readers who do.

### The parameter card — every parameter, in range or not

Per the founder's explicit instruction and the Nystrom pattern, every
card carries **all** of:

- **Parameter name** and the value with its unit
- **A number line** showing where the value sits within (or outside)
  the printed range — the visual replaces stacked text for value,
  range, and status, cutting roughly a third of the card's height
- **A one-line plain explanation of what the parameter IS** — this is
  the founder's point 1, required on every parameter regardless of
  flag. Source it from the existing `inPlainWords` content that
  Content V2 already wrote for all 151 parameters. **This content
  already exists in the database and on the parameter pages; it is
  simply not being shown here.**
- **What this value means** for this specific reader
- **The direction chip** where applicable ("Best within range, not
  higher or lower")
- **The "Learn about X" link** — supplementary, after the inline
  explanation, never instead of it

### Tabs for secondary sections

The founder's second instruction, and it fixes a problem he raised
earlier — *"Pro creates a print-ready summary... this is almost not
visible."*

Tabs are correct **for these sections only**, because they are things
a reader goes to deliberately, not things they scan for danger:
- **Questions for your doctor**
- **What this means overall** (lifestyle/context guidance)
- **Download for your doctor** (the PDF)

**Tabs must NOT be used for the parameters themselves.** A reader must
never have to tap "Kidney" to discover something is wrong with their
creatinine.

---

## ⛔ SAFETY RULES (absolute, unchanged)

**S1. A CRITICAL VALUE IS NEVER COLLAPSED, NEVER TABBED, NEVER
GATED.** A `critical_low` or `critical_high` result and its urgent-care
message render fully expanded, above everything, visible to free users,
outside any error boundary or accordion. Assert this explicitly.

**S2. THE AI NEVER DECIDES A FLAG.** Flags come from the frozen
`flagging.ts` against the lab's printed range. The number line
*displays* a code-computed position; it never computes status.

**S3. NO CLAIM ABOUT WHAT DOCTORS THINK.** See the design rejection
above.

**S4. NO DIAGNOSIS, no medication names, no doses, no prediction about
what will happen to the reader.**

**S5. Red is used ONLY for critical medical values** — never for a
borderline result, never for a UI error state.

**S6. Data is never blurred.** Values, units, ranges, flags and
one-liners are always visible to every user including free. Only
interpretation (the summary, cross-report insight) is gated per the
established line.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
`app/(app)/results/[id]/page.tsx`, every component it renders,
`lib/results/build.ts`, `lib/results/summary.ts`,
`lib/results/synthesis.ts`, `prompts/analysis-v3.ts`,
`lib/ai/validate.ts`, `components/LockedSection.tsx`,
`components/SectionErrorBoundary.tsx` (from RESULTSFIX),
`content/parameters/types.ts` and `data.ts` (where `inPlainWords`
lives), `lib/entitlements.ts`, `app/globals.css` (@theme tokens),
`app/api/reports/[id]/doctor-summary/route.ts`,
`app/(app)/dashboard/compare/page.tsx`, `locales/en.json`,
`e2e/mobile-density.spec.ts`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause, fix the cause, rerun that gate.
Repeat until green. After five genuine attempts on one failure, log it
in `PROJECT_CONTEXT.md` Open items and continue. Do not abandon a phase
before five attempts, and do not spend more than five on one failure.
**Never delete a failing test. Never weaken an assertion. Never skip a
test. Never change an expected value to match wrong output.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` must stay 22/22 + canary.

**Tailwind v4** — tokens in `app/globals.css` under `@theme`. Never
create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, Inter banned, status = colour +
icon + text label, mobile-first, 44px touch targets, no horizontal
scroll at 390px.

**Plain-language standard S1–S8** for every string written today.

---

## ⚠️ SEQUENCING — TWO PROMPTS ARE QUEUED BEHIND THIS ONE

The founder has `prompts/DOCGATE.md` and `prompts/CANCER.md` written
and waiting. **Both conflict with this session and must not run
concurrently:**

- DOCGATE touches the pipeline that produces the data this page
  renders
- CANCER adds parameter content that must render through this
  redesigned page

**This session runs alone.** Confirm before starting:
```bash
git log --oneline -3 && git status
```
Working tree clean, no session in progress.

State in the final report that both queued prompts should run AFTER
this one, and that CANCER in particular should be re-read once this
redesign lands, since its page-rendering assumptions may have changed.

---

## 🧪 TESTING STANDARD — READ THIS CAREFULLY

**The founder's explicit requirement:** *"All Playwright to actually
validate everything. It should be detailed automated testing. It
should reduce my testing effort."*

**Why previous sessions failed this bar, and what must change:** past
Playwright tests asserted that elements *exist in the DOM*. That is
why a session could report "in-range explanations fixed" while MCV
still showed nothing on screen, and report "doctor PDF unaffected"
while the PDF was returning an error. **DOM presence is not the same
as the user seeing something.**

**Every assertion in this session must be one of:**

1. **Visibility, not presence.** Use `toBeVisible()`, never
   `toBeAttached()` or a bare query. An element inside a
   `display: none` parent, clipped by `overflow: hidden`, or at zero
   height IS in the DOM and IS invisible.

2. **Actual rendered text content.** Assert the specific expected
   string appears — e.g. Hemoglobin's real `inPlainWords` text — not
   that "some element exists in this slot."

3. **Real interaction outcomes.** Click the accordion and assert the
   content becomes visible. Click the tab and assert the panel
   changes. **Click "Download for your doctor" and assert a download
   actually starts** — this is the specific check that would have
   caught the live PDF bug.

4. **Zero console errors and zero pageerrors** on every page under
   test, asserted explicitly, not assumed.

5. **Both viewports, always:** 390×844 and 1280×800.

6. **Both plan states where gating applies:** a free fixture and a
   pro/unlimited fixture.

**Fixture creation.** Reuse `tests/fixtures/plans.ts` (Session B) for
plan states — do not create a second helper. Add a results-specific
fixture module seeding reports via the service-role client against the
current database, cleaned up after. **Never use the founder's own
account or reports in a test.**

**Fixtures must include, at minimum:**
- A report with a mix of low, high, borderline, and in-range values
  (use the founder's real report shape: RBC low, Hemoglobin
  borderline-low, Platelet Count normal, MCV normal)
- A report where every value is in range
- A report containing a `critical_high` value
- A report with 40 parameters (density and budget stress test)
- A report with one parameter

**Part 3 — verifiers, every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest suite, `e2e/site-coverage.spec.ts` 0 orphans,
`e2e/mobile-density.spec.ts` within budget.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | Results page | Complete restructure | Every existing behaviour must survive |
| 2 | Doctor-visit PDF | **Currently broken — see Phase 6** | Must be fixed, not assumed working |
| 3 | Comparison page | Same "so what?" gap, same one-liner gap | Founder flagged both |
| 4 | Analysis prompt v3 | Summary must actually say something | Golden set updates with it |
| 5 | `LockedSection` | Interacts with new layout | Gating line must hold |
| 6 | `SectionErrorBoundary` | Wraps new components | Critical stays outside it |
| 7 | Mobile density budgets | Fewer expanded cards | Should improve; verify |
| 8 | Results assistant | Reads same data | Must not contradict new copy |
| 9 | Parameter pages | Source of `inPlainWords` | Must not be modified, only read |

Before Phase 1, run and paste:
```bash
grep -rln "inPlainWords\|flagContext\|reportSummary\|questionGroups" \
  app/ lib/ components/ content/ --include="*.ts" --include="*.tsx" \
  2>/dev/null | sort
```
State for each: verified-unchanged / needs-update / needs-new-test.

---

## 🔄 ROLLBACK

```bash
git tag pre-redesign && git push origin pre-redesign
```
Revert:
```bash
git reset --hard pre-redesign
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** — stop and revert after five genuine attempts if:
- A critical value can be collapsed, tabbed, gated, or hidden
- The one-liner cannot be sourced for in-range parameters
- Mobile density budgets worsen rather than improve
- `verify:pii` drops below 22/22

---

## PHASE 0 — PRE-FLIGHT AND HONEST BASELINE

**0.1** Confirm no session is running:
```bash
git log --oneline -3 && git status
```
Clean tree required.

**0.2** Perform every read. Paste the downstream inventory grep with
a disposition per file.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. The 3 live-DB failures in
`tests/batch2-phase1.test.ts` are pre-existing (lesson #35).

**0.4 Establish the honest current state.** Load a real report's data
and record, factually:
- The current rendered height of the results page at 390px
- How many parameters render an inline explanation, and how many do
  not (the founder reports MCV shows none — verify and quantify)
- Whether "Download for your doctor" currently succeeds or errors
  (the founder reports it errors — **reproduce this before Phase 6**)

**This baseline is what Phase 9 measures improvement against.** Do not
skip it.

**0.5** Tag: `git tag pre-redesign && git push origin pre-redesign`

Commit: "redesign: pre-flight baseline".

---

## PHASE 1 — THE NUMBER LINE COMPONENT

**1.1** `components/ValueLine.tsx` — a pure, testable component
rendering where a value sits relative to its printed range.

```ts
interface ValueLineProps {
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  flag: Flag;          // from the frozen flagging.ts — DISPLAY ONLY
  parameterName: string;
}
```

**1.2 Requirements:**
- The range is a band; the value is a marker positioned within or
  outside it, proportionally
- Status is **colour + icon + text label**, never colour alone
- **Red only for critical.** Borderline and out-of-range use the
  established warning treatment
- A one-sided range (`refLow: 0, refHigh: 100`) renders correctly
- **No range at all** (`refLow` and `refHigh` both null — the
  Creatinine case from a real report) renders the value with an
  honest "your lab didn't print a range" note, not a broken line
- Accessible: the visual is supplemented by text a screen reader can
  read; the line itself is `aria-hidden` with the meaning in text
- Works at 390px without horizontal scroll

**1.3 It computes nothing.** It receives the flag and displays it (S2).

**PHASE 1 TESTS** (`tests/redesign-valueline.test.ts`):

Positive: a value inside the range renders the marker within the
band; a value below renders it left of the band; above renders right;
the unit renders; the status label text renders.

Negative: the component never computes or overrides a flag (assert it
renders exactly the flag passed in, even a deliberately "wrong" one);
red is not used for a non-critical flag (assert the token); the value
is never rounded or reformatted from what was passed.

Edge: `refLow` and `refHigh` both null renders the honest no-range
state, not a broken or zero-width line; a value far outside the range
(10× the upper bound) renders without breaking layout; a one-sided
range renders correctly; a value exactly equal to a bound renders as
in-range per the frozen inclusive-boundary rule.

**PHASE 1 PLAYWRIGHT** (`e2e/redesign-valueline.spec.ts`) at 390×844
AND 1280×800: a test harness page renders each state; each is
**visible** (`toBeVisible()`); the status text is readable; no
horizontal scroll at 390px; zero console errors.

Gate: 3-part standard. Commit: "feat: ValueLine number-line component".

---

## PHASE 2 — THE SUMMARY THAT ACTUALLY SAYS SOMETHING

**2.1 The problem, stated precisely.** The current summary reads:

> "Your RBC is below your lab's range, at 3.53 million/µL. Your
> Hemoglobin is a little below your lab's range, at 11.4 g/dL."

The founder's response: *"if a parameter is outside the range that the
reader also knows... so what?"* He is right. This restates the cards
below it.

**The Synthesis session made selection deterministic — code picks
which parameters to name, the AI only rephrases — for a good safety
reason (the AI must not invent clinical significance). That constraint
is correct and stays.** The failure is that nothing was ever put in
the gap between "here are the numbers" and "here is what they mean."

**2.2 What the summary must add**, within the existing safety rules:

For each named parameter, the summary should carry **what that
parameter does in the body** — which already exists as `purpose` from
Content V2 for all 151 parameters — so the reader learns why the
number matters, not just that it is outside a range.

Worked example of the target register:
> "Two results are outside your lab's range. Haemoglobin carries
> oxygen from your lungs to the rest of your body, and yours is a
> little below the printed range at 11.4 g/dL. RBC counts the cells
> that carry that haemoglobin, and yours is below range at 3.53
> million/µL. These two are usually read together, since they measure
> related things [source]. 13 of your 20 results are within range."

**Same numbers. Same deterministic selection. Now it explains.**

**2.3 The source of that added meaning is existing, cited content** —
`purpose` from `content/parameters/data.ts`, and the pairing rules
from `lib/questions/combinations.ts`, which already carry citations.
**The AI is not inventing significance; it is assembling content that
was already researched and cited.** This preserves the safety property
while fixing the usefulness problem.

**2.4** Where a parameter has no `purpose` content (should be none
after Content V2 — verify), the summary names it plainly without
inventing meaning.

**2.5** Update `prompts/analysis-v3.ts` (or v4 — version it and store
`prompt_version`) and **update the golden set in the same commit.**
The old expectations encode the flat summary; changing them is
correcting an expectation that became wrong, not weakening a test.
Document each changed case.

**PHASE 2 TESTS** (`tests/redesign-summary.test.ts`):

Positive: the summary for the founder's real report shape names both
out-of-range parameters AND explains what each does; the "read
together" statement appears only when a cited combination rule fires;
the in-range count is stated.

Negative — critical: the summary names **only** parameters in the
input set (assert the output set matches the deterministic input
exactly — the AI cannot add one); no invented clinical significance
(assert against the T2 detector from the Synthesis session); no
condition named as an inference; no prediction; no claim about what
doctors think (S3).

Edge: an all-normal report produces a calm summary with no
out-of-range section; a report with one parameter produces a valid
summary; a report where every value is uncomparable produces something
sensible; a 40-parameter report's summary stays within a readable
length cap.

Gate: 3-part standard + golden set green with documented updates +
token delta reported. Commit: "feat: summary that explains what
parameters do, not just that they are outside range".

---

## PHASE 2B — OLDER REPORTS WITH EARLIER ANALYSIS VERSIONS

Reports already in the database were analysed with v2 or v3 prompts
and do not carry the enriched summary this session introduces. After
deploy, opening one must not show an empty section, a broken layout,
or a summary that looks like a bug.

**2B.1** Count what exists and paste the result:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('analyses').select('prompt_version').then(({ data, error }) => {
  if (error) return console.log(error);
  const by = {};
  for (const r of (data ?? [])) by[r.prompt_version ?? 'null'] =
    (by[r.prompt_version ?? 'null'] ?? 0) + 1;
  console.log('analyses by prompt_version:', by);
});
"
```

**2B.2** An older report renders the **structure** of this redesign —
the triage layout, the number lines, the one-liners on every
parameter, the collapsed in-range groups — because all of that is
built from stored parameter data and `content/parameters/data.ts`, not
from the analysis text. **Only the enriched summary is version-
dependent.**

Where the enriched summary is absent, render the older summary the
report does have, or nothing at all — never an empty heading and never
a broken state. **Do not backfill by re-running analysis** (it costs
tokens and the source file is deleted); state that decision plainly.

**PHASE 2B TESTS:**

Positive: a v2-analysis report renders the full redesigned structure
including one-liners and number lines; a v3-analysis report does the
same; a report with the newest analysis renders the enriched summary.

Negative: an older report never renders an empty summary heading
(assert the heading is absent, not present-and-empty); an older report
never shows a loading state that does not resolve; no report is
silently re-analysed.

Edge: a report whose `analyses` row is missing entirely renders the
parameters without crashing; a report mid-version renders sensibly.

Gate: 3-part standard. Commit: "fix: older reports render the
redesigned structure without an empty summary".

---

## PHASE 3 — THE PARAMETER CARD

**3.1** `components/ParameterCard.tsx`, rendering for **every**
parameter regardless of flag:

- Name and value with unit
- `<ValueLine>` from Phase 1
- **The one-liner: what this parameter IS** — sourced from
  `inPlainWords`, which Content V2 wrote for all 151 parameters and
  which already exists in the database and on parameter pages
- What this value means for this reader
- The direction chip where applicable
- "Learn about X" link, **after** the inline explanation

**3.2 The founder's point 1 and 3, stated as a hard requirement:**
**the one-liner and the "what this means" text render for in-range
parameters exactly as they do for flagged ones.** RESULTSFIX attempted
this and MCV still shows nothing — so this must be verified by a
Playwright test asserting the *specific expected text is visible* for
a named in-range parameter, not by a unit test on a helper function.

**3.3** Card height must be materially lower than the current stacked
layout, because the number line consolidates value, range and status.
Measure and report.

**PHASE 3 TESTS** (`tests/redesign-card.test.ts`):

Positive: a flagged parameter renders all elements; **an in-range
parameter renders all the same elements including the one-liner**; the
link renders after the explanation, not instead of it.

Negative — critical: no parameter renders without its one-liner when
`inPlainWords` content exists (assert across a full fixture report,
every parameter, not a sample); the "Learn about" link is never the
only explanation present; an `unparsed` parameter renders honestly
without a broken line.

Edge: a parameter with no matched dictionary entry renders its value
and range with an honest note rather than a blank card; a very long
parameter name does not break layout at 390px.

**PHASE 3 PLAYWRIGHT** (`e2e/redesign-card.spec.ts`) at 390×844 AND
1280×800 — **this is the test that must catch what previous sessions
missed**:
- Load the founder's real report shape
- Assert Hemoglobin's specific `inPlainWords` string is **visible**
- Assert **MCV's** specific `inPlainWords` string is **visible** —
  MCV is in range, and this is the exact case that shipped broken
- Assert Platelet Count's explanation is visible
- Assert every parameter card on the page has visible explanation text
  (iterate all cards, do not sample)
- Zero console errors; no horizontal scroll at 390px

Gate: 3-part standard. Commit: "feat: parameter card with inline
explanation for every parameter, in range or not".

---

## PHASE 4 — PAGE STRUCTURE: TRIAGE BY ATTENTION

**4.1** Restructure `app/(app)/results/[id]/page.tsx`:

1. Critical values and urgent-care message (if any) — **always first,
   always expanded, never gated** (S1)
2. The summary (Phase 2), gated per the established line
3. **Results needing attention** — every out-of-range parameter as a
   full expanded card
4. **Results within range** — collapsed by panel group, header showing
   panel name, count, and "all within range"

**4.2 Accordion headers must answer "what will I find if I click
this?"** — panel name plus count plus status. Never a bare name.

**4.3 Expanding shows the identical full card**, one-liner included.

**4.4** Groups containing any flagged value are not in the collapsed
section at all — those parameters appear in section 3.

**4.5 Loading and empty states are part of the design, not an
afterthought.** Define and build:
- **Loading:** while a report is still processing, the existing
  processing screen handles it — confirm the redesign does not break
  that handoff (the BUGFIX session fixed a false-error there; do not
  regress it)
- **Empty:** a report where zero parameters were matched renders an
  honest explanation, not a blank page with a summary above nothing
- **Partial:** a report where some parameters are `unparsed` renders
  those honestly alongside the parsed ones, per the existing
  no-reference-range pattern

**PHASE 4 TESTS** (`tests/redesign-structure.test.ts`):

Positive: out-of-range parameters appear in the attention section
expanded; in-range parameters appear in collapsed groups; the header
shows the correct count; expanding reveals the full card.

Negative — critical: a critical value is **never** inside a collapsed
group (assert with the critical fixture); a critical value is never
inside a `LockedSection`; the collapsed header never hides the fact
that something needs attention.

Edge: an all-normal report shows only collapsed groups and a calm
summary; a report where everything is flagged shows no collapsed
section rather than an empty one; a single-parameter report renders
sensibly.

**PHASE 4 PLAYWRIGHT** (`e2e/redesign-structure.spec.ts`) at both
viewports:
- Out-of-range cards are **visible without any interaction**
- Collapsed group headers are visible with their counts
- **Click a collapsed header and assert the inner card content becomes
  visible**, including the one-liner
- With the critical fixture: the urgent message is visible immediately,
  above everything, **as a free user**
- Measure and report page height at 390px versus the Phase 0.4
  baseline — it must be materially lower
- Zero console errors; no horizontal scroll

Gate: 3-part standard + mobile density budgets improved versus
baseline. Commit: "feat: results page triaged by attention".

---

## PHASE 5 — TABS FOR SECONDARY SECTIONS

**5.1** Tabs for **Questions for your doctor**, **What this means
overall**, and **Download for your doctor**.

This fixes the founder's earlier observation: *"Pro creates a
print-ready summary... this is almost not visible."*

**5.2 Tabs are NOT used for parameters.** A reader must never tap a
panel name to discover something is wrong.

**5.3** Keyboard accessible, 44px targets, correct ARIA roles
(`tablist`, `tab`, `tabpanel`), and the active panel's content in the
DOM and readable by assistive technology.

**5.4** Gating unchanged — a free user sees the tab with a
`LockedSection` inside, not a hidden tab. Hiding it would remove the
signal that the feature exists.

**PHASE 5 TESTS** (`tests/redesign-tabs.test.ts`):

Positive: all three tabs render; clicking switches the panel; the
default tab is the results themselves; correct ARIA roles.

Negative: tabs are not used for any parameter group (assert); a free
user sees the tab present with a lock inside, not absent; no tab
contains a critical value.

Edge: keyboard navigation moves between tabs; a tab with no content
(no questions generated) shows an honest empty state, not a blank
panel.

**PHASE 5 PLAYWRIGHT** at both viewports: click each tab and assert
its panel content becomes **visible**; tab targets are ≥44px at 390px;
keyboard arrow navigation works; zero console errors.

Gate: 3-part standard. Commit: "feat: tabs for questions, guidance and
the doctor PDF".

---

## PHASE 6 — FIX THE DOCTOR PDF (currently broken in production)

**6.1 The founder reports:** clicking "Download for your Doctor"
returns *"We couldn't make the PDF just now. Please try again."*

A previous session claimed this was verified working. It was not.
**Reproduce the failure first** (Phase 0.4), find the actual cause,
and fix it.

**6.2 Likely areas — confirm against the real error, do not fix
speculatively:** the Browser Rendering token or account ID on the
Worker; the HTML generation failing on the current data shape; a
timeout; the `%PDF-` verification rejecting a valid response.

**6.3** The PDF must carry the redesigned content: the summary, the
one-liners, and the flagged values — print-safe, greyscale-legible,
status as colour + icon + word.

**PHASE 6 TESTS** (`tests/redesign-pdf.test.ts`):

Positive: the generator produces a document containing every flagged
parameter, the summary, and the questions; the response begins with
`%PDF-`.

Negative: a failure returns a clear error and **never** HTML
masquerading as a PDF; another user's report returns 403; status is
never communicated by colour alone (assert every status cell contains
a word).

Edge: a report with no flagged values produces a valid "all within
range" PDF; a 40-parameter report paginates without losing rows
(assert row count equals parameter count).

**PHASE 6 PLAYWRIGHT** (`e2e/redesign-pdf.spec.ts`) — **the test that
would have caught this bug**: as a pro fixture, click "Download for
your doctor" and **assert a download event actually fires**
(`page.waitForEvent('download')`), not merely that the button exists.
Assert the downloaded file is non-empty. Zero console errors.

Gate: 3-part standard + the download assertion passing. Commit: "fix:
doctor-visit PDF generation, verified by a real download assertion".

---

## PHASE 7 — THE COMPARISON PAGE

**7.1 The founder's assessment:** *"compare your last 3 reports —
still no summary, no comparison except just values. It is just
displaying the data in tabular format. Most pathology labs show that
anyway."*

He is right, and it is the same gap as the results page, at the
comparison layer.

**7.2** Add, using the same components and the same safety rules:
- **A summary of what changed** — which values moved, in which
  direction, and what those parameters do (same `purpose` sourcing as
  Phase 2). Deterministic selection, AI phrasing only.
- **The one-liner for every parameter** in the comparison, same as
  Phase 3
- **Patient name shown for every report column** — the founder reports
  it is missing for one of two reports. Diagnose: is `patient_name`
  null for that report, or present but not rendered? Fix accordingly.
- **The PDF from the comparison page must work** — same fix as Phase 6

**7.3** Trend arrows stay uncoloured, per the established rule —
direction is not inherently good or bad.

**PHASE 7 TESTS** (`tests/redesign-compare.test.ts`):

Positive: a change summary renders naming what moved and what those
parameters do; every row shows its one-liner; patient names render for
every column that has one.

Negative: no invented clinical significance in the change summary
(same T2 detector); a report with a null `patient_name` shows nothing
rather than "null" or "Unknown"; trend arrows carry no colour token.

Edge: two reports with the same date are distinguishable; a parameter
present in only one report shows `—` in the others; three reports with
40 parameters each renders within the height budget.

**PHASE 7 PLAYWRIGHT** at both viewports: the change summary is
visible; a named parameter's one-liner is visible; both patient names
are visible; clicking the PDF button fires a real download; zero
console errors; the table scrolls within its container at 390px
without the page scrolling horizontally.

Gate: 3-part standard. Commit: "feat: comparison page summary,
one-liners, patient names, working PDF".

---

## PHASE 8 — DOWNSTREAM SWEEP

Address every inventory row and state each outcome in writing.

**8.1** The results assistant must not contradict the new copy —
verify `explain_simpler` on a parameter whose card now carries an
inline explanation.

**8.2** `SectionErrorBoundary` from RESULTSFIX wraps the new
components; **critical values remain outside any boundary** (S1).

**8.3** Mobile density budgets — report before/after at 390px for a
20-parameter and a 40-parameter report.

**8.4** Parameter pages are **read from, never modified** — confirm
`content/parameters/data.ts` is unchanged (assert via `git diff`).

**8.5** Regenerate the search index and `llms.txt` if any indexed
content changed; restore the committed staging artefact after
`cf:build` per lesson #27.

Gate: every row addressed + full regression. Commit: "redesign:
downstream sweep".

---

## PHASE 9 — VERIFICATION, DEPLOY, MEASURED OUTCOME

**9.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary
npm run verify:content    # 0/0
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # 0 orphans, budgets met
npm run build
```

**9.2 Regression matrix — every row green before deploy:**

| Area | Check | Result |
|---|---|---|
| One-liner | Visible on EVERY parameter, in range or not | |
| MCV specifically | Its explanation is visible (the shipped bug) | |
| Summary | Explains what parameters do, not just their values | |
| Number line | Renders all states incl. no-range | |
| Critical | Never collapsed, tabbed, gated, or boundaried | |
| Structure | Out-of-range expanded, in-range collapsed | |
| Accordion | Expanding reveals the full card | |
| Tabs | Switch panels; not used for parameters | |
| Doctor PDF | **Real download fires** | |
| Comparison | Summary, one-liners, both patient names, PDF | |
| Height | Materially lower than the Phase 0.4 baseline | |
| Red token | Only on critical | |
| Data visibility | Never blurred for free users | |
| pii-strip | 22/22 + canary unchanged | |

**9.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt
```
Verify the Edge Function version incremented.

**9.4 Report the measured outcome**, not just "done":
- Page height at 390px, before and after
- Number of parameters rendering an explanation, before and after
- Whether the doctor PDF download succeeds, before and after
- Token delta for the new summary

**9.5 Founder verification — kept deliberately short**, because the
automated tests are meant to have done the work:
1. Open a completed report — does the summary tell you something you
   didn't already know from the numbers?
2. Find MCV (in range) — is there an explanation under it?
3. Click "Download for your doctor" — does a PDF download?
4. Open `/dashboard/compare` — is there a summary, and are both
   patient names shown?

**If any of these four fail, the automated tests were wrong and the
session must say so rather than claim success.**

**9.6** Update `PROJECT_CONTEXT.md`: the research basis with citations,
the harm-anchor rejection and why, the triage structure, the
visibility-not-presence testing rule as a permanent standard, and new
lessons.

**9.7** Write `REDESIGN_REPORT.md` with the regression matrix and the
measured before/after numbers. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not assert DOM presence where visibility is what matters
- Must not claim the PDF works without a real download assertion
- Must not build a harm anchor or any claim about what doctors think
- Must not collapse, tab, gate, or boundary a critical value
- Must not hide a parameter's explanation because it is in range
- Must not let the AI select which parameters the summary names
- Must not modify `content/parameters/data.ts` — read only
- Must not edit any frozen file
- Must not report success on a phase whose founder-visible outcome is
  still broken
