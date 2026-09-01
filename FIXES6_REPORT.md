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

_(Phases 1–4 appended below as they complete.)_
