# Session A — Payments, Subscriptions, Invoicing, Emails (Report)

**The money layer.** Razorpay subscriptions (UPI-Autopay-first for India) and
one-time Orders (founding lifetime), server-side HMAC verification, an idempotent
webhook, GST-compliant invoices rendered to PDF, the transactional emails that
carry them, cancellation, and GST credit notes for refunds.

**The seam with Session B is exactly one thing: this session sets `profiles.plan`.**
Everything downstream (entitlements, gating, blur/unlock, doctor PDF, family,
reminders, pricing) already reads from `profiles.plan` and takes effect on the
next request — no re-login. Subscriptions grant `pro`; founding lifetime grants
`unlimited` (permanent, no subscription, never swept).

**TEST MODE ONLY.** Every Razorpay credential is a `rzp_test_*` key. Going live
is a separate, deliberate founder step (see Pending founder actions).

---

## Gates (all green, run 2026-08-27)

| Gate | Result |
|---|---|
| `npm run lint` | clean |
| `npm run typecheck` | clean |
| `npm test` (vitest) | **1616 passed** |
| `npm run verify:pii` | 22/22 + canary |
| `npm run verify:content` | 0/0 |
| `npm run verify:seo` | 198/198 |
| `npm run verify:rls` | 7/7 |
| `npm run test:e2e` (Playwright) | **325 passed**, site-coverage 0 orphans |
| `NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build` | OpenNext build complete |

New Session-A test files: `sessionA-plans`, `sessionA-invoicing-schema`,
`sessionA-existing-users`, `sessionA-checkout`, `sessionA-verify`,
`sessionA-webhook`, `sessionA-invoice-pdf`, `sessionA-emails`,
`sessionA-cancellation`, `sessionA-refunds` (+ `e2e/sessionA-checkout.spec.ts`).

Live-DB tests roll back every mutation, so the **`RMR/26-27` counter is still at
`next_value = 1`** — the first real invoice will be `RMR/26-27/0001`.

---

## 9.2 Regression matrix

| Area | Check | Result |
|---|---|---|
| Signature | Invalid signature grants nothing (403, no DB read/write) | ✅ `sessionA-verify` |
| Idempotency | Replayed payment grants once (1 invoice, 1 usage row) | ✅ `sessionA-verify` (live RPC) |
| Webhook | Duplicate event is a no-op (200 `{duplicate}`) | ✅ `sessionA-webhook` |
| Webhook | Non-23505 record failure returns 5xx, does NOT process | ✅ `sessionA-webhook` |
| Amount | Server amount (from Razorpay) used, client ignored | ✅ `sessionA-verify` / `sessionA-checkout` |
| Grant column | Consistent — grant + read-back on `profiles.id` | ✅ `sessionA-verify` (live) |
| Invoice | Migration applied, verified in live DB | ✅ Phase 2 live output |
| Invoice | Numbering atomic and idempotent | ✅ `sessionA-invoicing-schema` |
| Invoice | Foots exactly; export shape enforced | ✅ `sessionA-invoicing-schema` |
| PDF | Never HTML-as-PDF (retry once, fail loudly) | ✅ `sessionA-invoice-pdf` |
| Lifetime | Cap respected (never past `cap`) | ✅ `sessionA-verify` (live) |
| Founding | Correct plan by IST date (boundary inclusive) | ✅ `sessionA-plans` / `sessionA-checkout` |
| Emails | One live caller each; send failure non-fatal | ✅ `sessionA-emails` |
| Entitlements | Pro takes effect without re-login | ✅ Session B reads `profiles.plan` fresh; grant flips it |
| Downgrade | No data deleted; sweep waits for period end | ✅ `sessionA-cancellation` (live) |
| Currency | Charge matches displayed price (declared region wins) | ✅ `sessionA-checkout` |
| Manual grants | unlimited/admin survive the downgrade sweep | ✅ `sessionA-existing-users` |
| Credit notes | Refund issues one, numbered, ≤ original | ✅ `sessionA-refunds` (live) |
| pii-strip | 22/22 + canary unchanged | ✅ `verify:pii` |

---

## The seven BornClock bugs — how each was avoided

1. **Invoice DDL is a real, applied migration** (`0014_invoicing.sql`), verified by
   querying the live DB (all four tables `ok`). Not a NOTES-*.sql file.
2. **Grant keyed on the correct column, consistently.** `grant_payment` writes
   `profiles.plan` on `profiles.id` and the tests read it back on `profiles.id`.
3. **A failed `webhook_events` insert does not fall through.** 23505 → 200
   `{duplicate}`; ANY other error → 5xx (Razorpay retries), event NOT processed.
4. **PDF never degrades to HTML.** `renderPdfFromHtml` verifies the `%PDF-` magic;
   the invoice render retries once then fails loudly; the email says the invoice
   will follow — HTML is never attached as a PDF.
5. **No hardcoded FX rate.** `lib/invoices/fx.ts` fetches a live USD→INR rate;
   the rate used is stored on the invoice row, and `fx_is_fallback` makes the PDF
   state plainly when a labelled fallback was used.
6. **UPI Autopay is explicit in code** — the server returns `preferredMethod:'upi'`
   for INR and the client sets Razorpay Checkout `prefill.method='upi'` (not left
   to dashboard config). See UPI note below.
7. **No dead email code.** Every template has exactly ONE live caller (asserted by
   grep in `sessionA-emails`).

---

## Founding window, invoice series, tax logic (reference)

- **Founding window closes 30 Sep 2026, 23:59:59 IST (inclusive).** `planIdFor` /
  `amountFor` compare absolute instants, so a UTC-supplied date can't cause the
  classic off-by-one. Founding pricing is locked for the life of the subscription
  because it stays bound to its plan ID.
- **Invoice series:** `RMR/26-27/####` domestic, `RMR/EXP/26-27/####` export,
  `RMR/CN/26-27/####` credit notes. Plain counter table (not a SEQUENCE) so a
  rolled-back insert never burns a number.
- **Tax mode:** buyer state `36` (Telangana) → CGST 9% + SGST 9%; any other Indian
  state → IGST 18%; USD with no Indian state → EXPORT (zero-rated under LUT, fx
  required); INR with no state → IGST. GST is back-calculated from the inclusive
  gross; SGST is the plug so the invoice foots exactly.

## UPI Autopay pre-debit notice (7.5)

Razorpay's Subscriptions API does **not** accept a method field at subscription
creation — the customer selects the rail at the Checkout authorization step. We
request UPI explicitly the only way available in code: the server returns
`preferredMethod:'upi'` for INR and the client opens Checkout with
`prefill.method='upi'`. The RBI-mandated 24-hour pre-debit notification for UPI
Autopay is sent by the **NPCI/UPI Autopay rail as part of Razorpay's mandate
lifecycle** — the merchant builds nothing. *Founder action: confirm with Razorpay
support that the pre-debit notice fires for UPI mandates specifically (their FAQ
documents it explicitly for cards).*
Sources: razorpay.com/docs/payments/subscriptions/faqs, razorpay.com/blog/what-is-upi-autopay-recurring-payments-razorpay-subscriptions.

---

## 9.4 MANUAL TEST-MODE PROOF (run by the founder, with Razorpay TEST keys + test cards)

Prerequisite: the three Razorpay secrets are set (below) and the app is deployed.

1. **Subscribe monthly (India).** On `/pricing`, click **Get started** on Pro →
   the region modal opens → choose India + a state (e.g. Telangana) → Continue →
   pay with a Razorpay **test** card/UPI. *Pass:* the subscription uses the
   founding **₹199** plan (`plan_TUlfXxIMzp1yXh`).
2. **Plan flips.** In the DB: `select plan from profiles where id = '<uid>'`.
   *Pass:* `pro`.
3. **Unlocks without re-login.** Without signing out, open `/dashboard` → the
   trend/assistant/doctor-PDF surfaces are unlocked. *Pass:* gated features work.
4. **Invoice row.** `select invoice_no from invoices where user_id = '<uid>'`.
   *Pass:* `RMR/26-27/0001`.
5. **Invoice PDF.** Settings → Invoices → **Download** (`/api/invoices/RMR/26-27/0001`).
   *Pass:* a PDF (starts `%PDF-`) showing **CGST + SGST** for Telangana (or IGST
   for another state).
6. **Payment email.** *Pass:* the confirmation email arrives with the invoice PDF
   attached (once the Resend domain is verified — see below).
7. **Replay the webhook.** In the Razorpay dashboard, re-deliver the
   `subscription.charged` event to `/api/razorpay-webhook`. *Pass:* 200
   `{duplicate:true}`; no second grant, no second invoice, no second email.
8. **Cancel.** Settings → Billing → **Cancel subscription** → confirm. *Pass:*
   `subscription_status = cancelled`; access persists until the period-end date
   shown; nothing is deleted.
9. **Lifetime.** Buy the founding lifetime seat. *Pass:*
   `select claimed from lifetime_seats` increments by exactly **one**;
   `plan = unlimited`.
10. **USD subscription.** Subscribe with country = US. *Pass:* an **EXPORT**
    invoice (`RMR/EXP/26-27/…`) with the **LUT block** (ARN AD360726011878N) and
    the **FX rate** row; `plan = pro`.

---

## Pending founder actions (do these to go live in test mode, then for real)

1. **Set the Razorpay TEST secrets** as Worker secrets (values not in this repo):
   ```bash
   npx wrangler secret put RAZORPAY_KEY_ID          # rzp_test_...
   npx wrangler secret put RAZORPAY_KEY_SECRET
   npx wrangler secret put RAZORPAY_WEBHOOK_SECRET
   ```
   Until these are set, the checkout routes return a clean `503`
   (`payments_unconfigured`) — nothing breaks, but no payment can start.

2. **Deploy** (only AFTER the secrets are set, so the pricing CTA works):
   ```bash
   NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
   ```
   The production build has been proven locally; the deploy itself is left to the
   founder because it changes the live `readmyreport.com` payment surface and is
   the deliberate "go" step. Rollback tag: `pre-sessionA`.

3. **Verify the Resend domain `readmyreport.com`** (emails are wired but NOT
   claimed working until this is done). In the Resend dashboard, add the domain
   and publish the **exact** records it generates. They are of this shape (the
   DKIM public key is generated per-domain — copy Resend's value verbatim):
   | Type | Name | Value |
   |---|---|---|
   | MX | `send` | `feedback-smtp.<region>.amazonses.com` (priority 10) |
   | TXT | `send` | `v=spf1 include:amazonses.com ~all` |
   | TXT | `resend._domainkey` | `p=<DKIM public key from Resend>` |
   | TXT | `_dmarc` (optional) | `v=DMARC1; p=none;` |

4. **Confirm UPI pre-debit** with Razorpay support (7.5 above).

5. **Going fully live (later, deliberate):** create/enable the LIVE Razorpay plans,
   swap the three secrets for `rzp_live_*` values, and re-deploy. The eight plan
   IDs in `lib/payments/plans.ts` are TEST plans — the live IDs replace them there
   (the single source of truth).
