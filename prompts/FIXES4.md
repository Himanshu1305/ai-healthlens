# ReadMyReport — Invoice Attribution, Emails, Consent at Signup, and Annual Review

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–11
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

The founder completed the first end-to-end payment walk on the live
product: registered a fresh account, confirmed it, uploaded reports,
subscribed on the ₹199 founding monthly plan, and cancelled.

**The payment layer itself works.** `profiles.plan` flipped to `pro`,
`subscription_status` is `active`, the invoice numbered
`RMR/26-27/0001`, and the GST maths foots exactly — ₹168.64 taxable +
₹30.36 IGST = ₹199 gross.

**Everything around it is broken.** The invoice is orphaned from the
user who paid for it. Three emails that should have sent did not. And
several findings from earlier sessions have resurfaced.

---

## THE LIVE EVIDENCE — READ THIS BEFORE DIAGNOSING

The founder queried the production invoice row directly:

```json
{
  "invoice_no": "RMR/26-27/0001",
  "user_id": null,               ← ORPHANED
  "payment_id": "pay_TWOtCpsabrcbVV",
  "subscription_id": null,       ← but the profile says "active"
  "order_id": "order_TWOpwj0Fwl7qwi",
  "tax_mode": "IGST",
  "gross_amount": 199,
  "taxable_value": 168.64,
  "igst": 30.36,
  "buyer_name": null,            ← GST-incomplete
  "buyer_country": null,
  "buyer_state": null,
  "buyer_state_code": null,
  "line_items": [{ "sac": "998439", "amount": 199,
                   "description": "ReadMyReport Pro" }]
}
```

And the profile:
```json
{ "plan": "pro", "subscription_status": "active" }
```

**Three distinct problems visible in one row:**

1. **`user_id` is null.** The invoice is not linked to the account
   that paid. This is why the Settings → Invoices section says *"You
   don't have any invoices yet"* — the query filters by user and finds
   nothing. It is also why no PDF was attached to the Pro email.

2. **`subscription_id` is null while `order_id` is set**, yet
   `profiles.subscription_status` is `active`. Two code paths disagree
   about what was bought. **A one-time order does not auto-renew** — if
   this is the real state, that subscriber will never be billed again.

3. **Every buyer field is null.** The tax mode defaulted to IGST
   rather than being derived from a declared place of supply. **A GST
   invoice without a buyer name and place of supply is incomplete.**
   The `CheckoutRegionModal` either did not appear or its values never
   reached the invoice.

---

## THE FINDINGS — VERBATIM

**A.** *"Invoices — You don't have any invoices yet. They appear here
after a payment."* (The invoice exists in the database.)

**B.** *"Invoice pdf is not attached"* to the Pro email.

**C.** *"After confirmation, welcome email is not delivered."*

**D.** *"2 cancellation emails received at the same time"* — both from
Razorpay. *"No email from readmyreport."*

**E.** *"Logo and ReadMyReport are not in the same line. ReadMyReport
is below logo."*

**F.** *"/dashboard is still not available in nav under account or
anywhere else."* — ACCOUNT reported building this. It is not there.

**G.** *"Send me the newsletter toggle in /profile should be enabled by
default."* Resolved in discussion: newsletter and retest reminders
default **on**; the three privacy consents move to signup — see Phase 5.

**H.** *"I tried to upload 2 reports but both were rejected with the
error 'We couldn't load this report'"* — *"but on clicking /dashboard,
I can see both the reports."*

**I.** *"There should be an option to go back to see all the reports.
Currently I need to click the browser back button."*

**J.** *"'4 results we couldn't compare to a range' is incorrect. This
does not provide the reason. The reason is provided below but not
here."*

**K.** *"'Pro — Understand your whole report' is not clearly visible as
the background colour is very faded."*

**L.** *"/pricing does not show annual price. We need to show free,
monthly, annual and founding member plans."*

**M.** *"My report clearly mentions Age 46, Sex Male. I expect the
questions to be created considering these but look at the absolutely
nonsense questions created."*

**N.** *"For HbA1c, still a single value is displayed. Values are
different for diabetic and non-diabetic. My reading is 6.9."*

**O.** *"/annual-review — this is another disaster."* Detail in Phase 9.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, S1–S8, the design system, and the lessons
from REDESIGN (55–58), FIXES3 (62–66), BRANDING (67–70) and ACCOUNT.
Then read `SESSION_A_REPORT.md`, `BRANDING_REPORT.md` and
`ACCOUNT_REPORT.md`. Then read:
`app/api/payments/verify/route.ts`, `app/api/razorpay-webhook/route.ts`,
`app/api/checkout/subscription/route.ts`,
`app/api/checkout/lifetime/route.ts`, `lib/payments/` in full,
`components/CheckoutRegionModal.tsx`, `lib/invoices/` in full,
`lib/email/` — every template and its caller,
`components/SiteHeader.tsx` and the account-menu component,
`app/(app)/settings/page.tsx`, `app/(app)/profile/page.tsx`,
`app/(auth)/` — the signup and consent flow,
`app/(app)/upload/page.tsx`, `components/UploadForm.tsx`,
`app/(app)/results/[id]/page.tsx`, `lib/results/summary.ts`,
`lib/questions/generate.ts`, `lib/questions/combinations.ts`,
the current analysis prompt, `app/(marketing)/pricing/page.tsx`,
`app/annual-review/`, `content/parameters/data.ts` (HbA1c entry),
`lib/entitlements.ts`, `locales/en.json`, `app/globals.css`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the real
root cause, fix the cause, rerun that gate. After five genuine attempts
on one failure, log it in `PROJECT_CONTEXT.md` Open items and continue.
Do not abandon before five; do not spend more than five. **Never delete
a failing test. Never weaken an assertion. Never skip a test. Never
change an expected value to match wrong output.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` stays 22/22 + canary.

**Tailwind v4** — tokens in `app/globals.css` under `@theme`. Never
create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, **Inter banned**, status =
colour + icon + text, **red ONLY for critical medical values**,
mobile-first, 44px touch targets, no horizontal scroll at 390px.

---

## ⛔ SAFETY AND COMPLIANCE RULES (absolute)

**S1.** A critical value is never collapsed, tabbed, gated, blurred or
wrapped in an error boundary.

**S2.** The AI never decides a flag.

**S3. CONSENT IS AN AFFIRMATIVE ACT.** The three privacy consents
cover processing health data with an AI. Under India's DPDP Act that
requires a clear affirmative action. **They must never be pre-ticked**,
in Settings or at signup. Phase 5 makes them prominent at signup so the
user decides deliberately — that is the fix, not defaulting them on.

**S4.** Newsletter and retest reminders may default **on** for
entitled users. These are preferences, not health-data consent.

**S5.** No diagnosis, no medication names, no doses, no prediction
about the reader, no claim about what doctors generally think.

**S6.** Data is never blurred for the user it belongs to.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence (lessons 55–58) applies in full.** Every
Playwright assertion uses `toBeVisible()`, asserts a specific expected
string, or verifies a real interaction outcome.

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

### Journey specs — mandatory

**`e2e/fixes4-payment-journey.spec.ts`** at 390×844 **and** 1280×800 —
the founder's actual walk, with mocked Razorpay:
1. Sign in as a free fixture
2. Navigate to `/pricing` **by clicking** — assert free, monthly,
   annual and founding options are all **visible** (finding L)
3. Start checkout — assert the region modal appears and requires a
   place of supply
4. Complete a mocked payment
5. **Assert `profiles.plan` is `pro` AND the invoice row has a
   non-null `user_id`, `buyer_name` and `buyer_state`** — finding A
6. Navigate to Settings by clicking — **assert the invoice appears and
   downloads** (`page.waitForEvent('download')`)
7. **`page.reload()`** — assert still Pro, invoice still listed
8. Cancel — assert access persists to period end
9. Assert zero console errors collected from the start

**`e2e/fixes4-nav-journey.spec.ts`** — sign in, assert the **Dashboard
link is visible in the nav** (finding F), click it, open a report,
assert a **back-link to the report list is visible** (finding I), click
it, assert the list renders. `page.reload()` and re-assert the nav.

**`e2e/fixes4-upload-journey.spec.ts`** — sign in as a **free**
fixture with zero reports, upload a fixture, **assert the processing
state appears and never an error state** (finding H), wait for
completion, assert results render. Then upload a second report.
**Attempt a third — assert the 402 gate fires with the plan-limit
message, not the rate-limit message and not a generic error.** This is
the conversion moment and it has never been walked end to end in a
spec. `page.reload()` and re-assert the gate still shows.

**`e2e/fixes4-deletion-journey.spec.ts`** — **the founder is about to
test this manually; the spec must cover it first.**
1. Sign in as a fixture with reports, a subscription and an invoice
2. Delete a single report — assert it disappears from the list, then
   `page.reload()` and assert it is still gone
3. Delete the account through Settings, with its confirmation step
4. **Assert the cascade against the live database:** the auth user,
   profile, reports, report_parameters, analyses, consents, family
   members and stored files are all gone
5. **Assert invoices and payments SURVIVE** — they are retained for
   tax compliance, which is lawful and correct. **A test asserting
   they are deleted would be wrong.**
6. Assert no orphaned row remains in any table referencing the deleted
   user (assert per table, not a sample)
7. Assert the deletion confirmation email sends

**Rules:** collect console errors from load and assert empty at the
end; `toHaveCount(n)` for exact counts; iterate with `.all()` and
assert every item; anything a human does with a click is a click, not
a `goto`; **every journey includes a `page.reload()`**.

**Email testing.** Emails cannot render in Playwright. Test the
template functions: assert the rendered HTML contains expected
strings, that stripping every `<img>` leaves it comprehensible, and
**that each template has exactly one live caller** (assert by grep).

**Part 3 — verifiers, every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest, `site-coverage` 0 orphans, `mobile-density` within budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, ACCOUNT commits present. **If a session is running, STOP.**
`prompts/DOCGATE.md` is queued and must not run concurrently.

---

## 🔄 ROLLBACK

```bash
git tag pre-fixes4 && git push origin pre-fixes4
```
Revert:
```bash
git reset --hard pre-fixes4
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** after five genuine attempts: `verify:pii` below
22/22; a payment path that grants without signature verification; a
consent pre-ticked anywhere; an invoice still orphaned after the fix.

---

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
Record exact counts. The 3 `batch2-phase1` live-DB failures are
pre-existing (lesson #35).

**0.4 Reproduce against live data.** The founder's test account is
still present — **do not delete it, it is the only real payment
record.** Query and paste:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
Promise.all([
  sb.from('invoices').select('*').order('created_at',{ascending:false}).limit(3),
  sb.from('payments').select('*').order('created_at',{ascending:false}).limit(3),
  sb.from('profiles').select('id,plan,subscription_id,subscription_status,buyer_state,buyer_country,newsletter').order('created_at',{ascending:false}).limit(3),
]).then(r => r.forEach((x,i) =>
  console.log(['invoices','payments','profiles'][i],
    JSON.stringify(x.error || x.data, null, 2))));
"
```

**Then state, factually:**
- Where in the payment path should `user_id` be written to the invoice,
  and why was it not?
- Was this a subscription or a one-time order? **`subscription_id` is
  null but the profile says active — reconcile which is true.**
- Where should the buyer fields come from, and where were they lost?
- Which email templates exist, and which have live callers?

**A fix without a reproduced cause is a guess.** Findings F and G were
both reported fixed by earlier sessions and are not.

**0.5** Tag: `git tag pre-fixes4 && git push origin pre-fixes4`

Commit: "fixes4: pre-flight and live reproduction".

---

## PHASE 1 — INVOICE ATTRIBUTION (findings A, B)

**1.1** Write `user_id` onto the invoice at issue time. Read the
`issue_invoice` RPC and the verify path — the user is known at that
point, so establish why it is not being passed.

**1.2** Write the buyer fields — name, country, state, state code —
from the place of supply declared in `CheckoutRegionModal`. **A GST
invoice without these is incomplete.** If the modal is not appearing or
its values are not reaching the invoice, fix that; do not paper over it
by defaulting.

**1.3 Reconcile subscription versus order.** `subscription_id` is null,
`order_id` is set, and the profile says `active`. Determine which path
actually ran and make the two agree. **If a subscription was intended
but an order was created, that subscriber will never auto-renew** —
this is a revenue bug, not a cosmetic one.

**1.4 Backfill the founder's existing invoice** so it appears in
Settings. Write it as an idempotent script, dry-run by default, that
sets `user_id` and the buyer fields from the associated payment. **Do
not invent a buyer name** — if the place of supply was never captured,
say so and leave those fields null rather than guessing.

**1.5** Confirm the invoice then appears in Settings → Invoices and
downloads as a real PDF.

**PHASE 1 TESTS** (`tests/fixes4-invoice.test.ts`):

Positive: a new payment produces an invoice with non-null `user_id`;
buyer fields are populated from the declared region; the invoice
appears in that user's Settings; the PDF downloads.

Negative — critical: an invoice is **never** created with a null
`user_id` when a user is known (assert); the backfill does not invent
a buyer name; a user cannot see another user's invoice (RLS assertion);
`subscription_id` and `subscription_status` never disagree.

Edge: a guest checkout with no user — state the intended behaviour and
assert it; a payment where the region modal was skipped fails clearly
rather than issuing an incomplete invoice; the backfill run twice
changes nothing the second time.

**PHASE 1 PLAYWRIGHT:** after a mocked payment, Settings shows the
invoice and **a real download event fires**.

Gate: 3-part standard + the backfill dry-run output pasted + the
founder's invoice visible. Commit: "fix: invoices attributed to the
paying user with a complete place of supply".

---

## PHASE 2 — THE THREE MISSING EMAILS (findings B, C, D, E)

**2.1 The welcome email never arrived** despite BRANDING wiring it to
fire on confirmation. Diagnose: is the trigger bound? Does it fire and
fail? Does it fail silently?

BRANDING deliberately did not send test emails to protect the new
sending domain — **which means this template has never been delivered
to a real inbox.** Verify by sending exactly one real email, not a
batch.

**2.2 The invoice PDF was not attached** to the Pro email. Once Phase
1 fixes attribution, confirm the attachment path works — the PDF must
be a real PDF, never HTML named as one.

**2.3 No cancellation email was sent.** Session A built the template.
Find why it does not fire and fix it. Razorpay sent two of its own —
that is Razorpay's behaviour, and worth noting in the report that the
founder can disable those in the Razorpay dashboard if he prefers to
send his own.

**2.4 The logo and wordmark stack vertically** in the email rather
than sitting inline. Fix with table-based layout — **most email
clients do not support flexbox**, which is almost certainly the cause.

**2.5** Confirm every template has **exactly one live caller** (assert
by grep). BornClock's audit found two orphaned templates and an admin
screen advertising an email that no longer sent.

**PHASE 2 TESTS** (`tests/fixes4-emails.test.ts`):

Positive: the welcome template fires on confirmation; the Pro email
carries a real PDF attachment; the cancellation template fires on
cancellation; the logo and wordmark render inline.

Negative — critical: no template lacks a caller; no template has two;
an email failure never changes `profiles.plan` or a payment record
(assert the grant survives); no attachment is HTML named as a PDF;
stripping every `<img>` leaves each email comprehensible.

Edge: a cancellation for a user with no email consent — state the
behaviour and assert it; an invoice that failed to generate sends the
email stating it will follow rather than failing; a name with
non-ASCII characters renders.

Gate: 3-part standard + one real email sent and confirmed received.
Commit: "fix: welcome, invoice attachment, cancellation emails and
inline logo".

---

## PHASE 3 — DASHBOARD IN THE NAV (finding F)

**3.1** ACCOUNT Phase 1 reported building the Pro badge and Admin link
into the header. **The Dashboard link is not there.** Read what
ACCOUNT actually built before adding anything — this may be a missed
item rather than a broken one.

**3.2** Add a Dashboard link visible to any signed-in user, in the nav
or the account dropdown. State which and why.

**PHASE 3 TESTS:**

Positive: a signed-in user sees the Dashboard link; clicking it
navigates.

Negative: a signed-out user does not see it; it does not duplicate an
existing link.

Edge: it renders at 390px without breaking the nav; it survives a
`page.reload()`.

**PHASE 3 PLAYWRIGHT:** sign in, assert the link is `toBeVisible()`,
click it, assert navigation, **reload and re-assert**.

Gate: 3-part standard. Commit: "fix: Dashboard link in the nav".

---

## PHASE 4 — TOGGLE DEFAULTS (finding G, part one)

**4.1** Newsletter and retest reminders default **on** for entitled
users (S4). These are preferences, not health-data consent.

**4.2** The three privacy consents stay **off by default** (S3) and
move to signup — Phase 5.

**PHASE 4 TESTS:**

Positive: a new entitled user has newsletter and reminders on; both
persist across a reload.

Negative — critical: the three privacy consents are **not** pre-ticked
anywhere (assert); the results assistant does not default on (it sends
data to Gemini and requires consent).

Edge: an existing user's current settings are not overwritten by the
new defaults (assert — changing a default must not silently change
someone's stored choice).

Gate: 3-part standard. Commit: "fix: newsletter and reminders default
on; consents remain affirmative".

---

## PHASE 5 — CONSENTS AT SIGNUP (finding G, part two)

**5.1 The founder's decision:** *"add them as part of signup and enable
them there, so user can see and decide."*

The three privacy consents move to the signup flow, presented clearly
so the user makes a deliberate choice. Settings then becomes a place to
**change** a decision already made, not somewhere a toggle is
discovered by accident.

**5.2 They are presented, not pre-ticked** (S3). A pre-ticked box at
signup has exactly the same problem as a pre-ticked toggle in
settings — no affirmative act. What makes this work is visibility and
explanation at the moment of signing up.

**5.3 A consent screen already exists** from an earlier session. **Read
the current flow before building** — this may be surfacing what exists
rather than creating something new. State which.

**5.4** Copy in plain language (S1–S8) explaining what each consent
covers and what happens if it is declined.

**PHASE 5 TESTS:**

Positive: the signup flow presents all three consents with
explanations; choices are recorded in `user_consents` with a
timestamp; Settings reflects them.

Negative — critical: no consent is pre-ticked (assert each renders
unchecked); signup cannot complete without an explicit choice on the
analysis consent; declining is possible and handled honestly.

Edge: a user who declines the analysis consent sees an honest
explanation of what they cannot use; an existing user is not
re-prompted; consent records survive a reload.

**PHASE 5 PLAYWRIGHT:** the signup flow shows the consents unchecked;
ticking and completing records them; `page.reload()` on Settings shows
them correctly.

Gate: 3-part standard + `verify:rls` 7/7. Commit: "feat: privacy
consents presented at signup, never pre-ticked".

---

## PHASE 6 — UPLOAD ERROR AND BACK-LINK (findings H, I)

**6.1 The upload error.** Both reports showed *"We couldn't load this
report"* yet appeared correctly on the dashboard. This is the
post-upload race RESULTSFIX addressed, resurfacing — a report not yet
readable renders an error instead of the processing state.

**Diagnose why it returned**, do not simply reapply the previous fix.
**A genuinely missing report must still 404 and a failed report must
still show failure** — the fix must not mask real errors.

**6.2 The back-link.** From a report there is no way back to the list
except the browser button. Add a clear link, and if a family person is
selected, return to that person's filtered list.

**PHASE 6 TESTS:**

Positive: a queued report renders the processing state; a complete
report renders results; the back-link returns to the list.

Negative — critical: a non-existent report still returns 404; a failed
report still shows its failure state; the back-link preserves the
selected person.

Edge: a report requested one second after creation shows processing,
not an error; the back-link works from a directly-visited URL.

**PHASE 6 PLAYWRIGHT:** upload a fixture and assert the processing
state appears and **never an error**; open a report and assert the
back-link is `toBeVisible()` and navigates.

Gate: 3-part standard. Commit: "fix: post-upload processing state and
a back-link to the report list".

---

## PHASE 7 — SUMMARY WORDING, PRO BLOCKS, PRICING (findings J, K, L)

**7.1 Finding J.** *"4 results we couldn't compare to a range"* does
not say why. The reason exists lower down — *"No reference range to
compare against"* — but not where it is read. Say it in the summary:
the lab did not print a range for these tests, so they cannot be
compared.

**7.2 Finding K.** The Pro upsell blocks are near-invisible against a
faded background. Increase contrast so the offer is legible. **Still
calm, still never red** — this is an upsell, not an alert.

**7.3 Finding L.** `/pricing` shows no annual option. Display **free,
monthly, annual and founding** clearly. The founding window closes 30
September 2026 — after that, standard pricing applies. State the
founding rate is locked for the life of the subscription.

**PHASE 7 TESTS:**

Positive: the summary states why results could not be compared;
`/pricing` shows all four options with correct amounts; the Pro blocks
meet contrast requirements.

Negative: the summary never says "couldn't compare" without a reason;
`/pricing` does not show INR to a non-India visitor (the FIXES3 rule);
the Pro block does not use the critical-red token.

Edge: a report where every result is comparable shows no such line;
`/pricing` after 30 September shows standard pricing; the pricing table
renders at 390px without horizontal scroll.

**PHASE 7 PLAYWRIGHT:** `/pricing` shows all four options
`toBeVisible()`; the Pro block is legible; zero console errors.

Gate: 3-part standard + `verify:seo` 100%. Commit: "fix: explain
uncomparable results, legible Pro blocks, complete pricing".

---

## PHASE 8 — QUESTIONS THAT USE AGE AND SEX (findings M, N)

**8.1 The founder has raised this three times.** Age 46 and Sex Male
are extracted and stored. The questions still do not use them
meaningfully.

His examples of what a real question looks like:
> *"HDL is good cholesterol — what can I do to increase it? Is there a
> diet, or does it require medication?"*
>
> *"My LDL is slightly above range — at my age, does this raise the
> risk of heart issues? Should I increase exercise, or change what I
> eat?"*
>
> *"My Calcium is low — would you recommend supplements, or more time
> in the sun?"*

And what a useless one looks like — currently generated:
> *"My HDL Cholesterol is 31 mg/dL. The usual range for this test
> differs between men and women — how do you read mine for a man?"*

**That question tells the doctor something they can already see and
asks them to explain the range.** It wastes consultation time.

**8.2 What changes.** A question earns its place only if the app
cannot answer it. It should be about **what to do**, not what a number
means. Where age or sex genuinely changes the clinical question, use
it — cited. Where it does not, do not mention it.

**8.3 The limits still hold** (S5): no diagnosis, no medication names,
no doses, no prediction. **"Would you recommend supplements?" is a
question the patient asks — permitted. "Take calcium supplements" is
advice — forbidden.** The distinction is who is speaking.

**8.4 Finding N — HbA1c shows one range.** 6.9% means different things
for someone already diagnosed with diabetes and someone not. Where a
parameter has genuinely different published thresholds for different
groups, **show them** — the `groupRanges` pattern from Content V2
exists for this. Cite ADA and RSSDI.

The question should follow: for an undiagnosed reader, whether this
warrants investigation; for a diagnosed reader, whether 6.9 is on
target for them. **The app must not decide which the reader is** —
present both honestly.

**PHASE 8 TESTS** (`tests/fixes4-questions.test.ts`):

Positive: questions use age and sex where citable; HbA1c shows both
diabetic and non-diabetic thresholds with citations; a question asks
what to do rather than what a number means.

Negative — critical: no question restates a value and asks the doctor
to explain it (assert against a banned-pattern list including "how do
you read mine", "what does that mean", "can you explain"); no question
names a medication or a dose; no question tells the reader what to do;
the app never asserts whether the reader has diabetes.

Edge: a report with no age or sex generates questions without them and
does not imply them; a parameter with no group-specific published
range shows one range honestly; an all-normal report generates
maintenance questions or none — state which.

Gate: 3-part standard + `verify:content` 0/0. Commit: "fix: questions
that use age and sex and ask what to do".

---

## PHASE 9 — ANNUAL REVIEW (finding O)

**9.1 The founder's assessment:** *"another disaster."* The page
currently reads:

> Triglycerides 185 → 147
> Calcium 9.7 → 8.5
> Total Cholesterol 244 → 162

His response: *"again the same question — what about the user? It
should be from the user's perspective. Eg, your health seems to have
improved, these parameters have come into range... your heart health
might have improved as your cholesterol is better, triglycerides are
better."*

**This is the third time the same failure has appeared** — on the
results summary, the comparison summary, and now here. Values listed
without meaning.

**9.2 Apply the pattern layer FIXES3 built**, to change over time
rather than a single report. It already names patterns using the terms
doctors use, cited, without diagnosing.

For change: which values moved toward or away from their range, what
those parameters relate to, and — where citable — what a group of
related improvements means. Cholesterol, triglycerides and CRP all
falling is a cited, meaningful pattern.

**9.3 The limits hold.** Never *"your heart health has improved"* as a
statement about the reader. **Permitted: "cholesterol, triglycerides
and CRP are all markers doctors use together when looking at
cardiovascular risk — all three have moved toward their ranges
[source]."** Describing what moved and what those markers are used
for. Not a verdict on the person.

**9.4 The layout.** *"Just a list of values one below another is not
good."* Use `ValueLine` to show movement against the range visually,
grouped by what the parameters relate to rather than listed flat.

**9.5 Honest degradation.** A user with one report has no year in
review. Say so rather than fabricating a trend.

**PHASE 9 TESTS:**

Positive: the page names what moved and what those parameters relate
to, cited; grouped rather than flat; a single-report user sees an
honest state.

Negative — critical: no verdict about the reader's health (assert
against the banned list — "your health has improved", "you are
healthier"); no prediction; no invented significance in a group of
changes without a citation.

Edge: a user whose values worsened sees an honest, non-alarming
account; a user with reports spanning under a year is described
accurately; zero reports shows an empty state.

**PHASE 9 PLAYWRIGHT:** the page renders grouped movement
`toBeVisible()`; a single-report fixture shows the honest state; zero
console errors; no horizontal scroll at 390px.

Gate: 3-part standard. Commit: "feat: annual review that says what
changed and what it relates to".

---

## PHASE 10 — DOWNSTREAM SWEEP

**10.1** The doctor PDF reflects the new questions — confirm it still
generates and a real download fires.

**10.2** The results assistant does not contradict the new questions
or the HbA1c dual range.

**10.3** Confirm the comparison summary and the results summary use
the same pattern approach as the annual review — three surfaces, one
treatment.

**10.4** Mobile density budgets after the pricing and annual-review
changes.

**10.5** Confirm the founder's test account still exists and its
invoice now appears in Settings. **Do not delete it** — it is the only
real payment record and the founder intends to test deletion manually
against it.

**10.6 Account deletion.** The founder will test this next. Confirm
before he does:
- The cascade removes all personal data (assert per table via a live
  orphan audit on a test fixture, not his account)
- **Invoices and payments are retained** — correct for tax compliance
- The `/privacy-first` page states plainly that invoices are retained
  after deletion and why. **If it does not say this, add it** — a user
  told "everything is deleted" who then learns invoices remain has
  been misled, even though the retention itself is lawful.

Gate: every row addressed + full regression. Commit: "fixes4:
downstream sweep".

---

## PHASE 11 — VERIFICATION AND DEPLOY

**11.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**11.2 Regression matrix — every row needs live evidence:**

| Finding | Check | Result |
|---|---|---|
| A | Invoice has user_id and buyer fields | |
| A | Invoice appears in Settings and downloads | |
| B | PDF attached to the Pro email | |
| C | Welcome email delivered to a real inbox | |
| D | Cancellation email sent by ReadMyReport | |
| E | Logo and wordmark inline in email | |
| F | Dashboard link in the nav | |
| G | Newsletter and reminders default on | |
| G | Consents at signup, never pre-ticked | |
| H | Upload shows processing, never a false error | |
| I | Back-link from report to list | |
| J | Summary says why results are uncomparable | |
| K | Pro blocks legible | |
| L | Pricing shows all four options | |
| M | Questions use age and sex, ask what to do | |
| N | HbA1c shows both thresholds | |
| O | Annual review says what changed and why it matters | |
| — | subscription_id and status agree | |
| — | Free tier: 402 fires on the third upload | |
| — | Deletion cascades; invoices correctly retained | |
| — | Privacy page states invoice retention | |
| — | verify:pii 22/22 + canary | |

**11.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```
State whether the Edge Function changed and redeploy if so.

**11.4 Founder checklist — five things:**
1. Open Settings — is your invoice listed, and does it download?
2. Is the Dashboard link in the nav?
3. Open a report — is there a back-link to the list?
4. Open `/pricing` — are free, monthly, annual and founding all shown?
5. Open `/annual-review` — does it say what changed and what those
   values relate to, rather than listing numbers?

**If any fail, the automated tests were wrong. Say so plainly.**

**11.5** Update `PROJECT_CONTEXT.md`: the invoice attribution fix and
its root cause, the subscription-versus-order reconciliation, the
consent-at-signup decision and the DPDP reasoning, the pattern
treatment now applied to all three summary surfaces, and new lessons.

**11.6** Write `FIXES4_REPORT.md` with the matrix, the backfill
results, and anything reported UNPROVEN. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not pre-tick any privacy consent
- Must not invent a buyer name on the invoice backfill
- Must not mask a genuine 404 or failure while fixing the upload error
- Must not tell the reader what to do — questions are the patient's
- Must not assert whether the reader has diabetes
- Must not state a verdict on the reader's health in the annual review
- Must not delete the founder's test account or its payment record
- Must not edit any frozen file
- Must not report a finding fixed without live evidence
