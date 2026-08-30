# ReadMyReport — Fourteen Findings, and a Summary That Finally Says Something

## HOW TO USE
Read this file completely before doing anything. Execute PART A
(phases 0–9) then PART B (phases 10–13) sequentially. Commit after
every numbered milestone. Do not ask for approval.

---

## READ THIS FIRST — WHY THE SAME BUGS KEEP COMING BACK

The founder's words opening this session: *"I'm frustrated of getting
the same errors."*

He is right to be. Two of the fourteen findings below were reported
as fixed by earlier sessions and are still broken in production:

- **The sign-in state** was "fixed" in BUGFIX by scoping the auth
  cookie to `.readmyreport.com`. That session's own report flagged the
  header's client-side `getUser()` as *"flaky in the Playwright
  sandbox"* — and shipped anyway. It is still broken.
- **The lab name** was "fixed" in FIXES2 by sanitising the vision
  path, described in that report as *"the real bug source"*. The
  founder still sees `MDx Joints & Bones Wellness`.

**The pattern is identical in both cases: a fix was reported as done
because tests passed, while the real behaviour stayed broken.**

### The rule this session works under

**A finding is not fixed until it is verified against the founder's
own live data.** Not a fixture. Not a synthetic shape. The actual
rows in the production database and the actual rendered page.

For every one of the fourteen:
1. **Reproduce it first** against live data, and paste the evidence
2. Fix the root cause
3. **Re-verify against live data**, and paste the evidence again
4. If it cannot be verified that way, **report it as UNPROVEN** — do
   not describe it as fixed

**A phase that reports success without live evidence has failed,
regardless of how many tests pass.**

---

## WHAT THE FOUNDER ALREADY DIAGNOSED

Two answers he gave that change the work — do not re-investigate
these from scratch:

**The lab name is showing on an OLD report**, uploaded before FIXES2
deployed. FIXES2 deliberately did not backfill. **So the extractor
fix may be correct and the stored value is stale.** Verify the
extractor works on a *fresh* upload before touching it. The real
question is what to do about existing rows carrying a wrong lab name
— see Phase 4.

**The toggles do nothing at all when clicked.** No error, no flicker,
no change, no persistence. That is not a UI state problem — the
handler is not firing, or it fires and the write silently fails.
Diagnose which. See Phase 7.

---

## THE FOURTEEN FINDINGS — VERBATIM

**1.** *"Even after logging in, it is showing the sign in button
instead of showing the dashboard option."*

**2.** *"Still showing the reports which were not uploaded, with the
status of couldn't be read as discussed. These should not be
recorded."*

**3.** *"In one of the reports, it is still not showing the lab
pathology name correctly. It is still showing MDx joints and bones
wellness instead of MedPlus."*

**4.** *"It is showing one report, one parameter as high or low...
MPV 13.1 fL is high and status is 7 flagged. What is the point in
this? 7 flagged or 6 flagged is enough."*

**5.** *"Two tabs compare last three reports and see your year in
review. They are not very clearly visible. They should be in bold or
something."*

**6.** *"One line on top says moving in the right direction. Your
basophils has moved from 1.1 to 0.8 percent. What does it mean? Why
is it there? If it has to be summary, it should be an overall summary,
not one line."*

**7.** *"In what stands out, your MPV is above your lab's range at
13.1 fL. This tells you the average size of your... But this is the
definition or the explanation we have given. It has got no value or
meaning to the reader. So this is repetition of the same thing that is
published for each parameter down as well."*

**8.** *"Colour dots are added... there is a line where this dot is,
but that line is not very clearly visible. At some places the dot is
before the line, some it is after."*

**9.** *"No explanation under other results category. There are three
parameters but no explanation of each parameter is provided. For
example absolute monocyte count, absolute eosinophil count, absolute
basophil count."*

**10.** *"Questions for your doctor and for your doctor tab. These are
more or less same. There is no need for having these two separate
tabs."*

**11.** *"My Hematocrit (PCV) has changed from 44.5% to 34.7% since
your previous report — what would you suggest? Should this not be
'since my previous report'?"*

**12.** *"Too many questions, and all are kind of basic... just
reading the value of the report and making a question. If all these
basic questions are asked to a doctor, then it'll lead to frustration
of the doctor."*

**13.** *"The assistant is optional and off by default. All these must
be enabled by default for all users if it is not part of Pro. The
moment a person becomes a Pro, these fields should get enabled.
Currently these are off and I am not able to turn them on. It's a
bug."*

**14.** *"The summary continues to be disappointing. It is not
generating any value... AI needs to analyse these reports, and AI
knows the age, AI knows the gender. Do not be very conservative or
safe. Ask genuine questions... we have to tell what it could be
because we are reading the report. So read the report and explain, not
just read the numbers."*

---

## PART B — WHAT FINDING 14 ACTUALLY AUTHORISES

The founder, honestly: *"frankly, I don't know... I just know that
currently we are not doing any justice to the feature."* And: *"we are
a new product. We cannot simply follow a strategy followed by big
players. We need to be innovative, bold and take some chances."*

Research was done into where the regulatory line actually sits.

**What the January 2026 FDA guidance establishes:**

- The line turns on **reasonable reliance** — if typical users would
  act on the output as medical advice, wellness framing fails
  **regardless of disclaimers**
- *"The moment your copy crosses from lifestyle into disease, the
  wellness shield drops"*
- The FDA Commissioner stated tools like ChatGPT stay unregulated
  while *"not purporting to replace doctors, and providing advice and
  general information as opposed to a serious clinical action plan"*
- **A July 2025 warning letter** went to a wearable maker whose
  blood-pressure feature *implied* hypertension insight — the FDA
  acted on the **implication**, not an explicit claim

**A lab value is hard to separate from what it is used to diagnose.
That is the same exposure.**

### What this session therefore builds — and does not

**PERMITTED, and this is the change:**

**Name the pattern, cited, using the term doctors use.** "Low
haemoglobin with normal-sized red cells is the pattern doctors call
normocytic anaemia [source]." This describes a finding **already
visible in the numbers**. It is not a statement about the person.

**Say what a doctor would investigate next, cited.** "Iron studies,
B12 and folate are the usual next tests to understand why [source]."
This gives the reader a genuinely better question than "what does this
mean?"

**Say what makes a combination more or less worth raising soon**,
cited.

**Use age band and sex** — FIXES2 extracts both — where a citable
source makes them relevant.

**FORBIDDEN, and these are hard limits:**

- **Never state that the reader has a condition.** "This is the
  pattern called X" is permitted. "You have X" is not.
- **Never rank likelihoods or give a probability** without a named,
  cited source.
- **Never suggest treatment, medication, dose, or a course of action**
  beyond speaking to a doctor.
- **Never predict** what will happen to the reader.
- **Never claim what doctors generally think** (the founder's earlier
  rejection of the harm anchor — decision stands).

### One thing stated honestly, not glossed

The founder said: *"consider it as approved by Doctor for now. I will
take it to a doctor and get it reviewed."*

**This session must not describe the content as clinically reviewed,
because it has not been.** The existing `reviewed` handling and the
standard disclaimer apply unchanged. Build it well and fully cited so
that a clinician reviews something concrete — but do not imply review
that has not happened. **This is not negotiable regardless of the
instruction to proceed.**

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, S1–S8, the Content V2 citation standard,
REDESIGN decisions 128–135 and lessons 55–58, and both
`REDESIGN_REPORT.md` and `FIXES2_REPORT.md`. Then read:
`components/ParameterCard.tsx`, `components/ValueLine.tsx`,
`app/(app)/results/[id]/page.tsx`, `app/(app)/dashboard/page.tsx`,
`app/(app)/dashboard/compare/page.tsx`, `app/(app)/settings/page.tsx`,
`components/SiteHeader.tsx` and the account-menu component,
`lib/supabase/client.ts` and `server.ts`, `middleware.ts`,
`lib/results/build.ts`, `lib/results/summary.ts`,
`lib/results/synthesis.ts`, `lib/questions/generate.ts`,
`lib/questions/combinations.ts`, the current analysis prompt,
`lib/ai/validate.ts`, `lib/entitlements.ts`,
`supabase/functions/_shared/report-meta.ts`,
`supabase/functions/_shared/vision-extract.ts`,
`content/parameters/data.ts`, `locales/en.json`,
`scripts/verify-content.ts`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the real
root cause, fix the cause, rerun. After five genuine attempts on one
failure, log it in `PROJECT_CONTEXT.md` Open items and continue. Do
not abandon before five; do not spend more than five. **Never delete a
failing test. Never weaken an assertion. Never skip a test. Never
change an expected value to match wrong output.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` stays 22/22 + canary.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, status = colour + icon + text,
**red ONLY for critical medical values**, mobile-first, 44px touch
targets, no horizontal scroll at 390px.

---

## ⛔ SAFETY RULES (absolute)

**S1.** A critical value is never collapsed, tabbed, gated, blurred,
or wrapped in an error boundary. First, expanded, visible to free
users.

**S2.** The AI never decides a flag. Flags come from the frozen
`flagging.ts` against the lab's printed range.

**S3.** Age and sex reach the AI only as an age **band** and sex, via
the frozen allowlist.

**S4.** The Part B limits above are hard limits.

**S5.** Data is never blurred. Values, units, ranges, flags and
one-liners always visible including to free users.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence (lessons 55–58) applies in full.** Every
Playwright assertion must use `toBeVisible()`, assert a specific
expected string, or verify a real interaction outcome. DOM presence
is not sufficient.

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

### The journey specs (mandatory — this is what has been missing)

Every bug in this list was found by the founder using the product.
Isolated component tests keep passing while the journey stays broken.

**`e2e/fixes3-journey-pro.spec.ts`** at 390×844 **and** 1280×800:
1. Sign in as a pro/unlimited fixture
2. **Assert the header shows the signed-in state, not "Sign in"** —
   finding 1, and it must be asserted immediately after sign-in *and*
   again after navigating and after a reload
3. Navigate to the dashboard **by clicking**
4. Assert failed reports are **absent** from the list (finding 2)
5. Open a report **by clicking its card**
6. **Iterate every parameter card** — not `.first()`, not a sample —
   asserting each shows a visible value, a visible `ValueLine`, and
   **visible explanation text**. Includes cards under "Other results"
   (finding 9)
7. `toHaveCount` assertions on tabs (finding 10)
8. Click each tab, assert its panel becomes visible
9. Expand a collapsed group, assert the card inside becomes visible
   **including its one-liner**
10. Click the doctor-sheet download, assert
    `page.waitForEvent('download')` fires and the file is non-empty
11. Navigate to `/settings` by clicking; **click each toggle and
    assert its state changes, then reload and assert it persisted**
    (finding 13)
12. Navigate to `/dashboard/compare` by clicking
13. `page.reload()` — assert correct cold-load render, **still signed
    in**
14. Assert **zero console errors and zero pageerrors** collected from
    the start of the journey

**`e2e/fixes3-journey-free.spec.ts`** at both viewports — the gating
line holds AND the paywall works:
1. Sign in as a **free** fixture with 0 reports
2. Assert the header shows signed-in (finding 1 applies to free users
   too)
3. Upload report 1 by clicking through `/upload` — assert the
   processing screen appears and **never an error state**
4. Assert every value, unit, range, flag and one-liner is
   **visible** — free users are never shown blurred data
5. Assert the interpretation sections show the locked state
6. Upload report 2 — assert it completes
7. **Attempt report 3 — assert the gated state and the 402**, and
   assert the message is the plan-limit message, **not** the
   rate-limit message and **not** a generic error
8. Assert a critical value, if present, renders unblurred above any
   upgrade prompt
9. Zero console errors and pageerrors across the whole journey

**`e2e/fixes3-journey-upload.spec.ts`** at both viewports — **the flow
the founder walks every single time and which has never had an
end-to-end spec:**
1. Sign in, navigate to `/upload` **by clicking**
2. Upload a fixture PDF
3. Assert the processing screen appears — **assert it is the
   processing state, never an error state** (the BUGFIX session fixed
   a false-error here; this asserts it has not regressed)
4. Wait for completion, assert redirect to results
5. Assert the results page renders with parameters visible
6. **Reload the results page** — assert correct cold-load render,
   still signed in
7. Repeat with a fixture **image** upload (the camera path) — assert
   the same journey completes
8. Upload a deliberately unreadable fixture — assert the calm failure
   message appears, and assert that report is **absent from the
   dashboard** afterwards (finding 2, verified end to end rather than
   in isolation)
9. Zero console errors and pageerrors throughout

**Rules:** collect console errors from load and assert empty at the
end; use `toHaveCount(n)` for exact counts; iterate with `.all()` and
assert every item; compare bounding boxes where order matters;
anything a human does with a click is a click, not a `goto`.

**Part 3 — verifiers, every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest, `site-coverage` 0 orphans, `mobile-density` within budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree. **If a session is running, STOP.** `prompts/DOCGATE.md`
is queued and must not run concurrently.

---

## 🔄 ROLLBACK

```bash
git tag pre-fixes3 && git push origin pre-fixes3
```
Revert:
```bash
git reset --hard pre-fixes3
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
```

**Abandon triggers** after five genuine attempts: `verify:pii` below
22/22; a critical value hideable; Part B content that cannot be
cited; the sign-in state still broken after a genuine root-cause fix.

---

# PART A — THE THIRTEEN FIXES

## PHASE 0 — PRE-FLIGHT AND LIVE REPRODUCTION

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read in Global Rules.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. The 3 live-DB failures in
`tests/batch2-phase1.test.ts` are pre-existing (lesson #35).

**0.4 REPRODUCE AGAINST LIVE DATA — this phase is the point of this
session.** For each finding, establish factually what is happening
now, using the production database and the real rendered page.

Query the founder's live reports:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('reports')
  .select('id,status,report_date,lab_name,patient_name,age_band,sex,created_at')
  .order('created_at',{ascending:false}).limit(15)
  .then(({data,error}) => console.log(error || JSON.stringify(data,null,2)));
"
```

Then establish, and paste evidence for each:
- **F1:** How does the header determine signed-in state? Client-side
  `getUser()`, a server component, or a context? **Read it and state
  the mechanism** before theorising.
- **F2:** How many reports have status `failed`? Are they filtered
  anywhere?
- **F3:** Which report carries `MDx Joints & Bones Wellness`, and what
  is its `created_at` relative to the FIXES2 deploy? **The founder
  says it is old data — confirm this factually.**
- **F4:** Where is the headline value rendered on the dashboard card?
- **F6:** What generates "Moving in the right direction"?
- **F7:** Print the current summary text for a real report and show,
  side by side, the per-card text it duplicates.
- **F9:** Which parameters render under "Other results" and why do
  they lack explanations — no `inPlainWords`, or not rendered?
- **F10:** What are the current tab labels and their content?
- **F12:** Count the questions generated for a real report.
- **F13:** Read the toggle handler. **The founder reports nothing
  happens at all.** Is the handler bound? Does it call a mutation?
  Does the mutation fail silently?

**Paste all of it.** A fix without a reproduced cause is a guess, and
guessing is how findings 1 and 3 survived two sessions.

**0.5** Tag: `git tag pre-fixes3 && git push origin pre-fixes3`

Commit: "fixes3: pre-flight and live reproduction".

---

## PHASE 1 — SIGN-IN STATE (finding 1) — HIGHEST PRIORITY

**This was reported fixed once and was not.** Do not repeat that.

**1.1** BUGFIX scoped the cookie to `.readmyreport.com` and that part
may be correct — the founder can reach protected routes, which means
the session exists. **The header is not reflecting it.** That is a
different bug from the one BUGFIX fixed.

BUGFIX's own report flagged the header's client-side `getUser()` as
flaky. **That flakiness is the bug, not a test artefact.**

**1.2** Diagnose the actual mechanism from Phase 0.4. Likely causes,
**confirm rather than fix speculatively**:
- A client component calling `getUser()` on mount, racing hydration
- The header rendered as a static/cached fragment that never re-reads
  auth
- An RSC/streaming boundary where auth state is fetched client-side
  after paint
- Session read succeeding but the component not re-rendering

**1.3** Prefer a **server-side** determination of signed-in state
where the architecture allows. A server component reading the session
cannot race hydration. If it must stay client-side, ensure it handles
the loading state without falling back to "Sign in" as the default —
**showing signed-out while loading is the visible bug.**

**PHASE 1 TESTS** (`tests/fixes3-auth-header.test.ts`):

Positive: an authenticated request renders the signed-in header; the
account menu is present.

Negative — critical: the header **never** renders "Sign in" for an
authenticated user, including during loading (assert the loading state
does not default to signed-out); an unauthenticated user does see
"Sign in".

Edge: the state survives a client-side navigation; survives a full
reload; survives navigating apex→www; a session near expiry refreshes
rather than showing signed-out.

**PHASE 1 PLAYWRIGHT** — the assertion that must not be skipped: sign
in, then assert the signed-in header is `toBeVisible()` **immediately,
after navigating to three pages, and after `page.reload()`**. At both
viewports. Zero console errors.

Gate: 3-part standard + **live verification by the founder is
requested in Phase 13; if the automated test passes but this cannot be
proven live, report it UNPROVEN.** Commit: "fix: header reflects
signed-in state without racing hydration".

---

## PHASE 2 — FAILED REPORTS OFF THE DASHBOARD (finding 2)

**2.1** Reports with status `failed` gave the user nothing and must
not appear in the reports list.

**2.2** Confirm they also do not count toward the free-tier limit —
this was a stated principle; **verify it is actually implemented**
rather than assuming.

**2.3** Decide and state: are failed reports deleted, or retained and
filtered from display? **Retained and filtered is safer** — deletion
loses diagnostic signal. But they must be invisible to the user.

**PHASE 2 TESTS:**

Positive: a dashboard with 4 failed and 2 complete reports shows 2.

Negative: a failed report does not appear; does not count toward the
free-tier limit (assert against the count the upload gate reads); a
report still processing (`queued`, `ocr`, `analyzing`) **does** appear
with its processing state — do not filter those out.

Edge: a user with only failed reports sees the empty state; a report
that fails after being displayed disappears on next load.

**PHASE 2 PLAYWRIGHT:** the dashboard shows only non-failed reports;
`toHaveCount` matching the expected number exactly.

Gate: 3-part standard. Commit: "fix: hide failed reports from the
dashboard".

---

## PHASE 3 — DASHBOARD CARD SIMPLIFICATION (findings 4, 5, 6)

**3.1 Finding 4 — drop the headline value.** *"7 flagged or 6 flagged
is enough."* Showing one parameter out of seven implies a priority we
have not earned. Remove it; keep the flag count.

**3.2 Finding 5 — make the links visible.** "Compare last 3 reports"
and "See your year in review" read as body text. Give them clear
affordance — button or link styling, adequate weight, 44px targets.

**3.3 Finding 6 — the one-line banner.** *"Your basophils has moved
from 1.1 to 0.8%. What does it mean? Why is it there?"*

A single cherry-picked parameter is not a summary. **Either make it a
genuine overall statement about the reports as a whole, or remove
it.** Recommend removing it — the comparison page now carries a real
change summary, and a dashboard banner duplicating one arbitrary line
adds noise.

State the decision.

**PHASE 3 TESTS:**

Positive: the card shows date, lab, panels and flag count; the links
render with visible affordance.

Negative: no single headline parameter value renders on the card
(assert absence); the arbitrary one-line banner is gone or replaced by
a genuine overall statement.

Edge: a report with zero flagged values shows the all-clear state; a
report with no lab name shows "Lab not identified", not blank.

**PHASE 3 PLAYWRIGHT** at both viewports: links are visible and
clickable with ≥44px targets; no headline value on cards.

Gate: 3-part standard. Commit: "fix: simplify dashboard cards, make
links visible".

---

## PHASE 4 — LAB NAME ON EXISTING REPORTS (finding 3)

**4.1 The founder confirmed this is OLD data.** FIXES2 fixed the
extractor and deliberately did not backfill.

**First: verify the extractor actually works now.** Run a fresh
extraction against a real Medplus report fixture and confirm it
returns `MedPlus`, not the package name. **If it does not, the FIXES2
fix failed and must be fixed properly here.**

**4.2 If the extractor is correct**, the problem is stale stored
values. Decide and state:
- Re-extract lab names for existing reports (source files are deleted
  — is the raw text still available anywhere? If not, this is
  impossible)
- Null out lab names that match the package-name pattern, so those
  reports show "Lab not identified" rather than something wrong
- Leave them

**Recommend nulling the wrong ones.** "Lab not identified" is honest;
a wrong lab name is not, and Phase 2 of FIXES2 made the comparison's
range logic depend on lab identity — **a wrong lab name corrupts that
too.**

Write it as an idempotent script, dry-run by default.

**PHASE 4 TESTS:**

Positive: the extractor returns `MedPlus` for a real Medplus fixture;
the cleanup script identifies package-name-pattern values.

Negative: the cleanup does not null a legitimate lab name (assert
against a list of real ones); dry-run writes nothing; running twice
changes nothing the second time.

Edge: a lab name that legitimately contains "Diagnostics" is kept; a
null lab name is left null.

Gate: 3-part standard + the extractor verified on a fresh fixture +
cleanup dry-run output pasted. Commit: "fix: verify lab extractor,
null stale package-name values".

---

## PHASE 5 — THE NUMBER LINE (finding 8)

**5.1** *"There is a line where this dot is, but that line is not very
clearly visible. At some places the dot is before the line, some it is
after."*

Two problems: the range band lacks contrast, and the marker's position
relative to the band reads inconsistently.

**5.2** Increase the band's visual weight so it is clearly a range,
not a hairline. The marker must sit **on** the band, with its position
within-or-outside immediately legible. A value below range sits left
of the band, above sits right — **and that must look deliberate, not
like a rendering error.**

**5.3** Verify at 390px, where it matters most.

**PHASE 5 TESTS:**

Positive: a value inside the range renders the marker within the band;
below renders left; above renders right; the band is visible.

Negative: the band never renders at zero or near-zero contrast; the
marker never renders detached in a way that reads as broken.

Edge: a value far outside (10× the bound) renders at the edge without
breaking layout; a one-sided range renders correctly; no range renders
the honest no-range state, not a broken line.

**PHASE 5 PLAYWRIGHT** at 390×844 and 1280×800: the band is visible;
marker position matches the flag for below/inside/above fixtures.

Gate: 3-part standard. Commit: "fix: number line band contrast and
marker position".

---

## PHASE 6 — EXPLANATIONS UNDER "OTHER RESULTS" (finding 9)

**6.1** *"No explanation under other results category... absolute
monocyte count, absolute eosinophil count, absolute basophil count."*

**This is the same class of bug as MCV**, which RESULTSFIX claimed to
fix. Diagnose from Phase 0.4: do these parameters lack `inPlainWords`
content, or is the content present but not rendered?

**6.2** If content is missing: these three were noted in the flagging
fix as seeded in the dictionary without parameter pages. **They still
need a one-liner** — it can exist without a full page.

**6.3** If content exists but is not rendered: fix the render path,
and check whether other parameters are affected.

**PHASE 6 TESTS:**

Positive: every parameter under "Other results" renders an
explanation; the three absolute counts specifically render theirs.

Negative — critical: **no parameter anywhere on the results page
renders without an explanation when content exists** — assert by
iterating every card in a full fixture report, not sampling.

Edge: a parameter with no dictionary match renders an honest note
rather than a blank; a parameter with a one-liner but no full page
renders the text without a broken link.

**PHASE 6 PLAYWRIGHT:** iterate **every** card including "Other
results" and assert visible explanation text on each.

Gate: 3-part standard. Commit: "fix: explanations render under Other
results".

---

## PHASE 7 — THE TOGGLES (finding 13)

**7.1 The founder: clicking does nothing at all.** No error, no
flicker, no persistence. From Phase 0.4, determine which:
- The handler is not bound
- It fires but the mutation is not called
- The mutation is called and fails silently (RLS, a missing column, a
  network error swallowed)
- It succeeds but the UI does not re-render

**Read the code and reproduce before fixing.**

**7.2 Defaults.** The founder: *"All these must be enabled by default
for all users if it is not part of Pro. The moment a person becomes a
Pro, these fields should get enabled."*

**Apply this with one exception, and state it plainly in the report:**
the **results assistant sends data to Gemini**. Under the consent
model this product is built on, that requires opt-in — it cannot
default on, even for Pro. Everything else may default on for entitled
users.

**Retest reminders** default on for entitled users, per the founder's
instruction.

**7.3** A toggle a user cannot change is worse than no toggle. Whatever
the cause, the fix must be verified by clicking and reloading.

**PHASE 7 TESTS:**

Positive: clicking a toggle changes its state; the change persists
across a reload; retest reminders default on for a pro/admin fixture.

Negative — critical: the results assistant does **not** default on
(consent); a toggle click never fails silently — an error surfaces if
the write fails; a free user sees the locked state rather than a
broken toggle.

Edge: rapid double-click does not desync UI from stored state; a
toggle changed in one tab reflects on reload in another; a user whose
plan changes sees correct defaults.

**PHASE 7 PLAYWRIGHT** — the assertion that catches this bug: click
each toggle, **assert the visible state changed**, `page.reload()`,
**assert it persisted**. At both viewports.

Gate: 3-part standard. Commit: "fix: settings toggles actually toggle
and persist".

---

## PHASE 8 — TABS AND QUESTION QUALITY (findings 10, 11, 12)

**8.1 Finding 10 — merge the overlapping tabs.** "Questions for your
doctor" and "For your doctor" are near-identical. One tab.

**8.2 Finding 11 — the grammar bug.** *"since your previous report"*
in a question the **patient** asks their doctor should be *"since my
previous report"*. Audit every generated question for person
agreement, not just this one.

**8.3 Finding 12 — the questions are still report-reading.** FIXES2
capped them at 6 and removed explanatory ones. **Insufficient.**

*"My MCV has changed from 87.8 to 98.3. What would you suggest?"* is
the reader reading a number aloud. A doctor can see the number.

**A question earns its place only if the app cannot answer it.**
- Requires the doctor's knowledge of this patient's history
- Concerns what to do next, not what a number means
- Concerns whether and when to retest
- Concerns how results relate clinically
- Is age- or sex-specific where citable

**Cut harder.** State the count before and after. **Three genuinely
useful questions beat six mechanical ones.**

**8.4** Part B's pattern-level insight (Phase 10) will make better
questions possible — build the question generator to use it.

**PHASE 8 TESTS:**

Positive: exactly one doctor-facing tab; questions use first person
consistently; the count is at or below the new cap.

Negative — critical: no question restates a value the page already
explains (assert against a banned-pattern list including "what would
you suggest" attached to a bare value change, "what does that mean",
"can you explain"); no second-person slip in a patient-voiced
question; no medication or diagnosis named.

Edge: a report with one flagged parameter generates a small honest
set; an all-normal report generates retesting/maintenance questions or
none — state which and why.

**PHASE 8 PLAYWRIGHT:** `toHaveCount(1)` on doctor-facing tabs; each
question visible; none matching the banned patterns.

Gate: 3-part standard. Commit: "fix: one doctor tab, correct person,
fewer and better questions".

---

## PHASE 9 — PART A VERIFICATION AND DEPLOY

**9.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**9.2 Part A matrix — every row needs live evidence, not just a
passing test:**

| # | Finding | Live evidence | Result |
|---|---|---|---|
| 1 | Sign-in state | Header correct after reload | |
| 2 | Failed reports hidden | Dashboard count matches | |
| 3 | Lab name | Extractor verified on fresh fixture; stale nulled | |
| 4 | No headline value | Card shows count only | |
| 5 | Links visible | Affordance present, 44px | |
| 6 | Banner | Removed or genuinely overall | |
| 8 | Number line | Band visible, marker consistent | |
| 9 | Other results | Every card has an explanation | |
| 10 | One doctor tab | `toHaveCount(1)` | |
| 11 | Person agreement | No "your" in patient questions | |
| 12 | Question quality | Count reduced; none report-reading | |
| 13 | Toggles | Click changes state; persists on reload | |
| — | pii-strip | 22/22 + canary | |

**9.3** Deploy both halves:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt
```
Verify the Edge Function version incremented.

Commit: "fixes3: Part A complete and deployed".

---

# PART B — A SUMMARY THAT SAYS SOMETHING

**Do not begin until Part A is committed and deployed.**

---

## PHASE 10 — THE PATTERN LAYER

**10.1 The problem, precisely (finding 7).** The current summary says:

> "Your MPV is above your lab's range, at 13.1 fL. This tells you the
> average size of your platelets."

The second sentence is **verbatim the same text shown on the MPV card
below it.** The summary restates the parts instead of reading the
whole.

**This is my error to correct:** the enriched summary was built to
pull `purpose` from parameter content — which is exactly what each
card already shows. It was always going to read twice.

**10.2 What the summary must do instead.** Say what is only visible by
looking at the report **as a whole** — something no individual card
can say.

Three things, all deterministic in selection, AI in phrasing only:

**A. Name the pattern, cited.** Where a combination of flags forms a
recognised pattern, name it using the term doctors use:
> "Your haemoglobin and RBC are both below range while your MCV is
> normal. Doctors call this pattern normocytic anaemia — it describes
> the shape of the result, not a diagnosis [source]."

**Describing a finding visible in the numbers. Not a statement about
the person.**

**B. What a doctor would look at next, cited:**
> "Iron studies, vitamin B12 and folate are the usual next tests when
> this pattern appears, to understand the cause [source]."

**C. What is steady.** One honest sentence about what is within range.

**10.3 Source the pattern rules.** Extend
`lib/questions/combinations.ts`, which already carries a citation per
pairing. **Every pattern must have a named, cited source.** Where no
citable pattern applies, the summary says what stands out plainly
without inventing one.

**10.4 Deterministic selection stays.** Code decides which parameters
and which pattern; the AI phrases it. **The AI must not identify a
pattern the code did not select** — that is where invention enters.

**10.5 Use age band and sex** where a citable source makes them
relevant. FIXES2 extracts both.

**10.6 The hard limits from Part B's opening apply.** Name the
pattern; never state the reader has a condition. No probabilities. No
treatment. No prediction. No claim about what doctors think.

**10.7** Version the prompt and **update the golden set in the same
commit.** Document each changed expectation.

**PHASE 10 TESTS** (`tests/fixes3-pattern-summary.test.ts`):

Positive: a report with low Hb + low RBC + normal MCV produces the
cited pattern statement; the next-tests statement appears with its
citation; the steady statement appears; a report with no citable
pattern produces an honest plain summary.

Negative — critical:
- **The summary does not repeat text shown on a parameter card**
  (assert no sentence appears in both — this is finding 7 and the
  test that would have caught it)
- No statement that the reader **has** a condition (assert against the
  extended banned list: "you have", "this means you have", "indicates
  you", "you are suffering")
- No probability or percentage without a named cited source
- No treatment, medication or dose
- No pattern named that the deterministic selection did not choose
  (assert the output pattern matches the input exactly)
- No claim about what doctors generally think

Edge: an all-normal report produces a calm summary with no pattern
section; a single-parameter report produces something valid; a report
where two patterns could apply picks deterministically and states one;
a 40-parameter report stays within a readable length.

**PHASE 10 PLAYWRIGHT** at both viewports: the summary is visible for
a pro fixture; **no sentence in it also appears on a card below**
(extract both and compare); locked for free; a free user with a
critical value still sees the urgent message unblurred.

Gate: 3-part standard + golden set green with documented updates +
token delta reported. Commit: "feat: pattern-level summary that reads
the report as a whole".

---

## PHASE 11 — THE COMPARISON SUMMARY (finding 14, comparison side)

**11.1** The same failure exists on `/dashboard/compare` — the change
summary lists individual movements with the same definitions shown in
the table below.

**11.2** Apply the Phase 10 approach across reports: what the pattern
of change means, cited; what a doctor would look at given the
direction of travel; what has stayed steady.

**11.3** Same hard limits. Same deterministic selection.

**PHASE 11 TESTS:**

Positive: a two-report fixture produces a change summary naming the
pattern of change with a citation.

Negative: no sentence duplicated from the table below; no condition
attributed to the reader; no invented trend significance.

Edge: two reports with no meaningful change produce an honest "little
has changed" statement; a parameter present in only one report is
handled.

Gate: 3-part standard. Commit: "feat: comparison summary reads the
change as a whole".

---

## PHASE 12 — PART B DOWNSTREAM SWEEP

**12.1** The doctor PDF carries the new summary; still downloads (real
event).

**12.2** The results assistant does not contradict the new summary.

**12.3** Mobile density budgets after the summary change.

**12.4** `content/parameters/data.ts` unchanged in Part B (assert via
`git diff`) — the pattern rules live in `combinations.ts`.

Gate: every row addressed + full regression. Commit: "fixes3: Part B
downstream sweep".

---

## PHASE 13 — FINAL VERIFICATION AND DEPLOY

**13.1** All gates green simultaneously.

**13.2 Full matrix** — Part A's table plus:

| Area | Check | Result |
|---|---|---|
| Summary | Names the pattern, cited | |
| Summary | **No sentence duplicated from any card** | |
| Summary | Says what a doctor would check next | |
| Limits | No condition attributed to the reader | |
| Limits | No probability without a source | |
| Comparison | Change summary reads as a whole | |
| Review status | Content NOT described as clinically reviewed | |
| pii-strip | 22/22 + canary | |

**13.3** Deploy both halves; verify the Edge Function version.

**13.4 Founder checklist — four things**, because the journey specs
are meant to have done the rest. **State which of these the specs
already assert**, so the founder knows what is genuinely being
re-checked:
1. Sign in — does the header show you as signed in, and stay that way
   after a reload?
2. Open a report — does the summary tell you something the cards below
   don't already say?
3. Go to settings — do the toggles actually turn on and stay on?
4. Open `/dashboard/compare` — does the change summary read as a whole
   rather than a list?

**If any fail, the automated tests were wrong. Say so plainly rather
than claiming success — that is what produced this session.**

**13.5** Update `PROJECT_CONTEXT.md`: the pattern-layer architecture
and its limits, the FDA reasoning behind them, the consent exception
for the assistant toggle, the live-verification requirement as a
standing rule, and new lessons.

**13.6** Write `FIXES3_REPORT.md` with both matrices, the live
evidence for each finding, and anything reported UNPROVEN. Push to
develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not report a finding fixed without live evidence
- Must not describe the Part B content as clinically reviewed
- Must not state that the reader has a condition
- Must not give a probability without a named cited source
- Must not let the AI name a pattern the code did not select
- Must not default the results assistant to on
- Must not repeat card text in the summary
- Must not edit any frozen file
