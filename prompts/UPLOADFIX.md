# ReadMyReport — The False Upload Error: Fourth and Final Attempt

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–5
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION IS DIFFERENT FROM THE PREVIOUS THREE

This finding has been "fixed" three times:
- **RESULTSFIX** — addressed the post-upload race
- **FIXES4** — addressed it again
- **REGRESSIONS** — found that `resultsHref()` dropped the
  `?processing=true` hint on the completion router, fixed it, reported
  UNPROVEN

**Each fix was correct for the wrong cause.** The tests passed. The
founder kept seeing the error.

**New timing evidence, from the founder's latest walk:**

> *"After uploading a report, it is still showing the same error. But
> on going through dashboard, I am able to load the report."*
>
> Asked when the error appears: **"Immediately after loading — after
> it completes the analyses, the error is displayed."*

**This changes the diagnosis entirely.** Every previous fix targeted
the *processing* phase — a report not yet readable showing an error
instead of a loading state. But this error appears **after analysis
completes**, which means:

- The pipeline succeeded
- The report is readable
- The results page loaded
- **Then something on the client threw when rendering the completed
  result**

This is not a timing or race condition. **It is a render error on the
completed results page.** The `SectionErrorBoundary` from RESULTSFIX
should be catching section-level throws and showing a calm note rather
than a full-page failure. If the whole page is broken, something is
throwing **outside** the boundary, or the boundary is not wrapping the
right component.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read
`RESULTSFIX_REPORT.md`, `FIXES4_REPORT.md` and `REGRESSIONS_REPORT.md`
— three sessions that fixed the wrong thing. Then read:
`app/(app)/results/[id]/page.tsx` in full,
`components/SectionErrorBoundary.tsx`,
`lib/results/build.ts`, `lib/results/synthesis.ts`,
`app/(app)/upload/page.tsx`,
`components/UploadForm.tsx` — the completion handler specifically,
`app/api/reports/[id]/route.ts`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the real
root cause, fix the cause, rerun that gate. After five genuine attempts
on one failure, log it in `PROJECT_CONTEXT.md` Open items and continue.
Do not abandon a phase before five attempts, and do not spend more than
five on one failure. **Never delete a failing test. Never weaken an
assertion. Never skip a test.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts`. `verify:pii` stays 22/22 + canary.

---

## ⛔ THIS SESSION'S ONE RULE

**R1. DO NOT MASK REAL ERRORS.** A genuinely failed report must still
show its failure state. A genuinely missing report must still return
404. The fix must be surgical — it catches a render throw on a
*complete* report, nothing else.

---

## 🧪 TESTING STANDARD

**The visibility-not-presence rule applies in full.** But the most
important test here is one that **would have caught this before** — see
Phase 2.

**The journey spec is the real gate** — not the unit tests, which
have passed three times while the founder kept seeing the error.

**`e2e/uploadfix-journey.spec.ts`** at 390×844 **and** 1280×800:
1. Sign in as a fixture
2. Navigate to `/upload` **by clicking**
3. Upload a **real fixture** — not a mock, not a stub. The error
   appears on a completed report, so the spec must let the pipeline
   actually complete
4. Wait for the processing state to appear — assert **no error state**
   during processing
5. Wait for completion — **assert the results page renders with
   parameter cards visible, and NO error state appears at any point**
6. `page.reload()` on the results page — assert it still renders
   correctly
7. Navigate to the dashboard and back — assert the report opens
   correctly a second time
8. **Assert zero console errors and zero pageerrors collected from the
   start** — a client-side throw is a pageerror

**Rules:** collect pageerrors from the start, not just console errors.
A `page.on('pageerror')` listener from step 1. **The pageerror is the
bug** — it's what produces "We couldn't load this report." A test that
only checks the DOM after the fact would miss it.

**Part 3 — verifiers every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest, `site-coverage` 0 orphans.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, REGRESSIONS commits present. **If a session is running,
STOP.**

---

## 🔄 ROLLBACK

```bash
git tag pre-uploadfix && git push origin pre-uploadfix
```
Revert:
```bash
git reset --hard pre-uploadfix
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

---

## PHASE 0 — PRE-FLIGHT AND REPRODUCE THE ACTUAL ERROR

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```

**0.4 REPRODUCE THE ERROR BEFORE TOUCHING ANYTHING.** This is the
step all three previous sessions skipped.

The founder described: *error appears immediately after analysis
completes.* Reproduce this in the test environment:
- Seed a completed report with a real analysis shape — use the
  founder's actual report shape from earlier sessions (RBC low,
  Hemoglobin borderline-low, Platelet Count normal, MCV normal, prompt
  version v3, with `reportSummary` and all fields populated)
- Render the results page against it
- **Capture the actual error** — the component that throws, the line
  number, the message

**Do not guess. Do not read the code and theorise. Reproduce it and
paste the real stack trace.**

If the error cannot be reproduced in a test environment, instrument
the production page to capture it: wrap the top-level results
component in a try-catch that logs the error with a greppable prefix
to the console, then ask the founder to trigger it with `wrangler tail`
running. **Paste what the tail shows.**

**0.5** Check the `SectionErrorBoundary` coverage:
```bash
grep -n "SectionErrorBoundary" app/\(app\)/results/\[id\]/page.tsx
```
Paste every line. If the boundary wraps only some sections and not
others, a throw in an unwrapped section would produce the full-page
error the founder sees.

**0.6** Tag: `git tag pre-uploadfix && git push origin pre-uploadfix`

Commit: "uploadfix: pre-flight and reproduction".

---

## PHASE 1 — FIX THE ACTUAL CAUSE FOUND IN PHASE 0

**1.1** Fix only what was reproduced. Do not fix anything else.

**1.2** If the error is a render throw on a specific component:
- Wrap it in a `SectionErrorBoundary`
- Find why it throws — a null-reference, an unexpected shape, a
  missing field — and make it defensive
- **Both** — defensive code plus a boundary, because one without the
  other leaves either the throw or the full-page failure

**1.3** If the error is outside all boundaries — in the page's own
top-level render:
- Make the top-level defensive
- Add a boundary at the right level
- **Never add a boundary around the critical-value urgent message**
  (S1 — it must always render)

**1.4** If the error is in the upload completion handler — in
`UploadForm.tsx` or the router after it redirects:
- Fix the handler
- Confirm the results page itself is not the source

**1.5 Add a regression test that fails if this recurs.** It has
returned three times. A test that would have caught it — asserting no
pageerror fires on a completed report — is worth more than any fix.

**PHASE 1 TESTS** (`tests/uploadfix-render.test.ts`):

Positive: the real report shape renders without throwing; every
parameter card renders its value, unit and one-liner; the summary
renders for a Pro fixture; an older v2-analysis report renders without
a summary section and without an error; a report with 40 parameters
renders within the height budget.

Negative — critical: **a pageerror never fires on a completed report**
(the core assertion); a render throw in one section shows a calm
boundary message, not a full-page error; a genuinely failed report
still shows its failure state (R1); a missing report still 404s (R1);
the critical-value urgent message is never inside a boundary.

Edge: a report where `reportSummary` is null renders without a summary
section and without throwing; a report with zero flagged parameters
renders the all-normal state; a report with one parameter renders; a
report whose analysis has unexpected extra fields does not throw.

Negative — critical: **a pageerror never fires on a completed report**
(assert via the journey spec's pageerror listener); a genuinely failed
report still shows its failure state (R1); a missing report still 404s
(R1); a completed report with a partial or unusual analysis shape
renders without throwing.

Edge: a report where `reportSummary` is null renders without a summary
section and without an error; a report with zero flagged parameters
renders; a report with 40 parameters renders within the height budget.

**Extend the journey spec with these additional assertions**, each
mimicking a specific thing the founder does manually:

**After analysis completes:**
- Every parameter card is `toBeVisible()` — not just present in the
  DOM, visible on screen
- The summary section is `toBeVisible()` for a Pro fixture
- **Zero pageerrors** — asserted from `page.on('pageerror')` bound at
  step 1, checked at the end
- Zero console errors

**As a free user** (separate fixture):
- Upload a report, wait for completion
- Assert results render — the Pro block is `toBeVisible()` even for a
  free user (it's the upsell, not a gate on the data)
- Assert every value, unit and flag is visible — free users are never
  shown blurred data
- Zero pageerrors

**Cold reload** — the error the founder sees may be specific to the
first render after a redirect:
- `page.reload()` immediately after the redirect lands
- Assert the page still renders correctly
- Assert zero pageerrors on the reload as well

**Navigate away and back:**
- Go to the dashboard, click the report card
- Assert it opens correctly a second time
- Assert zero pageerrors on this navigation too

**PHASE 1 PLAYWRIGHT:** the journey spec above — **the pageerror
listener from step 1 must fire zero events across the whole journey.**
This is the assertion that would have caught all three previous
regressions.

Gate: 3-part standard + the pageerror count asserted as zero. Commit:
"fix: results page render error on completed reports — fourth and
final".

---

## PHASE 2 — THE REGRESSION TEST THAT SHOULD HAVE EXISTED

**2.1** Add `e2e/results-no-pageerror.spec.ts` — a dedicated spec that
runs the upload journey with a pageerror listener from the very first
line and asserts the count is zero at the end.

**This is the test that would have caught this before each of the
three regressions.** It must be part of the permanent e2e suite, run
on every deploy.

**2.2** Confirm it covers both paths: a fresh upload and a cold reload
of an existing completed report.

Gate: spec green at both viewports. Commit: "test: permanent pageerror
regression spec for the upload journey".

---

## PHASE 3 — DOWNSTREAM SWEEP

**3.1** The doctor PDF still generates — confirm a real download fires.

**3.2** The comparison page opens a completed report — confirm no
pageerror.

**3.3** The annual review opens completed reports — confirm no
pageerror.

**3.4** Mobile density budgets unchanged.

Gate: full regression. Commit: "uploadfix: downstream sweep".

---

## PHASE 4 — VERIFICATION AND DEPLOY

**4.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**4.2 Deploy:**
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**4.3 Founder checklist — ONE THING, checked immediately:**

With `wrangler tail` running, upload a report and wait for analysis to
complete. **Does the error appear?**

If yes — paste the tail output. This session has not succeeded.
If no — the fix held.

**That is the only check that matters. Do not do a longer walk until
this one passes.**

**4.4** Update `PROJECT_CONTEXT.md`: the actual root cause, why the
three previous fixes missed it, and the permanent pageerror regression
spec as a standing requirement.

**4.5** Write `UPLOADFIX_REPORT.md` with the reproduced error, the
actual stack trace, and whether the founder confirmed it fixed. Push
to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not fix anything without first reproducing the actual error
- Must not mask a genuine 404 or failure
- Must not add a boundary around the critical-value urgent message
- Must not claim success without the founder confirming the error
  is gone
- Must not edit any frozen file
