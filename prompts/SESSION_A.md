# ReadMyReport — Session A: Payments, Subscriptions, Invoicing, Emails

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–9
sequentially. Commit after every milestone. Do not ask for approval.

---

## WHAT THIS SESSION BUILDS

The money layer. Razorpay subscriptions (recurring, UPI Autopay-first
for India) and one-time Orders (founding lifetime), server-side
verification, an idempotent webhook, GST-compliant invoices rendered
to PDF, and the transactional emails that carry them.

**Session B already built everything downstream.** The entire paid
experience — entitlements, gating, blur/unlock, the doctor PDF,
family, reminders, the pricing page — reads from `profiles.plan`.

**The seam is exactly one thing: this session sets `profiles.plan`.**
Everything else already works.

---

## ⚠️ THIS IS THE HIGHEST-RISK SESSION IN THE PROJECT

Bugs here cost real money and create tax liabilities. Three rules
that override everything else:

**M-1. TEST MODE ONLY.** Every plan ID, API key and webhook secret in
this session is a Razorpay **test** credential. Do not use, request or
reference live keys. Going live is a separate, deliberate step by the
founder after the full flow is proven.

**M-2. THE SERVER DECIDES, ALWAYS.** No client-side code may grant a
plan, mark a payment successful, or set an entitlement. The client
forwards Razorpay's callback; the server verifies the HMAC signature
and only then writes. Assert this in tests.

**M-3. IDEMPOTENT EVERYWHERE.** Razorpay retries webhooks. A duplicate
delivery must never double-charge, double-grant, double-invoice or
double-email. Every write path needs a guard, and every guard needs a
test.

---

## 💰 PRICING (final — do not deviate)

**Founding window closes 30 September 2026.** A subscriber who signs
up on or before that date stays on the founding plan for the life of
the subscription. Razorpay enforces the lock automatically because the
subscription stays bound to its plan ID — the only logic needed is
choosing the right plan at checkout.

**Founding plans (test mode):**
| Plan | Amount | Razorpay plan ID |
|---|---|---|
| Monthly India | ₹199 | `plan_TUlfXxIMzp1yXh` |
| Annual India | ₹1,499 | `plan_TUloJRgnaZ7ELi` |
| Monthly Global | $4.99 | `plan_TUlgtiUJtO7DpQ` |
| Annual Global | $39.99 | `plan_TUliVhl5QSyEDI` |

**Standard plans (test mode) — used from 1 October 2026:**
| Plan | Amount | Razorpay plan ID |
|---|---|---|
| Monthly India | ₹299 | `plan_TUlQ9b4VuIU5Ug` |
| Annual India | ₹1,999 | `plan_TUlcIlxaF56VUI` |
| Monthly Global | $7.99 | `plan_TUlRIKsbcGNZst` |
| Annual Global | $49 | `plan_TUlSRw8gb7d7j3` |

**Founding lifetime — one-time Order, not a subscription:**
₹4,999 (India) · $99 (Global) · **capped at 100 seats total**
(the `lifetime_seats` table from Session B, migration 0012).

**Ignore these two plans** — they exist but must never be referenced:
`plan_TUlQhK75MuYVWn` (superseded ₹2,499),
`plan_TUljjtIj6NxVER` (mis-created: named Monthly, bills yearly).

All amounts are **GST-inclusive**. The displayed price is what the
customer pays.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
`lib/entitlements.ts`, `lib/pricing.ts`, `lib/brand.ts`,
`lib/region.ts`, `lib/crypto/fields.ts`, `lib/types.ts`,
`app/(marketing)/pricing/page.tsx`, `app/api/reports/route.ts`
(for the 402 pattern), `lib/email/` (templates and sender),
`app/api/reports/[id]/doctor-summary/route.ts` (the working Browser
Rendering PDF pattern — reuse it, do not reinvent it),
`supabase/migrations/` (list only), `wrangler.toml`,
`.dev.vars` (names only — never print values).

**Commit after every milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause, fix the cause, rerun that gate.
Repeat until green. After five genuine attempts on one failure, log it
in `PROJECT_CONTEXT.md` Open items (file, test, exact error, what was
tried, why it could not be fixed) and continue. **Never delete a
failing test. Never weaken an assertion. Never skip a test. Never
change an expected value to match wrong output. Never comment out a
check to make a build pass.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` must remain 22/22 + canary throughout.
Add NEW migrations only — never edit an applied one.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, status = colour + icon + text,
red ONLY for critical medical values (never for payment errors —
payment problems use the standard warning treatment), mobile-first,
44px touch targets, no horizontal scroll at 390px.

**Plain-language standard S1–S8** applies to every user-facing string,
including error messages. A failed payment message must be calm and
actionable, never alarming.

---

## 📋 LESSONS FROM THE BORNCLOCK AUDIT (apply these, don't repeat them)

A read-only audit of BornClock's payment system produced these
findings. Port what works; fix what doesn't.

**PORT AS-IS — these are proven:**
- HMAC verification via Web Crypto `subtle.verify`, with malformed
  input returning a clean `false` (403) rather than throwing (500)
- Signature message construction: subscriptions are
  `payment_id|subscription_id`; orders are `order_id|payment_id`
- Webhook idempotency via a `webhook_events` table with `event_id` as
  primary key — a duplicate insert hits Postgres `23505` and returns
  200 so Razorpay stops retrying
- Server-side-only grants, service-role client, RLS blocking client writes
- GST back-calculation from a GST-inclusive gross
- Invoice template branching on `tax_mode`
- Cloudflare Browser Rendering for PDF, verifying the `%PDF-` header

**FIX — these are BornClock bugs, do not reproduce them:**

1. **Invoice DDL must be a real, applied migration.** In BornClock the
   `issue_invoice` RPC and the `invoices` / `invoice_counters` tables
   exist only in unapplied `NOTES-*.sql` files. The likely consequence
   is that customers paid and **no invoice was ever generated** — the
   error is swallowed non-fatally. In this session the invoicing DDL
   goes into a timestamped migration, is applied, and is **verified by
   querying the live DB**.

2. **Never key a grant on the wrong column.** BornClock grants premium
   with `.eq('id', user_id)` while reading it back with
   `.eq('user_id', …)` — a latent landmine. Pick the correct column
   for this schema, use it **consistently**, and assert it in a test.

3. **A failed `webhook_events` insert must not fall through.** In
   BornClock, a non-`23505` insert error logs and processes anyway,
   leaving the grant path unguarded. Here: if the event cannot be
   recorded, do not process — return a 5xx so Razorpay retries.

4. **PDF must never silently degrade to HTML.** BornClock returns an
   `.html` attachment named as an invoice when Browser Rendering
   fails, with no alert. Here: retry once, then fail loudly, record
   the failure, and tell the customer their invoice will follow —
   never attach HTML pretending to be a PDF.

5. **No hardcoded FX rate.** BornClock hardcodes `87.20`. Store the
   rate used on the invoice row, and if no live rate is available,
   state clearly in the report that a fallback was used and log it as
   an open item. Never present a stale rate as current without saying so.

6. **UPI Autopay must be explicit in code.** BornClock leaves the
   payment-method mix to dashboard configuration, which the audit
   correctly flagged as unverifiable. Request UPI Autopay explicitly
   for Indian subscriptions.

7. **No dead email code.** BornClock has two orphaned email templates
   and an admin screen advertising an email that no longer sends.
   Every template written here must have exactly one live caller.

---

## 🧾 INVOICE CONSTANTS (USD Vision AI LLP — exact, do not paraphrase)

```
Legal entity:  USD VISION AI LLP
GSTIN:         36AAJFU0315K1Z5
LLPIN:         ACR-6615
PAN:           AAJFU0315K
SAC code:      998439
State:         Telangana (36)
PIN:           500046
LUT ARN:       AD360726011878N, dated 27/07/2026, FY 2026–27
Bank:          Kotak Mahindra Bank
IFSC:          KKBK0007514
A/C:           8052285321 (Current)
UPI:           9849993171@kotak
```

**Invoice series (new for this product):**
- `RMR/26-27/####` — domestic (CGST+SGST or IGST)
- `RMR/EXP/26-27/####` — export (zero-rated under LUT)

**Tax mode selection:**
- Buyer state code `36` (Telangana, the supplier's own state) →
  `CGST_SGST` — CGST 9% + SGST 9%
- Any other Indian state code → `IGST` 18%
- USD payment with no Indian state → `EXPORT`, zero-rated under LUT,
  `fx_rate` required
- INR payment with no state → `IGST` (an INR charge is never EXPORT)

**GST is back-calculated from the inclusive gross:**
```
taxable = round(gross / 1.18, 2)
totalTax = round(gross - taxable, 2)
CGST = round(taxable * 0.09, 2)
SGST = totalTax - CGST        // SGST is the plug so the invoice foots exactly
IGST = totalTax
```
For EXPORT: `taxable = gross`, all taxes zero, `fx_rate` mandatory.

---

## 🔄 ROLLBACK

```bash
git tag pre-sessionA && git push origin pre-sessionA
```
Revert code:
```bash
git reset --hard pre-sessionA
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```
The migrations are additive (new tables) and safe to leave. Test-mode
payment data is disposable.

**Abandon triggers** — stop and revert after five genuine attempts if:
- HMAC verification cannot be made to pass against real Razorpay
  test callbacks
- The invoice migration cannot be applied to the live DB
- `verify:pii` drops below 22/22
- Any path grants a plan without server-side signature verification

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | `profiles.plan` | Written by webhook + verify | Wrong column = silent failure |
| 2 | Entitlements | Free→pro flips on payment | Must take effect without re-login |
| 3 | Upload gate | Limit lifts on upgrade | Stale plan read |
| 4 | LockedSection | Unlocks on upgrade | Cached page shows locks |
| 5 | Pricing page | Buttons now open checkout | Currency must match charge |
| 6 | `lifetime_seats` | Incremented on lifetime purchase | Must not exceed cap |
| 7 | Emails | New payment + invoice emails | Sender domain unverified |
| 8 | `usage_events` | Subscription events recorded | No duplicates |
| 9 | `audit_log` | Payment actions recorded | One entry per action |
| 10 | Doctor PDF | Shares the Browser Rendering path | Must not break |
| 11 | Settings | Cancel subscription surface | Must actually cancel |

Before Phase 1, run and paste:
```bash
grep -rln "plan\b\|entitlement\|isPaid" app/ lib/ components/ \
  --include="*.ts" --include="*.tsx" 2>/dev/null | sort
```
State for each: verified-unchanged / needs-update / needs-new-test.

---

## 🧪 TESTING STANDARD (every phase — three parts)

**Part 1 — vitest:** positive, negative, edge named cases.

**Test fixtures — define once in Phase 0 and reuse.** Payment tests
need users in specific states. Create `tests/fixtures/payments.ts`
seeding:
- a `free` user (pre-purchase)
- a `pro` user with an active subscription
- a user with a cancelled subscription still inside the paid period
- a user who bought lifetime
- a signed Razorpay callback payload (valid signature) built with a
  known test secret
- a tampered callback payload (invalid signature)
Seed via the service-role client against staging and clean up after.
**Never use the founder account in a test** — it is live and
`unlimited`.

**Part 2 — Playwright at 390×844 AND 1280×800:** HTTP 200, one h1,
content visibly rendered, **zero console errors and pageerrors**, no
horizontal scroll at 390px, interactions work on click, at least one
page reached by CLICKING from nav.

**Part 3 — verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans.

**Payment-specific:** never call the live Razorpay API from a test.
Mock the client. The only real API calls are in the Phase 9 manual
verification, using test keys and test cards.

---

## PHASE 0 — PRE-FLIGHT

**0.1** Perform every read in Global Rules. Paste the downstream
inventory grep with a one-line disposition per file.

**0.2** Baseline — all green before starting:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

**0.3** Confirm the Browser Rendering secrets are set (the doctor PDF
needs them and this session reuses the same path):
```bash
npx wrangler secret list | grep -E "BROWSER_RENDERING|CF_ACCOUNT"
```
Both must be present. If not, stop and tell the founder.

**0.4** Confirm `lifetime_seats` exists from Session B:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('lifetime_seats').select('*')
  .then(({ data, error }) => console.log(error || data));
"
```

**0.5** Tag: `git tag pre-sessionA && git push origin pre-sessionA`

Commit: "sessionA: pre-flight baseline".

---

## PHASE 1 — SECRETS AND PLAN CONFIGURATION

**1.1** The founder must set these Worker secrets. Output the exact
commands and **state clearly that they are pending founder action** —
do not invent values:
```bash
npx wrangler secret put RAZORPAY_KEY_ID          # rzp_test_...
npx wrangler secret put RAZORPAY_KEY_SECRET
npx wrangler secret put RAZORPAY_WEBHOOK_SECRET
```
Add the same three names (no values) to `.dev.vars.example`.

**1.2** `lib/payments/plans.ts` — the single source of truth for plan
selection. No other file may contain a plan ID.

```ts
export type BillingCycle = 'monthly' | 'annual';
export type PayCurrency = 'INR' | 'USD';

export const FOUNDING_WINDOW_ENDS = '2026-09-30T23:59:59+05:30';

export function isFoundingWindowOpen(now?: Date): boolean;
export function planIdFor(
  currency: PayCurrency,
  cycle: BillingCycle,
  now?: Date
): string;
export function amountFor(
  currency: PayCurrency,
  cycle: BillingCycle,
  now?: Date
): number;   // smallest unit: paise / cents
```

Populate with the eight test plan IDs from the pricing table above.
The two ignored plans must not appear anywhere in the file.

**Founding window boundary is inclusive of 30 September in IST.** A
subscription created at 23:59 IST on 30 Sep gets founding pricing; one
at 00:01 IST on 1 Oct gets standard.

**1.3** Lifetime amounts: ₹4,999 → `499900` paise; $99 → `9900` cents.

**PHASE 1 TESTS** (`tests/sessionA-plans.test.ts`):

Positive: `planIdFor('INR','monthly')` before the cut-off returns the
₹199 founding plan; after the cut-off returns the ₹299 standard plan;
all four founding and all four standard IDs are reachable; amounts are
in the smallest unit and match the plan.

Negative: neither ignored plan ID (`plan_TUlQhK75MuYVWn`,
`plan_TUljjtIj6NxVER`) appears anywhere in the codebase (assert by
grep); an unknown currency/cycle combination throws rather than
returning a wrong plan; no plan ID appears outside `lib/payments/plans.ts`.

Edge: exactly `2026-09-30T23:59:59+05:30` is inside the window;
`2026-10-01T00:00:00+05:30` is outside; a UTC-supplied date is
interpreted in IST, not UTC (this is the classic off-by-one — assert
it explicitly).

Gate: 3-part standard. Commit: "feat: plan configuration with
founding-window selection".

---

## PHASE 2 — INVOICING SCHEMA (a real migration, not a notes file)

**This is the BornClock bug that must not recur.** The DDL goes into a
timestamped migration, is applied, and is verified against the live DB.

**2.1** New migration creating:

`invoice_counters` — a plain table, not a Postgres SEQUENCE, so a
rolled-back insert never burns a number:
```sql
CREATE TABLE IF NOT EXISTS invoice_counters (
  series      text PRIMARY KEY,
  next_value  bigint NOT NULL DEFAULT 1
);
INSERT INTO invoice_counters (series) VALUES
  ('RMR/26-27'), ('RMR/EXP/26-27')
ON CONFLICT (series) DO NOTHING;
```

`invoices` — with the constraints that make bad data impossible:
```sql
CREATE TABLE IF NOT EXISTS invoices (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no      text UNIQUE NOT NULL,
  series          text NOT NULL,
  seq             bigint NOT NULL,
  user_id         uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  payment_id      text UNIQUE NOT NULL,     -- idempotency key
  subscription_id text,
  order_id        text,
  tax_mode        text NOT NULL
                  CHECK (tax_mode IN ('CGST_SGST','IGST','EXPORT')),
  currency        text NOT NULL CHECK (currency IN ('INR','USD')),
  gross_amount    numeric(12,2) NOT NULL,
  taxable_value   numeric(12,2) NOT NULL,
  cgst            numeric(12,2) NOT NULL DEFAULT 0,
  sgst            numeric(12,2) NOT NULL DEFAULT 0,
  igst            numeric(12,2) NOT NULL DEFAULT 0,
  fx_rate         numeric(12,4),
  buyer_name      text,
  buyer_country   text,
  buyer_state     text,
  buyer_state_code text,
  buyer_gstin     text,
  line_items      jsonb NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (series, seq),
  CONSTRAINT invoices_foots
    CHECK (round(taxable_value + cgst + sgst + igst, 2)
           = round(gross_amount, 2)),
  CONSTRAINT invoices_export_shape
    CHECK (tax_mode <> 'EXPORT'
           OR (cgst = 0 AND sgst = 0 AND igst = 0 AND fx_rate IS NOT NULL))
);
```

`webhook_events` — the idempotency guard:
```sql
CREATE TABLE IF NOT EXISTS webhook_events (
  event_id    text PRIMARY KEY,
  event_type  text NOT NULL,
  payload     jsonb NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);
```

`payments` — the payment ledger:
```sql
CREATE TABLE IF NOT EXISTS payments (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  razorpay_payment_id text UNIQUE NOT NULL,
  user_id             uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  subscription_id     text,
  order_id            text,
  product             text NOT NULL,   -- 'subscription' | 'lifetime'
  amount              bigint NOT NULL, -- smallest unit
  currency            text NOT NULL,
  status              text NOT NULL,
  created_at          timestamptz NOT NULL DEFAULT now()
);
```

Add profile columns for the place of supply, needed to invoice
renewals later:
```sql
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS buyer_country    text,
  ADD COLUMN IF NOT EXISTS buyer_state      text,
  ADD COLUMN IF NOT EXISTS buyer_state_code text,
  ADD COLUMN IF NOT EXISTS subscription_id  text,
  ADD COLUMN IF NOT EXISTS subscription_status text;
```

**RLS on every new table:** a user may read their own `invoices` and
`payments`; nobody may read `webhook_events` or `invoice_counters`
except the service role; no client-side writes anywhere.

**2.2 The `issue_invoice` RPC** — `SECURITY DEFINER`, atomic, and
idempotent by `payment_id`:
- If an invoice already exists for that `payment_id`, return it
  unchanged (a retry must not allocate a second number)
- Otherwise lock the counter row, take `next_value`, increment it,
  and insert — all in one transaction
- Compose `invoice_no` as `series || '/' || lpad(seq::text, 4, '0')`
- On a unique violation, return the row that won the race

**2.3 Apply and verify against the live DB.** Do not trust that the
migration ran — query it:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
Promise.all([
  sb.from('invoice_counters').select('*'),
  sb.from('invoices').select('id').limit(1),
  sb.from('webhook_events').select('event_id').limit(1),
  sb.from('payments').select('id').limit(1),
]).then(r => r.forEach((x,i) =>
  console.log(i, x.error ? 'MISSING: ' + x.error.message : 'ok')));
"
```
All four must report `ok`. Paste the output.

**PHASE 2 TESTS** (`tests/sessionA-invoicing-schema.test.ts`):

Positive: all four tables exist; both counter series are seeded;
`issue_invoice` allocates `RMR/26-27/0001` for the first domestic
invoice; the second gets `0002`; an EXPORT invoice draws from the
`RMR/EXP/26-27` series.

Negative: calling `issue_invoice` twice with the same `payment_id`
returns the **same** invoice number and creates no second row; an
invoice that does not foot (`taxable + taxes ≠ gross`) is rejected by
the constraint; an EXPORT invoice with a non-zero tax is rejected; an
EXPORT invoice with a null `fx_rate` is rejected; a client-side read
of `webhook_events` is denied by RLS.

Edge: two concurrent `issue_invoice` calls produce two different
numbers with no gap; a rolled-back transaction does not burn a number
(assert `next_value` is unchanged after a failed insert); sequence
`9999` → `10000` formats without breaking the `lpad`.

Gate: 3-part standard + `verify:rls` 7/7 + the live verification
output pasted. Commit: "feat: invoicing schema as an applied migration
with atomic, idempotent numbering".

---

## PHASE 2B — EXISTING USERS AND DATA INTEGRITY

Payments are new, but users are not. Handle what already exists.

**2B.1** Count and paste the current state:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('profiles').select('plan').then(({ data, error }) => {
  if (error) return console.log(error);
  const by = {};
  for (const r of data) by[r.plan ?? 'null'] = (by[r.plan ?? 'null'] ?? 0) + 1;
  console.log('profiles by plan:', by);
});
"
```

**2B.2 The founder account is `unlimited` and must stay that way.**
It was set manually, not through payment. Nothing in this session may
downgrade it, and the cancellation/downgrade job must skip plans that
have no `subscription_id` — an `unlimited` or `admin` plan with no
subscription is a manual grant, not a lapsed payment. Assert this
explicitly; it is the easiest way to accidentally lock yourself out.

**2B.3 A NULL plan** must be treated as `free` everywhere and must
never be granted `pro` by a stray write.

**PHASE 2B TESTS:**

Positive: the founder's `unlimited` plan survives a downgrade sweep;
a `free` user with no subscription is untouched by the sweep.

Negative: the downgrade job does **not** downgrade a plan that has no
`subscription_id` (manual grants are protected); a NULL plan is not
treated as paid.

Edge: a user with `plan: 'pro'` but a null `subscription_id` — decide
and document the behaviour (recommend: treat as a manual grant and
leave alone, log for review) and assert the chosen behaviour.

Gate: 3-part standard. Commit: "fix: protect manual plan grants from
the subscription downgrade path".

---

## PHASE 3 — RAZORPAY CLIENT AND CHECKOUT

**3.1** `lib/payments/razorpay.ts` — server-side only. Never import
into a client component.
- `createSubscription({ planId, userId, notes })` — POST to
  `https://api.razorpay.com/v1/subscriptions`
- `createOrder({ amount, currency, notes })` — POST to
  `https://api.razorpay.com/v1/orders`
- `fetchSubscription(id)` and `fetchPayment(id)` — for server-side
  amount verification
- `cancelSubscription(id, { cancelAtCycleEnd })`
- Basic auth from `RAZORPAY_KEY_ID` : `RAZORPAY_KEY_SECRET`
- **UPI Autopay:** for INR subscriptions, explicitly request UPI as
  the method so the mandate registers on the UPI Autopay rail rather
  than defaulting to cards. Read Razorpay's current subscription API
  docs before writing this — do not guess the parameter shape. State
  in the report exactly what was sent.
- `notes` carries `userId`, `buyer_country`, `buyer_state`,
  `buyer_state_code`, `tax_mode`, `product` — the server reads these
  back at verification so the client cannot tamper with them

**3.2** `lib/payments/crypto.ts` — HMAC via Web Crypto:
```ts
export async function verifyHmacSha256(
  secret: string, message: Uint8Array, sigHex: string
): Promise<boolean>
```
Use `subtle.importKey` + `subtle.verify` (constant-time). Malformed
hex must return `false`, never throw.

Signature messages:
- Subscription: `${razorpay_payment_id}|${razorpay_subscription_id}`
- Order: `${razorpay_order_id}|${razorpay_payment_id}`

**3.3 Place of supply.** Before checkout the user must declare their
state (India) or country (global). Build
`components/CheckoutRegionModal.tsx`:
- Country pre-filled from `cf-ipcountry`, always overridable
- If India: a required state select with the GST state codes
- Copy explains plainly that this is needed for a correct tax invoice
- The declared region goes into the Razorpay `notes` **server-side**,
  and is persisted to `profiles` so renewals can be invoiced

**3.4 Checkout routes:**
- `app/api/checkout/subscription/route.ts` — auth required; picks the
  plan via `planIdFor`; creates the subscription; returns the id and
  the public key
- `app/api/checkout/lifetime/route.ts` — auth required; **checks
  `lifetime_seats` before creating the order** and returns a clear
  sold-out response when `claimed >= cap`; creates a one-time Order

**3.5** Wire the pricing page buttons to open Razorpay checkout. The
client receives only the subscription/order id and the **public** key
id. The key secret must never reach the browser — assert this.

**3.6 CURRENCY INTEGRITY — a real error vector.** The pricing page
displays a currency chosen from `cf-ipcountry` with a manual toggle.
The charge must match what the user was shown.

Rules:
- The currency is decided **server-side at checkout creation**, from
  the region the user declared in the modal — never from a client
  parameter
- The plan chosen must match that currency. An INR plan can never be
  used for a USD checkout or vice versa
- If the displayed currency and the declared region disagree (a US
  user toggled to INR, or the reverse), the **declared region wins**
  and the page must re-render the price before checkout opens, so the
  user never sees one price and is charged another
- The invoice currency must equal the payment currency, always

Assert all four in tests. A user charged in the wrong currency is a
refund, a support ticket and a trust problem.

**PHASE 3 TESTS** (`tests/sessionA-checkout.test.ts`):

Positive: a subscription is created with the correct plan for the date
and currency; the `notes` contain the tax mode and place of supply; a
lifetime order is created with the right amount; HMAC verification
returns true for a correctly signed message.

Negative: HMAC returns **false** for a tampered message; returns
false, not a throw, for malformed hex; an unauthenticated checkout
request is rejected; the key **secret** never appears in any client
payload (assert against the response body); a lifetime order is
refused when seats are exhausted; a client-supplied amount is ignored
— the server always uses `amountFor`.

Edge: a subscription created at 23:59:59 IST on 30 Sep uses the
founding plan; at 00:00:01 IST on 1 Oct uses standard; a user with no
`cf-ipcountry` can still complete checkout by choosing manually; an
Indian user selecting Telangana gets `CGST_SGST`, any other state gets
`IGST`; a USD payment with no Indian state gets `EXPORT`.

**PHASE 3 PLAYWRIGHT** at 390×844 AND 1280×800: `/pricing` buttons
open the region modal; the modal validates a missing state; zero
console errors; no horizontal scroll at 390px.

Gate: 3-part standard + full regression. Commit: "feat: Razorpay
client, HMAC verification, region declaration, checkout routes".

---

## PHASE 4 — VERIFY-PAYMENT (the authoritative grant path)

`app/api/payments/verify/route.ts` — the only place, besides the
webhook, that may grant a plan.

**Order of operations — do not reorder:**
1. Parse the callback body
2. **Verify the HMAC signature.** On failure return 403 immediately,
   before any DB read or write
3. Fetch the payment/subscription **from Razorpay** and use the
   authoritative amount and currency from that response — never the
   amount the client sent
4. Idempotency: upsert into `payments` keyed on
   `razorpay_payment_id`. A `23505` means this payment is already
   processed — return the cached success without re-granting
5. Grant: set `profiles.plan` to `'pro'`, store `subscription_id` and
   `subscription_status`. **Use the correct key column for this schema
   and use it consistently** (BornClock bug #2)
6. For lifetime: increment `lifetime_seats.claimed` atomically inside
   the same transaction as the grant, and **respect the cap** — if the
   increment would exceed it, refund is not automatic, so log loudly
   and flag it in the response
7. Persist the place of supply to `profiles`
8. Compute GST and call `issue_invoice`
9. Render the invoice PDF and send the payment email with it attached
   (fire-and-forget: an email failure must never fail the payment or
   change the grant)
10. Write `usage_events` and `audit_log` exactly once

**PHASE 4 TESTS** (`tests/sessionA-verify.test.ts`):

Positive: a valid signature grants `pro`; the payment row is created;
the invoice is issued; the place of supply is persisted; the correct
tax mode is chosen from the buyer state.

Negative — the critical ones: an **invalid signature grants nothing**
(assert `profiles.plan` is unchanged and returns 403); a replayed
payment id does **not** re-grant or issue a second invoice; a
client-supplied amount that differs from Razorpay's is ignored; an
email failure leaves the plan granted and the invoice intact; a
lifetime purchase beyond the cap does not increment past `cap`.

Edge: a subscription and an order callback both verify with their
correct signature shapes; a payment for a user who has since deleted
their account does not crash; two concurrent verifications of the same
payment produce exactly one grant and one invoice.

Gate: 3-part standard + full regression. Commit: "feat: server-side
payment verification, grant, and invoice issuance".

---

## PHASE 5 — WEBHOOK

`app/api/razorpay-webhook/route.ts` — URL already configured in the
Razorpay dashboard as `https://readmyreport.com/api/razorpay-webhook`.

**Order of operations:**
1. Read the **raw body** (not parsed JSON — the signature is over the
   raw bytes)
2. Verify `x-razorpay-signature` against `RAZORPAY_WEBHOOK_SECRET`.
   403 on failure
3. Insert into `webhook_events`. On `23505` return 200 with
   `{ duplicate: true }` so Razorpay stops retrying. **On any other
   insert error, return 5xx so Razorpay retries** — do not process an
   unguarded event (BornClock bug #3)
4. Handle by event type:
   - `subscription.activated` → grant `pro`, send activation email
   - `subscription.charged` → record the payment, issue a renewal
     invoice, email it
   - `subscription.cancelled` → set `subscription_status`, downgrade
     at period end (**not immediately** — they paid for the period)
   - `subscription.halted` → mark halted, notify the user calmly
   - `payment.captured` / `order.paid` → reconcile a one-time payment
5. Return 200 on successful handling

**PHASE 5 TESTS** (`tests/sessionA-webhook.test.ts`):

Positive: a valid `subscription.activated` grants `pro`;
`subscription.charged` creates a payment row and a renewal invoice;
`subscription.cancelled` sets the status without immediately removing
access.

Negative: an invalid signature returns 403 and writes nothing; a
duplicate `event_id` returns 200 and does **not** re-grant or
re-invoice; a `webhook_events` insert failure for a reason other than
`23505` returns 5xx and does **not** process the event; an unknown
event type returns 200 without side effects.

Edge: an event arriving out of order (`charged` before `activated`)
is handled sensibly; a webhook for an unknown subscription id does not
crash; the raw body is used for signature verification, not the
re-serialised JSON (assert with a body whose key order differs).

Gate: 3-part standard + full regression. Commit: "feat: idempotent
Razorpay webhook".

---

## PHASE 6 — INVOICE PDF

**6.1** `lib/invoices/template.ts` — one template branching on
`tax_mode`, rendering only values already stored on the invoice row.
**Never re-compute tax at render time.**

Layout follows the established USD Vision AI format: navy `#152d4a`
header band with "TAX INVOICE" in gold `#c9a961`; Supplier and Billed
To as two columns; an items table with SAC, taxable value and the tax
columns appropriate to the mode; a totals block; bank details; the
declarations; a footer with the company address.

Domestic shows CGST 9% + SGST 9%, or IGST 18%, plus "Tax payable on
reverse charge basis: No. Prices inclusive of GST."

Export shows a zero-rated tax column, the LUT declaration naming ARN
`AD360726011878N` dated 27/07/2026 and Section 16 of the IGST Act, and
the FX rate row.

**System fonts only** — Browser Rendering has no access to webfonts.

**6.2** Render via the **same Browser Rendering path the doctor PDF
already uses** (`app/api/reports/[id]/doctor-summary/route.ts`). Reuse
that helper; do not write a second implementation.

**On failure: retry once, then fail loudly.** Record the failure,
return a clear error, and send the payment email stating the invoice
will follow. **Never attach HTML named as a PDF** (BornClock bug #4).

**6.3** `app/api/invoices/[invoiceNo]/route.ts` — authenticated,
owner-only download.

**6.4** An Invoices section in Settings listing the user's invoices
with download links.

**PHASE 6 TESTS** (`tests/sessionA-invoice-pdf.test.ts`):

Positive: a domestic Telangana invoice renders CGST and SGST rows; a
domestic other-state invoice renders IGST; an export invoice renders
the LUT block and the FX row; the PDF response begins with `%PDF-`;
the invoice number appears in the document.

Negative: the template does **not** recompute tax (assert it renders
the stored values even when they are deliberately inconsistent with a
recomputation); a Browser Rendering failure returns an error and
**never** an HTML body claiming to be a PDF; another user's invoice
returns 403.

Edge: an invoice with a single line item renders correctly; a buyer
with no GSTIN shows "Unregistered"; a very long buyer name does not
break the layout; an export invoice with a fallback FX rate states
plainly that it is a fallback.

Gate: 3-part standard + full regression. Commit: "feat: GST-compliant
invoice PDF with domestic and export modes".

---

## PHASE 7 — EMAILS

Every template written here must have **exactly one live caller**
(BornClock bug #7). List each with its caller in the final report.

**7.1 Payment confirmation + invoice** — sent from `verify` and from
`subscription.charged`. States what was bought, the amount, the date,
and attaches the invoice PDF. If the invoice failed, say plainly that
it will follow.

**7.2 Subscription activated** — sent on `subscription.activated`.
Explains what Pro unlocks.

**7.3 Subscription cancelled** — confirms cancellation, states the
date access ends, no guilt language, no retention plea.

**7.4 Subscription halted** — a payment failed. Calm, actionable, one
clear link to update the payment method. Never alarming.

**7.5 UPI Autopay pre-debit notice.** RBI requires the customer be
notified at least 24 hours before each recurring charge, with the
ability to opt out. **Razorpay sends this on the merchant's behalf for
UPI Autopay mandates — verify this in Razorpay's documentation before
building anything.** If Razorpay handles it, state that clearly in the
report and build nothing. If it does not, this is a compliance gap and
must be flagged as an open item, not silently ignored.

**7.6** All emails use `brand.emailSender`. **The Resend domain for
`readmyreport.com` is not yet verified — state this plainly in the
report and output the DNS records the founder must add.** Do not claim
emails are working until the domain is verified.

**PHASE 7 TESTS**: each template renders with test data; each has
exactly one caller (assert by grep); a send failure is non-fatal
everywhere; no email contains a medical claim; no email uses urgency
or guilt language.

Gate: 3-part standard. Commit: "feat: payment and subscription emails".

---

## PHASE 8 — CANCELLATION AND ACCOUNT SURFACES

**8.1** A cancel action in Settings. Calls Razorpay to cancel at cycle
end, sets `subscription_status`, and states clearly when access ends.
Two-step confirmation — cancelling by accident should be hard.

**8.2** Access continues until the period the user paid for ends. A
scheduled check downgrades `profiles.plan` to `free` only after that
date. **Their data is never deleted on downgrade** — Session B already
guarantees family data survives; the same must be true here.

**8.3** Settings shows the current plan, renewal date, and payment
method where Razorpay exposes it.

**PHASE 8 TESTS**

Positive: cancelling sets the status and schedules the downgrade;
access persists until the period end; the plan shows correctly.

Negative: cancelling does not delete reports, family members or
invoices; a cancelled user is not downgraded early; a free user sees
no cancel action.

Edge: cancelling on the last day of a period; cancelling a lifetime
purchase is not offered (there is nothing to cancel); a user who
cancels and resubscribes after 30 Sep gets standard pricing (assert).

Gate: 3-part standard + full regression. Commit: "feat: cancellation
with access until period end".

---

## PHASE 8B — REFUNDS AND CREDIT NOTES

The published refund policy promises refunds within 7 days. Under GST,
a refund against a tax invoice requires a **credit note** — you cannot
simply reverse the payment and leave the invoice standing, because the
invoice has already reported output tax.

**8B.1** New migration adding a `credit_notes` table mirroring
`invoices`: its own series `RMR/CN/26-27/####` seeded in
`invoice_counters`, a reference to the original `invoice_no`, the
amount credited, the same tax-mode breakdown, and a reason field.

**8B.2** `scripts/issue-refund.ts` — an operator tool, not a user-facing
route. Refunds are manual and reviewed, per the published policy.
It must:
- Take a `payment_id` and an optional reason
- Call Razorpay's refund API
- Issue a credit note through the same atomic, idempotent counter RPC
- Email the customer the credit note PDF
- Default to `--dry-run`; require `--apply` to execute
- Be idempotent — refunding twice issues one credit note

**8B.3** Do **not** build a self-serve refund button. The policy says
requests are reviewed, and an automated refund path on a new product
is an abuse vector.

**PHASE 8B TESTS:**

Positive: a refund issues a credit note with the next number in the
`RMR/CN/26-27` series; the credit note carries the same tax breakdown
as the original invoice; dry-run writes nothing.

Negative: refunding the same payment twice issues **one** credit note;
a credit note cannot exceed the original invoice amount (assert a
constraint); a credit note for a non-existent invoice is rejected.

Edge: a partial refund issues a credit note for the partial amount; a
refund on an EXPORT invoice produces a zero-tax credit note with the
FX rate carried across; a refund after the subscription is already
cancelled still issues correctly.

Gate: 3-part standard. Commit: "feat: GST credit notes for refunds".

---

## PHASE 9 — VERIFICATION, DEPLOY, AND MANUAL TEST-MODE PROOF

**9.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary
npm run verify:content    # 0/0
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # site-coverage 0 orphans
npm run build
```

**9.2 Regression matrix — every row green before deploy:**

| Area | Check | Result |
|---|---|---|
| Signature | Invalid signature grants nothing | |
| Idempotency | Replayed payment grants once | |
| Webhook | Duplicate event is a no-op | |
| Webhook | Non-23505 insert failure returns 5xx | |
| Amount | Server amount used, client ignored | |
| Grant column | Consistent, asserted | |
| Invoice | Migration applied, verified in live DB | |
| Invoice | Numbering atomic and idempotent | |
| Invoice | Foots exactly; export shape enforced | |
| PDF | Never HTML-as-PDF | |
| Lifetime | Cap respected | |
| Founding | Correct plan by IST date | |
| Emails | One caller each; failure non-fatal | |
| Entitlements | Pro takes effect without re-login | |
| Downgrade | No data deleted | |
| Currency | Charge matches displayed price | |
| Manual grants | unlimited/admin survive downgrade sweep | |
| Credit notes | Refund issues one, numbered correctly | |
| pii-strip | 22/22 + canary unchanged | |

**9.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**9.4 MANUAL TEST-MODE PROOF — the real gate.** Output a numbered
checklist for the founder to run with Razorpay **test** keys and test
cards. Do not attempt to automate a real payment.

The checklist must cover:
1. Subscribe monthly (India) — confirm the founding ₹199 plan is used
2. Confirm `profiles.plan` becomes `pro` in the DB
3. Confirm the paid features unlock **without re-login**
4. Confirm an invoice row exists with number `RMR/26-27/0001`
5. Confirm the invoice PDF downloads and shows CGST+SGST for
   Telangana, or IGST for another state
6. Confirm the payment email arrives with the PDF attached
7. Replay the same webhook event — confirm no second grant, no second
   invoice, no second email
8. Cancel — confirm access persists to period end
9. Buy the lifetime plan — confirm `lifetime_seats.claimed` increments
   by exactly one
10. Subscribe with USD — confirm the EXPORT invoice, the LUT block and
    the FX rate

For each, give the exact command or click path and what a pass looks
like.

**9.5** Update `PROJECT_CONTEXT.md`: the payment architecture, the
seam with Session B, the founding-window rule, the invoice series and
tax logic, the seven BornClock bugs and how each was avoided, the
pending founder tasks (live keys, Resend verification, global live
plans), and new lessons.

**9.6** Write `SESSION_A_REPORT.md` with the regression matrix, the
manual checklist, and every pending founder action. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not use or request **live** Razorpay keys
- Must not make a real payment
- Must not claim emails work before the Resend domain is verified
- Must not edit any frozen file
- Must not grant a plan anywhere except `verify` and the webhook,
  both after signature verification
- Must not put a plan ID anywhere except `lib/payments/plans.ts`
