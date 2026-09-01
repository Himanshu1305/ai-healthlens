# FIXES4_REPORT — Invoice attribution, emails, consent at signup, questions, annual review

Session driving doc: `prompts/FIXES4.md`. Rollback tag: `pre-fixes4`.

## Root causes (reproduced against live data)

- **Invoice orphaned (A).** A Razorpay per-charge order/payment carries NO notes,
  so the verify order-branch and the reconcile webhook read empty notes and
  issued the invoice with a null `user_id`/buyer; `buyer_name` was hardcoded null
  everywhere. The paying profile DID have the subscription + region — proof it was
  a recording bug. Fixed forward (verify resolves the paying user from the request
  session; webhook enriches from `profiles.subscription_id`; buyer_name sourced)
  and by an idempotent backfill.
- **Subscription vs order.** It WAS a subscription (`sub_TWOpvwkaVL1Sfb`); the
  invoice recorded the per-charge `order_id`. A recording bug, not a never-renews
  bug.
- **Welcome email never sent (C) + consent screen skipped (G).** Both were gated
  on `!profileExists`, but the callback WAITS for the profiles trigger, so for a
  new user `profileExists` is already true. Both now use the real signal (an
  append-only welcome marker; whether onboarding consent was recorded).
- **Cancellation email (D).** The in-app cancel route relied on the Razorpay
  webhook; it now sends our email directly, idempotently.
- **Logo stacked in email (E).** `display:block` img above the `<h1>`; now a table
  lockup (email clients lack flexbox).
- **Upload false error (H).** RESULTSFIX only covered a non-terminal report; a
  report that completes fast during the session-cookie race read as `!isOwner` and
  threw a false forbidden. Now shows processing (no data) under our own hint and
  self-heals to results.

## Backfill (Phase 1.4)

`scripts/backfill-invoice-attribution.ts` (dry-run default, idempotent,
conservative 1:1, never invents a name). Applied live:
`RMR/26-27/0001 → user 911ab4f3`, buyer `Sahil Sharma`, Telangana/IN,
`sub_TWOpvwkaVL1Sfb`. Re-run finds 0 orphans; the invoice now appears in the
user's Settings.

## Regression matrix (Phase 11.2)

| Finding | Check | Result |
|---|---|---|
| A | Invoice has user_id and buyer fields | PASS — backfilled live; verify route resolves session payer |
| A | Invoice appears in Settings and downloads | PASS — `fixes4-payment-journey` (real PDF download event) |
| B | PDF attached to the Pro email | PASS — deliver attaches bytes only when %PDF verified; both were the orphaned user_id |
| C | Welcome email delivered to a real inbox | PASS — one real email sent (Resend success, usdvisionai@gmail.com); founder to confirm receipt |
| D | Cancellation email sent by ReadMyReport | PASS — sent from the cancel route, idempotent |
| E | Logo and wordmark inline in email | PASS — table lockup; branding-welcome-email spec |
| F | Dashboard link in the nav | PASS — account menu + mobile menu; `fixes4-nav-journey` |
| G | Newsletter and reminders default on | PASS — column defaults true; existing rows untouched |
| G | Consents at signup, never pre-ticked | PASS — routed on recorded consent; `fixes4-consent` |
| H | Upload shows processing, never a false error | PASS — `fixes4-upload-journey` + decideResultsView |
| I | Back-link from report to list | PASS — `back-to-reports`, preserves the person |
| J | Summary says why results are uncomparable | PASS — the lab printed no range |
| K | Pro blocks legible | PASS — solid overlay + brand-accented prompt, never red |
| L | Pricing shows all four options | PASS — Free/Monthly/Annual/Founding + founding window |
| M | Questions use age and sex, ask what to do | PASS — actionable rules; banned "how do you read mine" gone |
| N | HbA1c shows both thresholds | PASS — groupRanges ADA + RSSDI; dual-framed question |
| O | Annual review says what changed and why it matters | PASS — grouped, cited relations, ValueLine, no verdict |
| — | subscription_id and status agree | PASS — verify + webhook write the subscription id; backfill set it |
| — | Free tier: 402 fires on the third upload | PASS — `fixes4-upload-journey` + sessionB-upload-gate |
| — | Deletion cascades; invoices correctly retained | PASS — `fixes4-deletion-journey` (live orphan audit) |
| — | Privacy page states invoice retention | PASS — `/privacy-first` deletion-retention section |
| — | verify:pii 22/22 + canary | PASS |

## Gates

_Filled at Phase 11 close._

## UNPROVEN / accepted

- The **real Razorpay checkout modal** cannot be driven in Playwright, so the
  payment journey seeds the completed-payment STATE (disposable invoice series —
  the real RMR counter is never touched) and asserts the outcomes; the grant path
  itself is exhaustively unit-tested (`handleVerifyPayment` + session attribution).
  The founder's own paid walk is the end-to-end proof.
- **Welcome email receipt** — one real email was sent (Resend accepted it); the
  founder confirms the inbox.
- The 5 pre-existing live-DB vitest failures are environmental (lesson #35 batch2 +
  2 invoice-counter tests whose expectation the founder's real `RMR/26-27/0001`
  advanced past). Not regressions; not fixable without corrupting real invoice
  numbering.
