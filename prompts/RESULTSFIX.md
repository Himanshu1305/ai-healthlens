# ReadMyReport — Results Page: Client-Side Crash, Missing Summary, Missing In-Range Explanations

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–6
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS AND WHAT WAS OBSERVED

The founder hit a client-side exception on `readmyreport.com`
("Application error: a client-side exception has occurred") while
viewing `/results/68d4cd08-543d-4767-ab10-0b126afcb869`. It resolved
on a normal refresh but should not have happened at all.

**Live evidence from `wrangler tail` at the time of the crash:**
```
GET /results/REDACTED - Ok @ 12:02:19 pm
GET /results/REDACTED - Ok @ 12:02:24 pm
GET /results/REDACTED - Ok @ 12:02:26 pm
```
The same results page was requested three times within 7 seconds,
each cycling through `/login → / → /pricing → /upload → /results`
before landing back on results. **This pattern — repeated identical
requests to the same route in rapid succession — is consistent with a
client-side render throwing and the framework retrying**, not with
normal navigation. The server returned 200 every time; the failure is
client-side.

**Separately, the founder reported for this same report:**
- No report-level summary visible on the page
- No explanation shown for the one in-range parameter (Platelet Count)
- Two "About retesting"-style boxes with content cut off, no scrollbar

**The database was queried directly and the stored analysis is
correct and complete:**
```json
{
  "prompt_version": "v3",
  "output": {
    "summary": "Two of your blood markers are slightly below...",
    "reportSummary": "Your RBC is below your lab's range...",
    "parameters": [
      { "canonicalName": "Platelet Count", "flagContext": "normal",
        "whatItMeasures": "It measures the concentration of clotting
         cells in your blood.", "inPlainWords": "These tiny cell
         fragments help your blood clot...", ... }
    ]
  }
}
```
**The summary exists. The in-range explanation exists. Both are
correct, cited-appropriate, non-templated content.** The backend
(Synthesis session, analysis-v3) did its job.

**The working hypothesis, to be confirmed not assumed:** the results
page component does not correctly handle some part of this v3 output
shape — most likely the presence of BOTH `summary` and `reportSummary`
as separate fields (the founder's earlier `top-level `summary` from
v2 and the new Synthesis-session `reportSummary` may not both be
read correctly), or a `flagContext: "normal"` / `"borderline_low"`
value that an older rendering branch does not expect. This throws
client-side, which would explain the crash, the missing summary, and
the missing in-range explanation as ONE root cause rather than three.

**Do not assume this hypothesis is correct. Diagnose first.**

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the Synthesis session's architecture (decisions 103–110), the
BUGFIX session's post-upload processing-state fix, and every numbered
lesson. Then read, in full, not skimmed:
`app/(app)/results/[id]/page.tsx`, `lib/results/build.ts`,
`lib/results/summary.ts`, `lib/results/synthesis.ts` (Synthesis
session output), `prompts/analysis-v3.ts`, `lib/ai/validate.ts`,
`lib/types.ts` (the `AnalysisOutput` / `AnalysisV3Output` shape),
`components/LockedSection.tsx`, any component rendering
`questionGroups` or "About retesting", `lib/entitlements.ts`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause, fix the cause, rerun that gate.
Repeat until green. After five genuine attempts on one failure, log it
precisely in `PROJECT_CONTEXT.md` Open items and continue. Do not
abandon a phase before five attempts, and do not spend more than five
on one failure. **Never delete a failing test. Never weaken an
assertion. Never skip a test.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts`. `verify:pii` must stay 22/22 + canary.

**Design system:** paper background, ink text, botanical-green accent,
status = colour + icon + text, **red ONLY for critical medical
values**, mobile-first, 44px touch targets, no horizontal scroll at
390px.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Working tree must be clean. **If a session is running, STOP.**

The founder has explicitly held `prompts/CANCER.md` pending this
session, because both touch the results-rendering path. **This session
runs alone.**

---

## 🧪 TESTING STANDARD (every phase — three parts)

**Part 1 — vitest:** positive, negative, edge named cases.

**Part 2 — Playwright at 390×844 AND 1280×800.** For every fix:
- HTTP 200, exactly one `<h1>`
- The fixed content *visibly* rendered (visibility assertions, not
  DOM presence)
- **Zero console errors and zero pageerrors** — this is the primary
  assertion for this session, since the bug IS a console/client
  exception
- No horizontal scroll at 390px
- **Reproduce the exact reported navigation pattern**: sign in,
  navigate to `/upload`, then to `/results/[id]` for a real v3-analysed
  report, and assert no pageerror fires and the page does not silently
  redirect through `/login → / → /pricing → /upload` before settling

**Part 3 — verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans.

**Use the real report as a fixture where possible.** Reconstruct a
test fixture from the exact JSON shape pasted above (RBC, Hemoglobin,
Platelet Count, with `summary`, `reportSummary`, and
`flagContext: "normal"` present) — this is the shape that is known to
have failed, so it must appear in the test suite verbatim.

---

## 🔄 ROLLBACK

```bash
git tag pre-resultsfix && git push origin pre-resultsfix
```
Revert:
```bash
git reset --hard pre-resultsfix
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** — stop and revert after five genuine attempts if:
- The crash cannot be reproduced or its cause cannot be isolated
- A fix cannot be verified against the real report's exact JSON shape
- `verify:pii` drops below 22/22

---

## PHASE 0 — PRE-FLIGHT AND REPRODUCTION

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read in Global Rules.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

**0.4a Before isolating one report, check whether this affects OTHER
existing reports too** — pull 3–5 more `analyses` rows from the live
database (different combination of flags, different parameter counts,
at least one with `urgentCare: true` if one exists) and note their
shapes. This tells us whether the bug is specific to this exact
report's shape or a systemic issue across all v3-analysed reports.
Paste the shapes found.

**0.4 Attempt to reproduce the crash directly**, before writing any
fix. Fetch the exact report referenced by the founder (read-only) or
construct a fixture matching its exact JSON shape verbatim (pasted
above in full). Render the results page component against it — in a
test environment, not by guessing from reading the code — and capture
the actual thrown error, if any. **Paste the real stack trace or
error message.** If it cannot be reproduced this way, say so plainly
and explain the alternate diagnostic approach taken (e.g. static
analysis of every place `summary`, `reportSummary`, and
`flagContext: 'normal'` are read).

**0.5** Tag: `git tag pre-resultsfix && git push origin pre-resultsfix`

Commit: "resultsfix: pre-flight baseline and crash reproduction".

---

## PHASE 1 — DIAGNOSE AND FIX THE CRASH

**1.1** With the real error in hand from Phase 0.4, identify the exact
line and the exact reason. Common candidates to check explicitly,
**but confirm against the real error rather than fixing all of them
speculatively**:

- Does the results component read `output.summary` (v2 shape) OR
  `output.reportSummary` (Synthesis-session shape) but not both, and
  does one being present without the other cause a null-reference?
- Does any component destructure a field assuming it always exists
  (e.g. `output.reportSummary.something`) when the type says it is
  optional?
- Does a switch/case or lookup on `flagContext` fail to have a case
  for `"normal"` or `"borderline_low"` and fall through to something
  that throws rather than a safe default?
- Is there a hydration mismatch — server-rendered HTML differs from
  what the client tries to render, which Next.js surfaces as exactly
  this kind of generic client-side exception?

**1.2** Fix the actual cause found in 1.1. Make the results component
defensive: every field read from AI-produced output must handle
`undefined` gracefully with a sensible fallback, never a hard
destructure that throws. This applies beyond just the fields
implicated here — audit the whole component for the same pattern.

**1.2b Add a React error boundary around the results content — this
is the structural fix, not just a patch for this one bug.** Wrap the
per-parameter list and the summary section each in their own boundary,
so a future bug in ONE field or ONE parameter's rendering shows a
calm "we couldn't display this part" message for that section only,
while the rest of the page — other parameters, the summary, the
questions — continues to render normally. **The whole page must never
go blank again because of one bad field.** This is the difference
between what happened today (total page failure) and what should
happen if a similar bug recurs (one degraded section, page otherwise
usable).

The boundary's fallback UI must be calm (S1–S8), never technical, and
must not use the critical-red token.

**1.2c Make the failure visible to the founder, not just silent.**
When the error boundary catches something, log it with enough context
to diagnose later (report id, which field/section, the error message)
via `console.error` with a recognisable prefix, so it is visible in
`wrangler tail` if it happens again. Sentry is deferred per the
backlog, so this console logging is the interim way a founder could
notice a recurrence — state this limitation plainly in the report
rather than implying the problem is now fully monitored.

**1.3** Confirm the fix against the reconstructed real-report fixture
from Phase 0.4, not a simplified one.

**PHASE 1 TESTS** (`tests/resultsfix-crash.test.ts`):

Positive: the real report's exact JSON shape renders without throwing;
EVERY additional report shape pulled in Phase 0.4a also renders
without throwing (one test per distinct shape found, not just one
generic test); a v2-shape report (`summary` present, `reportSummary`
absent) renders without throwing; a v3-shape report (both present)
renders without throwing; a report with `urgentCare: true` renders the
critical message correctly inside the error-boundary-wrapped section
without the boundary swallowing or softening it.

Negative — critical: a malformed or partially-null AI output (any
single field missing) does not throw a client-side exception — it
renders a safe fallback for that field only, not a blank page or a
crash; a `flagContext` value not explicitly handled falls through to
a safe default rendering, not a throw.

Edge: an output with `reportSummary` present but empty string renders
sensibly; an output with `questionGroups` as an empty array renders
without the questions section rather than crashing; a report with only
one parameter (no plural-handling edge case) renders correctly.

**PHASE 1 PLAYWRIGHT** at 390×844 AND 1280×800 — **this is the test
that proves the crash is fixed**: sign in, navigate `/upload →
/results/[id]` for a fixture matching the real report exactly; zero
pageerrors; the page does not cycle through unrelated routes before
settling (assert final URL matches immediately, no redirect chain);
reload the results page directly (as a bookmark/refresh would) and
confirm no crash on cold load either.

Gate: 3-part standard + full regression. Commit: "fix: results page
client-side crash on v3 analysis output".

---

## PHASE 2 — REPORT-LEVEL SUMMARY DISPLAY

**2.1** With the crash fixed, confirm whether the summary now renders.
If Phase 1's fix alone resolves this, say so and skip to the tests. If
not, diagnose separately: is `reportSummary` being read by the
component at all? Is it behind a `LockedSection` that is failing to
unlock for a Pro/unlimited/admin user?

**2.2** Confirm the gating is correct: Pro sees `reportSummary` in
full; free sees the `LockedSection` prompt; a free user with a
critical value still sees the urgent message unblurred (T8, unchanged
from the Synthesis session).

**PHASE 2 TESTS** (`tests/resultsfix-summary.test.ts`):

Positive: a Pro/unlimited fixture sees `reportSummary` rendered
visibly; a free fixture sees the locked prompt instead.

Negative: the summary text is not silently dropped for an
`unlimited`-plan account (the founder's own account — assert this
specific plan value works, not just `'pro'`); a free user with a
critical flag still sees the urgent message unblurred above the lock.

**PHASE 2 PLAYWRIGHT** at both viewports: the summary is visible for
an unlimited-plan fixture on the real-shape report; zero console
errors.

Gate: 3-part standard. Commit: "fix: report-level summary renders for
all paid plan tiers".

---

## PHASE 3 — IN-RANGE PARAMETER EXPLANATIONS

**3.1** Confirm whether Phase 1's fix resolves this too. The database
evidence shows Platelet Count (`flagContext: "normal"`) has full
`whatItMeasures`, `inPlainWords`, and lifestyle content stored. If the
crash fix makes this render, confirm and test it explicitly rather
than assuming.

**3.2** If a separate issue remains — e.g. normal-range parameters are
deliberately collapsed, truncated, or styled differently in a way that
makes them look empty rather than actually being empty — diagnose and
fix that specifically.

**PHASE 3 TESTS** (`tests/resultsfix-inrange.test.ts`):

Positive: Platelet Count (`flagContext: "normal"`) renders its
`whatItMeasures` and `inPlainWords` text visibly, not just for flagged
parameters; every parameter in a report, regardless of flag, renders
its explanation.

Negative: a normal-range parameter's explanation is not visually
hidden, collapsed-to-nothing, or styled as if empty when content
exists.

**PHASE 3 PLAYWRIGHT** at both viewports: Platelet Count's explanation
text is visible on the real-shape fixture report; zero console errors.

Gate: 3-part standard. Commit: "fix: in-range parameters render their
explanation like flagged ones".

---

## PHASE 4 — TRUNCATED BOXES, NO SCROLL

**4.1** Locate the "About retesting"-style boxes the founder
described as truncated with no scrollbar. Read the component — likely
`questionGroups` rendering or the doctor-questions accordion.

**4.2** Fix: content loads from the top, and if it exceeds the box's
fixed height, an internal scrollbar appears (`overflow-y: auto` with
a bounded `max-height`) rather than clipping content invisibly. This
applies to every instance of this pattern found, not just the one
reported — search for the same CSS pattern elsewhere.

**PHASE 4 TESTS** (`tests/resultsfix-scroll.test.ts`):

Positive: a box with content exceeding its height shows a working
scrollbar; the full content is reachable by scrolling, not cut off;
content starts visible from the top.

Negative: no box silently clips content with no way to access the
rest (assert scrollable when overflowing).

**PHASE 4 PLAYWRIGHT** at 390×844 and 1280×800 specifically (this is
a mobile-density-sensitive bug): a report with many doctor questions
shows the scrollbar and all questions are reachable by scrolling; no
horizontal scroll introduced as a side effect.

Gate: 3-part standard + mobile-density budget check. Commit: "fix:
scrollable overflow instead of clipped content in question boxes".

---

## PHASE 5 — DOWNSTREAM SWEEP

**5.1** Confirm the doctor-visit PDF (which reads the same analysis
output) is not affected by whatever caused the crash — it uses a
different render path (Browser Rendering HTML→PDF) but reads the same
data shape.

**5.2** Confirm the comparison view does not have the same defensive-
read gap — if it also destructures AI output fields without guarding
for undefined, fix it there too using the same pattern established in
Phase 1.

**5.3** Re-run the exact live report referenced by the founder (or its
reconstructed fixture) through every surface that reads analysis
output: results page, doctor PDF, comparison view, results assistant.
State the outcome of each.

Gate: every surface confirmed working + full regression. Commit:
"resultsfix: downstream sweep across all analysis-output consumers".

---

## PHASE 6 — VERIFICATION AND DEPLOY

**6.1** All gates green simultaneously:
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

**6.2 Regression matrix:**

| Area | Check | Result |
|---|---|---|
| Crash | Real-shape report renders with zero pageerrors | |
| Summary | Renders for Pro/unlimited, locked for free | |
| In-range | Explanations render regardless of flag | |
| Scroll | Overflowing boxes scroll, don't clip | |
| Doctor PDF | Unaffected, still generates | |
| Comparison | Same defensive-read pattern applied | |
| pii-strip | 22/22 + canary unchanged | |

**6.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**6.4 Live verification.** Ask the founder to reload
`https://readmyreport.com/results/68d4cd08-543d-4767-ab10-0b126afcb869`
directly (a cold load, not via navigation) and confirm: no crash, the
summary is visible, Platelet Count shows its explanation, and the
retesting box scrolls. **This is the real gate — automated tests
cannot fully substitute for the founder confirming the exact page that
broke now works.**

**6.5** Update `PROJECT_CONTEXT.md` with the root cause (state it
precisely once actually found — do not guess in the final report), the
defensive-rendering pattern now applied, and new lessons.

**6.6** Write `RESULTSFIX_REPORT.md` with the regression matrix and
the exact root cause. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not guess at the root cause without reproducing or clearly
  stating why reproduction was not possible
- Must not fix a plausible-looking issue without confirming it is
  THE issue via the real report's exact data shape
- Must not touch `content/parameters/`, the upload pipeline, or camera
  code
- Must not edit any frozen file
- Must not claim the crash is fixed without a Playwright test that
  reproduces the original navigation pattern and asserts zero
  pageerrors
