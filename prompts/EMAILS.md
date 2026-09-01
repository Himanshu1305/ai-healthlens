# ReadMyReport — Emails: The Race, and the Welcome That Never Fires

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–5
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

The founder ran a complete fresh-account walk on production with
`wrangler tail` running: registered `hdixit@rediffmail.com`, confirmed
the account, uploaded two reports, subscribed, and toggled settings.

**The tail gives us a definitive answer on the emails for the first
time**, because the INVOICE session's logging finally works. What it
shows is not what previous sessions assumed.

**This session is deliberately narrow — emails only.** The founder's
other findings (a false upload error, missing consents at signup, an
invisible Pro block) are in a separate prompt, because three earlier
sessions reported fixing those and did not. Bundling them here would
mean the email work — which now has real evidence behind it — competes
with three problems that have already resisted two attempts each.

**Do not fix anything outside the email paths in this session.**

---

## 🔍 THE LIVE EVIDENCE — READ THIS BEFORE DIAGNOSING

**Exactly one email log fired in twenty minutes of activity:**

```
POST /api/razorpay-webhook - Ok @ 12:54:31
POST /api/razorpay-webhook - Ok @ 12:54:31
POST /api/razorpay-webhook - Ok @ 12:54:34
POST /api/razorpay-webhook - Ok @ 12:54:34
  (log) [email] sent template=subscription-activated domain=rediffmail.com
POST /api/payments/verify - Ok @ 12:54:41
```

### Finding 1 — the wrong Pro template sent

The template that fired is **`subscription-activated`**, which sends
from the **webhook**. The template carrying the invoice attachment is
**`pro-welcome`**, which sends from **`/api/payments/verify`**.

Read the sequence: four webhook deliveries land between 12:54:31 and
12:54:34. The webhook grants the plan and sends its email. Verify
arrives **seven seconds later** at 12:54:41 — by which point the grant
already exists, so `pro-welcome` either short-circuits as a duplicate
or was never wired to send from that path.

**The invoice attachment is not broken. The template that would have
attached it never ran.**

This is a race between two code paths that both handle a successful
payment. Session A built both deliberately — the webhook for
reliability, verify for immediacy — but only one should own the
customer email.

### Finding 2 — the welcome email never executed

**There is no `[email]` log line at signup or at confirmation.** Not a
failure, not an error — an absence. The send path did not run.

The INVOICE session fixed a real bug here: the welcome email was doing
a self-HTTP-POST from the Worker to its own `/api/email/send` inside an
empty `.catch()`, and the at-most-once marker was set *before* firing,
so a single failure blocked retry forever.

**That fix was correct but insufficient.** The logging now proves the
send is not being reached at all. Diagnose why — the marker may still
be set from the earlier failed attempt, the trigger may not be bound to
the confirmation callback, or the callback may return before reaching
it.

## THE FOUNDER'S FINDINGS — VERBATIM

**A.** *"No welcome email received."* (Finding 2 above.)

**B.** *"I made the payment for subscription and after that received 2
emails, 1 from Razorpay and other from ReadMyReport. But without
invoice attachment."* (Finding 1 above.)

**Out of scope for this session**, and covered separately: the false
upload error, missing consents at signup, and the invisible Pro block.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, S1–S8, the design system, and the lessons
from FIXES3 (62–66), BRANDING (67–70), FIXES4, FIXES5 and INVOICE
(81–83). Then read `INVOICE_REPORT.md`, `FIXES4_REPORT.md` and
`SESSION_A_REPORT.md`. Then read:
`app/api/razorpay-webhook/route.ts`, `app/api/payments/verify/route.ts`
— **both, carefully, side by side**, `lib/email/` — every template and
every caller, `app/(auth)/` — the signup flow and the confirmation
callback, `middleware.ts`, `lib/supabase/server.ts`,
`app/(app)/upload/page.tsx`, `components/UploadForm.tsx`,
`app/(app)/results/[id]/page.tsx` — the processing state,
`components/LockedSection.tsx` and the Pro upsell blocks,
`lib/entitlements.ts`, `app/globals.css`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the real
root cause, fix the cause, rerun that gate. After five genuine attempts
on one failure, log it in `PROJECT_CONTEXT.md` Open items and continue.
Do not abandon before five; do not spend more than five. **Never delete
a failing test. Never weaken an assertion. Never skip a test. Never
change an expected value to match wrong output. Do not abandon a phase
before five attempts, and do not spend more than five on one
failure.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` stays 22/22 + canary.

**Design system:** botanical-green accent, paper background, ink text,
Fraunces headings, Source Sans 3 body, **red ONLY for critical medical
values** — never on a Pro upsell. Mobile-first, 44px touch targets, no
horizontal scroll at 390px.

---

## ⛔ RULES SPECIFIC TO THIS SESSION

**E1. ONE PATH OWNS THE CUSTOMER PAYMENT EMAIL.** The webhook and
verify both handle a successful payment, and both currently try to
email. Decide which owns it, make the other silent, and **state the
decision and reasoning in the report.**

**E2. AN EMAIL FAILURE MUST NEVER FAIL A PAYMENT OR CHANGE A GRANT.**
Fire-and-forget stays. But it must **log loudly** — the logging added
by INVOICE is what finally made this diagnosable.

**E3. CONSENT IS AN AFFIRMATIVE ACT.** The privacy consents must be
**presented** at signup and never pre-ticked. Under DPDP, consent for
processing health data requires a clear affirmative action.

**E4. DO NOT MASK REAL ERRORS.** Fixing the false upload error must
not hide a genuine 404 or a genuinely failed report.

**E5. RED IS RESERVED FOR CRITICAL MEDICAL VALUES.** Making the Pro
block visible must not reach for the alert palette.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence (lessons 55–58) applies in full.** Every
Playwright assertion uses `toBeVisible()`, asserts a specific expected
string, or verifies a real interaction outcome.

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

**Email testing.** Emails cannot render in Playwright. Test the
template functions and their **callers**: assert which template fires
from which path, that each has exactly one caller, that the attachment
is a real PDF, and that stripping every `<img>` leaves the email
comprehensible.

**Critically — assert the log line.** The founder diagnosed this from
`wrangler tail`. Tests must assert that a send **logs its outcome**,
including on failure. A silent failure is what made this invisible.

### Journey specs — mandatory

**`e2e/emails-welcome-journey.spec.ts`** at 390×844 **and** 1280×800
— **the welcome email is the harder of the two findings and needs its
own journey:**
1. Open `/signup` **by clicking** from the homepage
2. Complete signup with a fresh fixture email
3. Simulate the confirmation callback
4. **Assert the send was attempted** — the test must verify the send
   function was called, not merely that the page rendered. The live
   evidence shows **no log line at all**, meaning the code path is
   never reached; a test that only checks the UI would pass while this
   stays broken.
5. **Assert the at-most-once marker is written only AFTER a successful
   send** — a marker written first is what blocked retries forever
6. Confirm the same account twice — assert exactly one send attempt
7. `page.reload()` — assert no duplicate send
8. Zero console errors collected from the start

**`e2e/emails-payment-journey.spec.ts`** at 390×844 **and** 1280×800:
1. Sign in as a free fixture
2. Complete a mocked payment
3. **Assert exactly one customer email is dispatched** — not two
4. Assert it is the template carrying the invoice
5. Assert the send logged its outcome
6. `page.reload()` — assert the plan is still Pro
7. Zero console errors collected from the start

**Rules:** collect console errors from load and assert empty at the
end; `toHaveCount(n)` for exact counts; iterate with `.all()` and
assert every item; anything a human does with a click is a click;
**every journey includes a `page.reload()`**.

**Part 3 — verifiers, every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest, `site-coverage` 0 orphans, `mobile-density` within budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, INVOICE commits present. **If a session is running, STOP.**

---

## 🔄 ROLLBACK

```bash
git tag pre-fixes6 && git push origin pre-fixes6
```
Revert:
```bash
git reset --hard pre-fixes6
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** after five genuine attempts: `verify:pii` below
22/22; a payment path that grants without signature verification; a
consent pre-ticked anywhere; an email change that breaks a grant.

---

## PHASE 0 — PRE-FLIGHT AND LIVE DIAGNOSIS

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read. **Read the webhook and verify routes side
by side** and state, factually:
- Which templates does each send?
- What guards each send — an idempotency check, a duplicate-grant
  check, a status check?
- **Why did `subscription-activated` fire and `pro-welcome` not?**

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. Known environmental failures: `batch2-phase1`
live-DB tests (lesson #35) and the invoice-counter tests the founder's
real invoices advanced past.

**0.4 Query the founder's live account.** He registered
`hdixit@rediffmail.com`, confirmed, uploaded two reports and
subscribed. **Do not delete it.** Paste:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
Promise.all([
  sb.from('profiles').select('id,plan,subscription_id,subscription_status,newsletter').order('created_at',{ascending:false}).limit(3),
  sb.from('invoices').select('invoice_no,user_id,buyer_name,buyer_state,tax_mode,gross_amount').order('created_at',{ascending:false}).limit(3),
  sb.from('user_consents').select('*').order('created_at',{ascending:false}).limit(10),
  sb.from('reports').select('id,status,created_at').order('created_at',{ascending:false}).limit(5),
]).then(r => r.forEach((x,i) =>
  console.log(['profiles','invoices','consents','reports'][i],
    JSON.stringify(x.error || x.data, null, 2))));
"
```

**This tells us:** whether the second invoice attributed correctly
(FIXES4's fix), whether any consent rows exist at all (finding E),
whether four webhook retries produced one grant or several, and what
the reports' final statuses are.

**0.5 Establish why the welcome email did not run.** Check whether the
at-most-once marker is set for this user from a prior failed attempt —
if INVOICE's fix records the marker only after success, a stale marker
from before that change would still block it. **State what you find.**

**0.6** Tag: `git tag pre-fixes6 && git push origin pre-fixes6`

Commit: "fixes6: pre-flight and live diagnosis".

---

## PHASE 1 — ONE PATH OWNS THE PAYMENT EMAIL (finding B)

**1.1** From Phase 0.2, decide which path owns the customer payment
email (E1).

**Recommendation, with reasoning to confirm or overturn:** the
**webhook** should own it. It is Razorpay's authoritative signal, it
retries on failure, and it fires even if the customer closes the
browser before the verify callback completes. Verify is immediate but
not guaranteed.

**If the webhook owns it, the webhook's email must carry the invoice
attachment** — which means the invoice must exist by then. Establish
whether it does at webhook time, and if not, whether the webhook
should issue it.

**1.2** Whichever path is chosen, the other must **not** send a
customer email. Remove or gate it.

**1.3** The email must carry the invoice PDF, rendered by the
`pdf-lib` renderer from INVOICE. If the invoice is not ready, send the
email stating it will follow — **and log that loudly** (E2).

**1.4 Four webhook deliveries arrived in three seconds.** Confirm the
idempotency guard produced exactly one grant, one invoice and one
email. **Assert this** — Razorpay retries are normal and must never
multiply side effects.

**1.5 The cancellation and renewal emails share these paths and must
be audited in the same breath.** Both fire from the webhook, and both
carry or reference an invoice. If the ownership decision in E1 changes
which path sends, **it changes them too.**

- **Cancellation** — the founder tested this on the previous account
  and received two emails from Razorpay and **none from
  ReadMyReport**. FIXES4 reported fixing it. Verify it now fires, and
  logs.
- **Renewal** — has never fired, because no subscription has renewed
  yet. It carries an invoice via the same attachment path being fixed
  here. **Verify it uses the corrected path**, and state plainly
  whether it was genuinely tested or only inspected — it cannot be
  triggered without a real renewal.

**A renewal failing silently in a month's time would be the same bug
in a different place.**

**PHASE 1 TESTS** (`tests/fixes6-payment-email.test.ts`):

Positive: a successful payment sends exactly one customer email; it
carries a real PDF attachment; the send logs its outcome.

Negative — critical: **exactly one template sends per payment** —
assert that both paths running produces one email, not two; four
identical webhook deliveries produce **one** grant, **one** invoice
and **one** email (assert each); an email failure does not change
`profiles.plan` or the payment record; no attachment is HTML named as
a PDF.

Edge: verify arriving before the webhook still results in one email; a
payment where the invoice is not yet issued sends the email stating it
will follow, and logs it; a webhook for an unknown subscription does
not crash.

Gate: 3-part standard. Commit: "fix: one path owns the payment email,
with the invoice attached".

---

## PHASE 2 — THE WELCOME EMAIL (finding A)

**2.1** From Phase 0.5, fix what was actually found. **Do not
re-apply INVOICE's fix** — that one was correct and is already in
place. The logging proves the send is not being reached.

Likely causes, **confirm rather than fix speculatively**:
- A stale at-most-once marker from a pre-INVOICE failed attempt
- The trigger not bound to the confirmation callback
- The callback returning before reaching the send
- A guard condition that no longer matches reality

**2.2** Whatever the cause, the send must **log on every path** —
success, failure, and skipped-because-already-sent. A silent skip is
indistinguishable from a silent failure, which is what made this
invisible.

**2.3** If a stale marker is blocking it, clear it for the founder's
two test accounts so the next registration genuinely tests the fix.

**PHASE 2 TESTS** (`tests/fixes6-welcome-email.test.ts`):

Positive: confirming an account sends the welcome email; the send
logs; a second confirmation does not re-send.

Negative — critical: the send logs **even when skipped** (assert the
skip path logs); a failure does not set the at-most-once marker
(assert the marker is written only after success); the email never
fires on signup, only on confirmation.

Edge: a user who confirms twice gets one email; a stale marker from a
prior failure does not permanently block a retry; a confirmation for an
already-confirmed account does not error; a user whose profile row does
not yet exist when the callback fires still receives the email once the
row appears — **this was the original race FIXES4 identified, and it
must not be reintroduced**.

**The decisive assertion for this phase:** a test that the send
function is **actually invoked** during confirmation. The live tail
shows no log line whatsoever — not a failure, an absence. A test
asserting the email content, or that the callback returns 200, would
pass while nothing sends. **Assert the call.**

Gate: 3-part standard. Commit: "fix: welcome email actually fires, and
logs on every path".

---

## PHASE 3 — DOWNSTREAM SWEEP

**3.1** The invoice from the founder's second payment — confirm it
attributed correctly (`user_id`, buyer fields) per FIXES4's fix.

**3.2** Confirm the four webhook retries produced one grant, one
invoice, one email.

**3.3** The doctor PDF still downloads (real event).

**3.4** Settings toggles still persist — the log shows four
`POST /settings` calls returning Ok.

**3.5** Mobile density budgets after the Pro block change.

**3.6** Confirm the free-tier gate still fires correctly — the founder
uploaded two reports on this account before subscribing, so a third
upload as a free user should have been gated. State whether it was.

**3.7** Confirm every email template still has exactly one live caller
after the ownership change in Phase 1. Removing a send from one path
must not orphan a template.

Gate: every row addressed + full regression. Commit: "fixes6:
downstream sweep".

---

## PHASE 4 — VERIFICATION AND DEPLOY

**4.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**4.2 Regression matrix:**

| Finding | Check | Result |
|---|---|---|
| A | Welcome email fires on confirmation and logs | |
| A | Logs on every path, including skip | |
| B | Exactly one payment email, with the invoice | |
| B | Four webhook retries → one grant, one invoice, one email | |
| B | Cancellation email fires and logs | |
| B | Renewal uses the corrected path (state if only inspected) | |
| — | Every template has exactly one live caller | |
| — | verify:pii 22/22 + canary | |

**4.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```
State whether the Edge Function changed.

**4.4 Founder checklist — two things, with `wrangler tail` running:**
1. Register a new account and confirm it — **does an `[email]` log
   line appear, and does the welcome email arrive?**
2. Make a test payment — **does exactly one `[email]` log line appear,
   and does that email carry the invoice PDF?**

**If an email is missing, the log will now show whether it was
attempted, skipped or failed. That is the point of this session.**

**4.5** Update `PROJECT_CONTEXT.md`: which path owns the payment email
and why, the welcome email's actual root cause, why the upload error
recurs, and new lessons.

**4.6** Write `FIXES6_REPORT.md` with the matrix, the live diagnosis,
and anything reported UNPROVEN. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not let both the webhook and verify send a customer email
- Must not let an email send, skip or failure go unlogged
- Must not touch the upload flow, the signup consents, or the Pro
  upsell — those are a separate session
- Must not delete the founder's test accounts
- Must not edit any frozen file
- Must not report an email fixed without live evidence
