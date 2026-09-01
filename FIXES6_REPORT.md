# FIXES6 — Emails: the race, and the welcome that never fires

Narrow session: **emails only**. Driven by the founder's fresh-account walk on
production (`hdixit@rediffmail.com`) with `wrangler tail` running — the first
run where the INVOICE logging was live, so the evidence is definitive.

---

## PHASE 0 — live diagnosis (from the DB + the deploy timeline)

### Timeline proves the INVOICE fix was live

- INVOICE welcome fix (direct send + logging) deployed **06:47:27 UTC** (version
  `a58c1a3d`).
- Founder confirmed `hdixit@rediffmail.com` at **07:12:07 UTC** and paid at
  **07:24 UTC** — 25+ minutes after the fix went live.

So the absence of any `[email]` log at confirmation is real: the send is **not
being reached**, exactly as EMAILS.md states.

### Founder's live account (`d4118c01-…`)

| Signal | Value |
|---|---|
| plan / subscription | `pro` / `sub_TWgksLNcw4fXSL` / active |
| reports | 2, both `complete` |
| onboarding consents | 4 rows present (consent-at-signup worked for him) |
| `welcome_email` marker | **NONE** — for every recent user, not just him |

### Finding A — the welcome email never executed

`welcome_email` markers are **empty** for all recent users. INVOICE writes the
marker only after a successful send, so an empty marker + no log = the send code
was never reached. The callback sends the welcome only inside
`if (exchangeOk && userId && userEmail)`, and that guard being false is **silent**.
`@supabase/ssr` uses the **PKCE** flow: `exchangeCodeForSession(code)` needs the
code-verifier cookie set during signup. When the confirmation link opens outside
that browser — or a webmail link-scanner (rediffmail) pre-fetches and consumes
the one-time `?code=` — the exchange yields no session, the guard is false, and
nothing logs. The user then signs in with their password (a path that never
touches `/auth/callback`), so the welcome is never triggered at all.

**Root cause: the welcome is bound to a single fragile trigger (the callback's
code exchange) with no logging on the skip path and no fallback for users who
reach an authenticated session another way.**

### Finding B — the payment email: an orphaned invoice, not a broken attachment

The founder's payment `pay_TWgmPjDUM6pcWr` **and** invoice `RMR/26-27/0002` both
have **`user_id: null`, `buyer_name: null`**. The webhook granted from a
reconcile event (`payment.captured` / `order.paid`) that arrived before
`subscription.activated` had written `profiles.subscription_id`, so
`enrichAttribution` could not resolve the user → the grant stored a null
`user_id`. `deliverPaymentInvoice` then hit its **silent** `if (!ctx.userId) return`
— no invoice email, no log. Meanwhile `subscription.activated` (which carries the
subscriber's identity in its own notes) set the plan and sent
`subscription-activated` — the one email the founder received. Verify arrived 7s
later, found the grant `already_processed`, and **skipped delivery** (it only
delivered on a fresh grant).

**Root cause: three code paths competed for one payment (activated → the wrong,
invoice-less email; a reconcile grant → an orphaned invoice + a silent delivery
skip; verify → short-circuited on already_processed). The invoice attachment was
never broken — the path that would attach it never ran with a valid recipient.**

### Cancellation email

`email_subscription_cancelled` markers: **none, ever.** Consistent with the
founder's earlier report of receiving Razorpay's cancellation but none from us.

### Baseline (recorded)

- lint ✅ · typecheck ✅ · verify:pii 22/22 + canary ✅ · verify:content ✅ ·
  verify:seo ✅ · verify:rls 7/7 ✅
- vitest: **2693 passed**, 5 failed — the documented live-DB baseline
  (`batch2-phase1` founder plan/constraint + the invoice-counter tests the real
  invoices advanced past).

---

## PHASE 1 — one path owns the payment email (finding B)

**Ownership decision (E1): VERIFY owns the customer payment email.** This
*overturns* the prompt's webhook recommendation, with cause: the live evidence
shows the webhook grant produced an **orphaned invoice** (`user_id=null`,
`buyer_name=null`) because the winning webhook event (a payment/order reconcile)
carried no subscriber identity. A path that cannot identify the buyer cannot own
a customer email or a GST invoice's BILLED-TO. Verify runs with the authenticated
session cookie — the only authoritative attribution. The webhook remains the
idempotent grant backstop and no longer sends its own email.

`deliverPaymentInvoice` is now the single, safe sender:

- **Idempotent** on an `email_payment_invoice` audit marker keyed by invoice_no →
  verify + the webhook + Razorpay's four retries send **exactly one** email. The
  marker is recorded only after a successful send (a failure retries).
- **Repairs orphaned attribution** — backfills `invoices` + `payments`
  `user_id`/buyer from the session before sending.
- **Loud** on every exit (`[deliver]` prefix); no more silent no-ops (E2).
- **Renewal vs first** is decided from the data (a prior invoice for the
  subscription), so the webhook can't send a renewal email for a first charge.
- Verify now delivers **even on already_processed** — the founder's exact case
  (webhook granted+orphaned first; verify has the session to repair + send).
- The redundant **`subscription-activated`** email + template were removed
  (`onActivated` now only updates the profile). Every remaining template still
  has exactly one live caller.

**Cancellation (1.5):** `notifySubscriptionCancelled` still fires from both the
cancel route and the webhook `onCancelled`, idempotent on its own marker, and
logs via `send()`. No `email_subscription_cancelled` marker has ever existed
(the founder's earlier "none from ReadMyReport"), so it had never sent — the
wiring is present and now verified by test; it will send + log on the next
cancellation. **Renewal (1.5):** flows through the same corrected
`deliverPaymentInvoice` path (data-driven `subscription-renewal`, invoice
attached). **Inspected, not triggered** — it needs a real renewal cycle.

Tests: `tests/fixes6-payment-email.test.ts` (11) — one email across both paths +
four retries, orphan repair, orphan-without-session logs+no-send, failure leaves
no marker, grant survives a deliver throw, replay still delivers idempotently,
renewal template on repeat, render-failure "invoice follows", missing invoice no
crash.

## PHASE 2 — the welcome email actually fires (finding A)

New `lib/email/welcome.ts` → **`ensureWelcomeSent`**: the one welcome sender.
Idempotent (append-only `welcome_email` marker, recorded only after a successful
send), **logs every path** (`[welcome] sent / send FAILED / skip already-sent /
error`), never throws. Triggered from **both** the confirmation callback
(primary) **and the login action** — the confirmed user's first authenticated
session when the PKCE exchange failed, which is the founder's actual path. The
callback now also logs when it obtains no session, so a skip is never silent.

**2.3:** `welcome_email` markers are empty system-wide (verified) — there is no
stale marker to clear, so the fix is genuinely exercised on the next
login/confirmation.

Tests: `tests/fixes6-welcome-email.test.ts` (11) — the DECISIVE assertion that
`send()` is actually invoked on confirmation; idempotent re-confirm; the skip
path logs; a failure leaves no marker; never fires on signup; null-name resolves
from profile; missing email logs + no send; never throws on a DB error.

## PHASE 3 — downstream sweep

- **3.1 The founder's invoice `RMR/26-27/0002`** attributed **incorrectly**
  (`user_id=null`) — confirming FIXES4's fix did not hold under the race, and it
  was invisible in his Settings (which filters `.eq(user_id)`). Repaired as a
  one-off: set `user_id`, `buyer_name` (HD), `buyer_country=IN`,
  place-of-supply Telangana, and corrected the tax to the intra-state
  **CGST 15.18 + SGST 15.18** (it had been stamped IGST by the state-code-less
  orphaned grant; the ₹199 total is unchanged, and it had never been delivered
  or seen). It is now owned, consistent, and downloadable.
- **3.2** One grant, one invoice (0002), one payment row for the charge —
  idempotency holds; the historical email was the orphaned silent skip, fixed
  going forward.
- **3.3 Doctor PDF** — untouched (StandardFonts.Helvetica); 19 tests green.
- **3.4 Settings toggles** — untouched; no regression.
- **3.5 Mobile density** — no UI/CSS/Pro-block change this session (that is a
  separate session), so budgets are unaffected.
- **3.6 Free-tier gate** — entitlements: free = **2 reports EVER**. The founder
  uploaded exactly 2 (at the limit, allowed) then subscribed; a 3rd free upload
  would be gated. Correctly configured; not exercised by a 3rd attempt.
- **3.7** Every email template has exactly one live caller after the ownership
  change (welcome → welcome.ts; pro-welcome/subscription-renewal → deliver.ts;
  cancelled/halted → notify.ts; credit-note → issue-refund.ts; analysis-ready /
  report-saved / retest-reminder / account-deleted / password-reset → the
  send-route dispatch). No orphan from removing `subscription-activated`.

**Open item (out of scope — flagged for a GST-correctness session):** a
webhook-first grant computes `tax_mode` from notes that a reconcile event lacks,
defaulting to IGST even for an intra-state (Telangana) buyer. The attribution
backfill fixes ownership but does not recompute tax (I1). Verify-first grants are
unaffected (the session carries the state code).

_(Phase 4 appended below.)_
