# ReadMyReport — Three Regressions That Have Already Been "Fixed"

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–5
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## ⚠️ READ THIS FIRST — WHY THIS SESSION IS DIFFERENT

**Every finding in this prompt was reported as fixed by an earlier
session and is still broken in production.**

| Finding | "Fixed" by | Still broken |
|---|---|---|
| False upload error | RESULTSFIX, then FIXES4 | Yes — twice |
| Consents missing at signup | FIXES4 Phase 5 | Yes |
| Pro upsell invisible | FIXES4 finding K | Yes |
| Report list gone from Dashboard | FIXES5 Phase 2 moved it there | **Now missing entirely** |
| Patient name not shown | FIXES2 extract, FIXES4 render | Partially — one report of two |
| Toggle defaults not on | FIXES4 Phase 4 | Yes |
| Pricing page shows the wrong price | — new — | ₹299 shown, ₹199 charged |

In each case a session ran tests, the tests passed, and the founder
found the thing still broken by using the product.

**That means the tests are testing something other than what the
founder experiences.** Passing tests are not evidence here — they have
already passed twice while these stayed broken.

### The rule this session works under

**Do not reapply the previous fix.** For each finding:

1. **Read what the previous session actually changed**, and state it
2. **Determine why that change did not work** — is it not deployed, not
   reached, overridden elsewhere, or was the diagnosis wrong?
3. Fix the real cause
4. **Add a regression test that would fail if this recurs** — these
   have each returned once already
5. **Verify against the live deployment**, not only in tests

**If a finding cannot be verified live, report it UNPROVEN.** Do not
describe it as fixed. That is how it has been described twice before.

---

## THE THREE FINDINGS — VERBATIM

**A.** *"When I tried to upload one report, it gave an error again. It
said 'we couldn't load this report. Try again'. But when I went to my
dashboard, I could see the report already available there."*

**The live tail proves the upload succeeded:**
```
POST /api/reports - Ok @ 12:44:08
GET /results/REDACTED?processing=true - Ok @ 12:44:08
```
**No error is logged.** The pipeline worked and the report appeared on
the dashboard. This is a client-side rendering problem on the
processing screen, not a pipeline failure.

**B.** *"During registration, I did not see any option to select or
see selected option for all the choices like Analyze my reports, Save
my history, Email me my results, Results assistant. These are all Off
by default."*

FIXES4 Phase 5 built consents-at-signup. **They are not appearing.**

**C.** *"Pro option is still not clearly visible."*

FIXES4 finding K addressed the contrast. **It is still not visible.**

**D.** *"Now, there is no place to view the uploaded reports. Earlier,
it was available in /dashboard but not now."*

**This is a regression from FIXES5**, which deliberately moved the
report list **to** the Dashboard and removed it from Profile so there
would be exactly one place to find reports. There is now **none**.

**E.** *"Multiple uploaded reports must be displayed with names, and
date. Name is not working but the test date is displayed correctly.
For name, earlier, it showed name only for 1 of 2 reports."*

FIXES2 extracts `patient_name` from both PDFs and images; FIXES4 fixed
the card rendering. **The date works; the name does not.** That it
previously appeared on one report of two suggests extraction succeeds
sometimes — **establish whether the value is null in the database or
stored but not rendered.** They need different fixes.

**F.** *"It was decided earlier to have the default setting values on
the signup form but it's still not there and toggle to be switched on
is not done by default."*

**Two separate things, and they must not be conflated:**
- **Newsletter and retest reminders** should default **on** for
  entitled users — FIXES4 Phase 4. If they are off, that is a bug.
- **The three privacy consents** must be **presented and unticked**
  (R1). Under DPDP, pre-ticking means nobody consented. If those are
  off, that is **correct** — the bug is that they are not presented at
  signup at all (finding B).

**G. The pricing page shows the wrong price.**

The founder made a live test payment. **Razorpay charged ₹199 and the
checkout displayed ₹199 — both correct.** But `/pricing` renders:

> Most popular · **Founding rate**
> Pro — For keeping track over time.
> **₹299 per month**
> *Founding pricing is locked for the life of your subscription. The
> founding window closes 30 September 2026.*

**The card is labelled "Founding rate" while displaying the standard
price.** The founding-window logic in `lib/payments/plans.ts` picks
the ₹199 plan correctly for checkout — **the pricing page is not
using it.**

This is a trust problem, not a display bug. A visitor comparing the
page to their bank statement sees a discrepancy. And the fault likely
inverts after 30 September, so both sides of the window need checking.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — the truth
rules, frozen-file rules, S1–S8, the design system, and the lessons
from RESULTSFIX, FIXES3 (62–66), FIXES4 and FIXES5. **Then read
`RESULTSFIX_REPORT.md` and `FIXES4_REPORT.md` specifically** — they
describe fixes that did not hold, and understanding why is the point
of this session. Then read:
`app/(auth)/` — the signup flow in full, `app/consent/page.tsx`,
`app/(app)/upload/page.tsx`, `components/UploadForm.tsx`,
`app/(app)/results/[id]/page.tsx` — the processing state,
`components/LockedSection.tsx` and the Pro upsell components,
`lib/entitlements.ts`, `app/globals.css` (the `@theme` block),
`locales/en.json`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the real
root cause, fix the cause, rerun that gate. After five genuine attempts
on one failure, log it in `PROJECT_CONTEXT.md` Open items and continue.
Do not abandon a phase before five attempts, and do not spend more than
five on one failure. **Never delete a failing test. Never weaken an
assertion. Never skip a test. Never change an expected value to match
wrong output.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` stays 22/22 + canary.

**Tailwind v4** — tokens in `app/globals.css` under `@theme`. Never
create `tailwind.config.ts`.

**Design system:** botanical-green accent, paper background, ink text,
Fraunces headings, Source Sans 3 body, **red ONLY for critical medical
values** — never on a Pro upsell. Mobile-first, 44px touch targets, no
horizontal scroll at 390px.

---

## ⛔ RULES SPECIFIC TO THIS SESSION

**R1. CONSENT IS AN AFFIRMATIVE ACT.** The privacy consents must be
**presented** at signup and **never pre-ticked**. Under India's DPDP
Act, consent for processing health data requires a clear affirmative
action.

**R2. DO NOT MASK REAL ERRORS.** Fixing the false upload error must
not hide a genuine 404 or a genuinely failed report.

**R3. RED IS RESERVED FOR CRITICAL MEDICAL VALUES.** Making the Pro
block visible must not reach for the alert palette.

**R4. VERIFY LIVE OR REPORT UNPROVEN.** No finding here may be
described as fixed on the strength of a passing test alone.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence (lessons 55–58) applies in full.** Every
Playwright assertion uses `toBeVisible()`, asserts a specific expected
string, or verifies a real interaction outcome. **DOM presence is not
sufficient** — an element inside a collapsed parent, hidden by CSS, or
at zero height is present and invisible. That distinction is very
likely why these three passed while broken.

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

### Journey specs — mandatory

**`e2e/regressions-signup-journey.spec.ts`** at 390×844 **and**
1280×800:
1. Open `/signup` **by clicking** from the homepage — not `goto`
2. **Assert all three privacy consents are visible** (finding B)
3. **Assert none is pre-ticked** (R1)
4. Assert signup cannot complete without an explicit choice on the
   analysis consent
5. Complete signup, **assert a `user_consents` row was actually
   written** — not merely that the UI rendered
6. `page.reload()` on Settings — assert the chosen state shows
7. Zero console errors collected from the start

**`e2e/regressions-upload-journey.spec.ts`** at both viewports:
1. Sign in, navigate to `/upload` **by clicking**
2. Upload a fixture
3. **Assert the processing state appears and NEVER an error state**
   (finding A)
4. Wait for completion, assert results render
5. Assert the report appears on the dashboard
6. `page.reload()` on the results page — assert it renders
7. **Separately: assert a genuinely missing report still 404s and a
   `failed` report still shows failure** (R2)
8. Zero console errors

**`e2e/regressions-pro-journey.spec.ts`** at both viewports:
1. Sign in as a **free** fixture with a completed report
2. Open the report by clicking
3. **Assert the Pro upsell block is visible and assert its actual text
   content** (finding C) — not merely that the element exists
4. Assert it does not use the critical-red token
5. Assert every value, unit, range and flag is still visible — **free
   users are never shown blurred data**
6. `page.reload()` and re-assert
7. Zero console errors

**`e2e/regressions-dashboard-journey.spec.ts`** at both viewports —
**findings D, E and G as a connected walk, which is how the founder
encountered them:**
1. Sign in as a fixture with **two reports, one carrying a
   `patient_name` and one without**
2. Navigate to the Dashboard **by clicking**
3. **Assert the report list is visible and `toHaveCount(2)`**
   (finding D)
4. **Iterate both cards with `.all()`** and assert each shows a
   labelled date — "Tested …" or "Uploaded …", never a bare date
5. **Assert the card with a stored name shows it, and the card without
   shows nothing** — not "null", not a placeholder (finding E)
6. Navigate to Profile by clicking — **assert no report list**
   (FIXES5's decision must hold)
7. Navigate to `/pricing` by clicking — **assert the displayed monthly
   price equals what `amountFor()` returns for today**, and that the
   "Founding rate" label and the price agree (finding G)
8. `page.reload()` on the Dashboard — assert the list is still there
   and still correct
9. Zero console errors collected from the start

**Rules:** collect console errors from load and assert empty at the
end; `toHaveCount(n)` for exact counts; iterate with `.all()` and
assert every item; anything a human does with a click is a click, not
a `goto`; **every journey includes a `page.reload()`**.

**Part 3 — verifiers, every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest, `site-coverage` 0 orphans, `mobile-density` within budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree. **If a session is running, STOP.** `prompts/EMAILS.md` is
the companion session and must not run concurrently — both touch the
signup and confirmation flow.

---

## 🔄 ROLLBACK

```bash
git tag pre-regressions && git push origin pre-regressions
```
Revert:
```bash
git reset --hard pre-regressions
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** after five genuine attempts: `verify:pii` below
22/22; a consent pre-ticked anywhere; a fix that masks a real 404 or
failure.

---

## PHASE 0 — PRE-FLIGHT AND ARCHAEOLOGY

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read.

**0.3 The archaeology — this phase is the point of the session.** For
each of the three findings, state factually:

- **What did the previous session actually change?** Name the files
  and the commits.
- **Is that change present in the deployed code?** Check, do not
  assume.
- **Is the changed code reached at runtime?** A consent component that
  exists but is rendered on a route the signup flow does not use would
  pass every test and never appear.
- **What did the previous session's test assert**, and why did it pass
  while the behaviour stayed broken?

**Paste all of it.** Three sessions have failed here by reapplying a
fix without answering these questions.

**0.4** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. Known environmental failures: `batch2-phase1`
live-DB tests (lesson #35) and the invoice-counter tests the founder's
real invoices advanced past.

**0.5 Query the live consent records.** The founder registered
`hdixit@rediffmail.com` and completed signup. **If no `user_consents`
rows exist for that account, the flow is not reaching the recording
step** — which tells us the consents are not merely invisible, they
are absent:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('user_consents').select('*')
  .order('created_at',{ascending:false}).limit(20)
  .then(({data,error}) => console.log(error || JSON.stringify(data,null,2)));
"
```

**Do not delete the founder's test accounts.**

**0.6** Tag: `git tag pre-regressions && git push origin pre-regressions`

Commit: "regressions: pre-flight and archaeology".

---

## PHASE 1 — THE FALSE UPLOAD ERROR (finding A)

**1.1** This has been fixed twice and returned twice. **From Phase
0.3, state why.** Do not reapply.

The live tail proves the upload succeeds and nothing errors
server-side. The failure is client-side on the processing screen.

**1.2** A report not yet readable must render the **processing**
state. **Only a genuine failure (`status = 'failed'`) or a genuinely
missing report (404) may show an error** (R2).

**1.3 Add a regression test that fails if this recurs.** It has
returned twice; a test that would have caught it is worth more than
the fix.

**PHASE 1 TESTS** (`tests/regressions-upload.test.ts`):

Positive: a queued report renders processing; a complete report
renders results; a failed report renders its failure state.

Negative — critical: a report requested immediately after creation
shows **processing, never an error** (assert); a genuinely missing
report still returns 404; a `failed` report still shows failure —
**the fix must not mask real errors** (R2).

Edge: a report readable one second after creation; a report whose
status changes while the page is open; a directly-visited results URL
for a still-processing report; a report that fails after the page has
loaded.

**PHASE 1 PLAYWRIGHT:** the upload journey spec above.

Gate: 3-part standard. Commit: "fix: processing state never shows a
false error, with a regression test".

---

## PHASE 2 — CONSENTS AT SIGNUP (finding B)

**2.1** FIXES4 Phase 5 built this. From Phase 0.3 and 0.5, state
whether it is **built but not rendered**, **rendered on an unused
route**, or **rendered but not recording**.

The consent query in 0.5 is decisive: no rows means the flow never
reaches the recording step.

**2.2** All three privacy consents appear on the signup flow the user
actually walks, clearly explained, **never pre-ticked** (R1).

**2.3** Settings then becomes a place to change a decision already
made — not somewhere a toggle is discovered by accident.

**2.4 Assert the recording, not just the rendering.** A test that
checks the checkbox appears would pass while nothing is written. The
test must assert a `user_consents` row exists after signup.

**PHASE 2 TESTS** (`tests/regressions-consent.test.ts`):

Positive: the signup flow presents all three consents with
explanations; completing signup writes `user_consents` rows with
timestamps; Settings reflects them.

Negative — critical: **no consent is pre-ticked** (assert each renders
unchecked); signup cannot complete without an explicit choice on the
analysis consent; **the recording step actually runs** (assert a row
is written, not merely that the UI rendered).

Edge: declining is possible and handled honestly; an existing user is
not re-prompted; consents survive a reload; a user who abandons signup
midway leaves no partial consent rows.

**PHASE 2 PLAYWRIGHT:** the signup journey spec above.

Gate: 3-part standard + `verify:rls` 7/7. Commit: "fix: consents
presented and recorded on the signup flow the user walks".

---

## PHASE 3 — PRO UPSELL VISIBILITY (finding C)

**3.1** FIXES4 finding K addressed the contrast and it is still not
visible. **From Phase 0.3, state what changed and why it did not
work.**

The founder's original description: the background is very faded and
only some faded lines are visible.

**3.2** Increase contrast so the offer is legible against the paper
background. **Calm, never red** (R3) — this is an upsell, not an
alert. Use the botanical accent at a weight that reads.

**3.3 Verify at 390px against the actual page background**, not in
isolation. A component that looks fine on white may vanish on paper.

**3.4** The test must assert the **rendered text content is visible**,
not that the element exists. An element at low opacity is present and
unreadable — which is very likely why this passed before.

**PHASE 3 TESTS** (`tests/regressions-pro-block.test.ts`):

Positive: the Pro block renders with legible contrast; its text
content is visible.

Negative — critical: it does not use the critical-red token (assert);
a Pro user does not see the upsell; free users still see all their own
data unblurred.

Edge: it renders at 390px without horizontal scroll; it does not push
the page over its height budget; it renders correctly inside a
collapsed accordion if placed there.

**PHASE 3 PLAYWRIGHT:** the Pro journey spec above.

Gate: 3-part standard + mobile-density budget. Commit: "fix: legible
Pro upsell block, asserted by visible text".

---

## PHASE 4 — THE REPORT LIST (finding D)

**4.1 This is a regression from FIXES5**, which moved the list to the
Dashboard and removed it from Profile. **Read what FIXES5 actually
changed** before touching anything — the list may be present but not
rendering, filtered to nothing, or removed from both surfaces by
mistake.

**4.2** The Dashboard owns the report list — that decision stands and
is research-backed. Restore it there. **Do not put it back on
Profile**, which would reintroduce the duplication FIXES5 removed.

**4.3** Check the person selector from ACCOUNT is not filtering the
list to empty — if a family person is selected by default and matches
no reports, the list would render as legitimately empty.

**PHASE 4 TESTS** (`tests/regressions-report-list.test.ts`):

Positive: a user with reports sees them on the Dashboard; each row
shows its labelled date; the count matches the database.

Negative — critical: the list does not appear on Profile (assert
absence — FIXES5's decision stands); a user with reports never sees an
empty state; the person selector does not filter a single-user account
to nothing.

Edge: a user with zero reports sees the empty state; a user with a
family member selected sees that person's reports; a report still
processing appears with its processing state.

**PHASE 4 PLAYWRIGHT:** sign in, navigate to the Dashboard **by
clicking**, assert the report list is `toBeVisible()` and
`toHaveCount(n)` matching the fixture; `page.reload()` and re-assert.

Gate: 3-part standard. Commit: "fix: restore the report list on the
Dashboard".

---

## PHASE 5 — PATIENT NAME ON REPORT CARDS (finding E)

**5.1 Establish the cause before fixing.** Query the founder's live
reports and state whether `patient_name` is null or populated:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('reports')
  .select('id,status,report_date,patient_name,lab_name,input_kind,created_at')
  .order('created_at',{ascending:false}).limit(10)
  .then(({data,error}) => console.log(error || JSON.stringify(data,null,2)));
"
```

**Null means extraction failed. Populated means rendering failed.**
They need different fixes and the query is decisive.

**9.2 If extraction is failing**, read
`supabase/functions/_shared/report-meta.ts` and the vision extraction.
The founder's Medplus report prints `Name HIMANSHU DIXIT` clearly.
**Do not invent a name for a report where extraction genuinely
found none** — show nothing rather than a placeholder.

**5.3 If rendering is failing**, fix the card. FIXES4 addressed this
and it has partially returned.

**9.4** The date renders correctly, so the card is reading *something*
from the report row — that narrows where to look.

**PHASE 5 TESTS** (`tests/regressions-patient-name.test.ts`):

Positive: a report with `patient_name` shows it on the card; a report
without shows nothing.

Negative — critical: a null name renders **nothing** — never "null",
"Unknown" or a placeholder (assert); no name is invented for a report
where extraction found none; the date continues to render correctly.

Edge: a name with non-ASCII characters renders; a very long name
truncates without breaking the card at 390px; a report for a family
member shows their name, not the account holder's.

**PHASE 5 PLAYWRIGHT:** **iterate every report card** and assert each
shows a labelled date; a card with a name shows it visibly.

Gate: 3-part standard + the live query pasted. Commit: "fix: patient
name on report cards".

---

## PHASE 6 — TOGGLE DEFAULTS (finding F)

**6.1 Two categories, handled differently** — see finding F above.

**Newsletter and retest reminders default ON** for entitled users.
FIXES4 Phase 4 built this. Verify it works and, if not, why.

**The three privacy consents stay OFF** and are presented at signup
(R1, Phase 2). **Do not default these on** regardless of how the
founder's request is worded — under DPDP, consent for processing
health data requires an affirmative act, and pre-ticking means nobody
consented. **State this reasoning plainly in the report.**

**6.2** Check whether the founder's newly-registered account has the
correct defaults, or whether the defaults only apply to new rows
created after a specific migration.

**PHASE 6 TESTS:**

Positive: a new entitled user has newsletter and reminders on; both
persist across a reload.

Negative — critical: the three privacy consents are **not** pre-ticked
anywhere (assert); the results assistant does not default on — it
sends data to Gemini and requires consent.

Edge: an existing user's stored choices are **not** overwritten by the
defaults (assert — changing a default must never silently change
someone's decision); a free user sees the correct locked state.

Gate: 3-part standard. Commit: "fix: newsletter and reminder defaults;
consents remain affirmative".

---

## PHASE 7 — THE PRICING PAGE PRICE (finding G)

**7.1** `/pricing` shows ₹299 on a card labelled "Founding rate" while
checkout correctly charges ₹199.

**7.2 One source of truth.** The pricing page must derive its price
from **`amountFor()` in `lib/payments/plans.ts`** — the same function
checkout uses. Not a hardcoded value, not a parallel calculation.

**7.3 Check both sides of the window.** Before 30 September 2026 the
page must show the founding rate; after, the standard rate — and
checkout must match in both cases. **A test that only covers today
would pass while the page breaks in October.**

**7.4** The same check applies to annual, and to the global USD
prices.

**PHASE 7 TESTS** (`tests/regressions-pricing.test.ts`):

Positive: before the cut-off, `/pricing` shows ₹199 monthly and
₹1,499 annual for India; the displayed price equals `amountFor()` for
the same date and currency.

Negative — critical: the page does **not** hardcode any amount (assert
by grep); the displayed price never differs from what checkout would
charge for the same date (assert both derive from the same function);
a non-India visitor sees no INR.

Edge: exactly `2026-09-30T23:59:59+05:30` shows founding pricing;
`2026-10-01T00:00:01+05:30` shows standard; the card label matches the
price shown — a "Founding rate" badge must not appear above a standard
price.

**PHASE 7 PLAYWRIGHT:** `/pricing` shows ₹199 `toBeVisible()`; the
"Founding rate" label and the price agree; zero console errors.

Gate: 3-part standard + `verify:seo` 100%. Commit: "fix: pricing page
derives its price from the same source as checkout".

---

## PHASE 8 — DOWNSTREAM SWEEP

**8.1** The free-tier gate still fires — the founder uploaded two
reports before subscribing, so a third as a free user should have been
gated. State whether it was.

**8.2** The processing screen change does not affect the multi-page
review step added by MULTIPAGE.

**8.3** The consent change does not break the existing consent screen
for users who already consented.

**8.4** Mobile density budgets after the Pro block change.

Gate: every row addressed + full regression. Commit: "regressions:
downstream sweep".

---

## PHASE 9 — VERIFICATION AND DEPLOY

**9.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**5.2 Regression matrix — every row needs live evidence, not a
passing test:**

| Finding | Check | Result |
|---|---|---|
| A | Processing state never shows a false error | |
| A | Genuine 404 and failure states preserved | |
| A | Regression test present that would catch recurrence | |
| B | Three consents visible on the signup flow | |
| B | None pre-ticked | |
| B | `user_consents` rows actually written | |
| C | Pro block text visible, not merely present | |
| C | Not using the critical-red token | |
| D | Report list visible on the Dashboard | |
| D | Still absent from Profile | |
| E | Patient name shown where stored, nothing where null | |
| F | Newsletter and reminders default on | |
| F | Privacy consents remain unticked | |
| G | Pricing page price equals what checkout charges | |
| G | Correct on both sides of 30 Sep 2026 | |
| — | Free users still see all their data unblurred | |
| — | verify:pii 22/22 + canary | |

**9.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**5.4 Founder checklist — three things, and he should check them
immediately after deploy rather than at the end of a longer walk:**
1. Open `/signup` — are the three consents visible, and unticked?
2. Upload a report — does the processing screen appear with **no**
   error?
3. Open a report as a free user — is the Pro block legible?

**Each of these has been reported fixed before and was not. If any
still fails, say so plainly in the report rather than claiming
success — that is precisely what produced this session.**

**9.5** Update `PROJECT_CONTEXT.md`: for each finding, the actual root
cause and **why the previous fix did not hold**. That explanation
matters more than the fix itself.

**9.6** Write `REGRESSIONS_REPORT.md` with the matrix, the Phase 0.3
archaeology, and anything reported UNPROVEN. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not reapply a previous fix without explaining why it failed
- Must not pre-tick any privacy consent
- Must not mask a genuine 404 or failure
- Must not use the critical-red token on the Pro upsell
- Must not touch the email paths — that is the companion session
- Must not put the report list back on Profile
- Must not invent a patient name where extraction found none
- Must not default the three privacy consents to on
- Must not hardcode a price on the pricing page
- Must not assert DOM presence where visibility is what matters
- Must not delete the founder's test accounts
- Must not edit any frozen file
- Must not report a finding fixed without live evidence
