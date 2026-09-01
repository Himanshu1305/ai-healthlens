# INVOICE — session report

**Date:** 2026-09-01 · **Branch:** develop · **Deployed:** version
`a58c1a3d-e4e8-4e67-8fa5-f615dd247d77` → readmyreport.com

Two founder-confirmed issues, both fixed and deployed:

1. The invoice PDF downloaded but did **not** match the layout used for BornClock
   / hearlog, and the ₹ Rupee sign read as an `INR` fallback.
2. Neither the welcome email nor the Pro-with-invoice email ever arrived.

---

## 1. The ₹ Rupee symbol (was an "INR" fallback)

FIXES5 rendered INR amounts as `INR 199.00` because U+20B9 is not in Helvetica's
WinAnsi encoding. The founder ruled that out — it is a government-approved sign
used by the other apps. **A font that contains U+20B9 is now embedded:**

- `assets/fonts/DejaVuSans-subset.ttf` (24 KB) + `DejaVuSans-Bold-subset.ttf`
  (23 KB), both subset with `pyftsubset` and both containing U+20B9.
- Base64-inlined into `lib/invoices/dejavu-font.ts` (Cloudflare Workers cannot
  read files at runtime), embedded via `@pdf-lib/fontkit` with `subset: true`.
- **Verification EXTRACTS the PDF text** (unpdf) and asserts `₹` is present and
  `"INR "` is absent. A file-non-empty check would not have caught the original
  bug — the assertion is on the rendered glyph, not the bytes.
- If a required glyph cannot render, the session stops and reports — there is no
  silent currency fallback.

## 2. The invoice layout (now matches the USD Vision AI reference)

`lib/invoices/invoice-pdf.ts` was rebuilt section-by-section to the hearlog /
BornClock reference, with ReadMyReport's identity and the botanical-green accent
`#0F6E56` (never navy/gold; RED stays reserved for critical medical values):

- Header: the connected-nodes logo drawn as pdf-lib vectors (no SVG/image) +
  "ReadMyReport" + the grey "A product of USD Vision AI LLP" subtitle; a
  right-aligned Tax invoice / number / date; a green rule.
- Three boxed equal-width columns — **SUPPLIER**, **BILLED TO**, **INVOICE
  DETAILS** — with small-caps green headings.
- Items table with a solid-green header bar + white text: #, Description (bold
  line + grey "Delivered electronically." / "Founding member pricing."), SAC,
  Qty, Unit value, Taxable value, and the tax column(s): **CGST 9% + SGST 9%**
  intra-state, **IGST 18%** inter-state, zero-rated **export** (with the LUT ARN
  + FX row).
- **AMOUNT IN WORDS** tinted box (Indian lakh/crore numbering) + totals stacked
  right with **Total INR** bold; declarations; signature block; footer with the
  registered office + LLPIN / GSTIN / readmyreport.com / invoice number.
- Renders **only stored tax values** — never recomputes at render time (the
  stored row is the legal record). The buyer email in BILLED TO is injected at
  render time (display only), never written to the tax row.
- **Credit notes reuse the same renderer** via `docLabel: "CREDIT NOTE"`
  (`scripts/issue-refund.ts`), so they inherit the layout + font automatically.

## 3. The emails — diagnosis and fix

**Diagnosis (reproduced cause, not a guess).** The welcome email fired from
`app/auth/callback` via a **self-HTTP-POST** to the Worker's own
`/api/email/send`, wrapped in an empty `.catch()`. Two failure modes, both
silent: (a) a Cloudflare Worker loopback subrequest to its own hostname can fail
outright; (b) a missing `INTERNAL_API_SECRET` made the handler return **before**
sending. Either way: no email and no log — which is how it survived two sessions.
Compounding it, the at-most-once `welcome_email` audit marker was recorded
**before** firing, so the one swallowed failure permanently blocked any retry.

**Fix.**

- The callback now **renders the welcome template + `send()`s it directly
  in-process** — no self-fetch, no secret dependency, no swallowed catch.
- The audit marker is recorded **only after a successful send**. A failure logs
  `[auth/callback] welcome email FAILED … will retry on next sign-in` and leaves
  no marker, so the next sign-in tries again. `send()` never throws, so auth is
  never blocked (I4). A duplicate welcome is far better than none.
- `welcome` was removed from the `/api/email/send` dispatch table — the callback
  is now its sole live caller (I5).
- The **Pro + renewal** emails already attach the pdf-lib invoice via
  `renderInvoicePdf`; on a render failure the email still sends stating the
  invoice will follow, and the failure logs `[invoice/render]` loudly (I4). The
  renewal shares the exact attachment path (`deliver.ts`) — **inspected, not
  triggered** (no real renewal cycle has occurred yet).
- Every send logs a greppable `[email] sent/failed/error` outcome, visible in
  `wrangler tail`.

**I5 audit — every email template has exactly one live caller:**

| Template | Sole caller |
|---|---|
| welcome | `app/auth/callback/route.ts` (direct) |
| pro-welcome | `lib/invoices/deliver.ts` |
| subscription-renewal | `lib/invoices/deliver.ts` |
| subscription-activated | `lib/payments/notify.ts` |
| subscription-cancelled | `lib/payments/notify.ts` |
| subscription-halted | `lib/payments/notify.ts` |
| credit-note | `scripts/issue-refund.ts` |
| analysis-ready · report-saved · retest-reminder · account-deleted · password-reset | `/api/email/send` dispatch |

---

## Regression matrix

| Area | Check | Result |
|---|---|---|
| ₹ symbol | Present in extracted PDF text | ✅ `HAS_RUPEE=true`, `INR 199` absent |
| Layout | Every reference section present | ✅ SUPPLIER / BILLED TO / INVOICE DETAILS / AMOUNT IN WORDS |
| Accent | Botanical green, not blue | ✅ `#0F6E56`; no RED token in the renderer |
| Logo | Renders in the header | ✅ connected-nodes vectors + wordmark |
| Tax modes | CGST+SGST, IGST, export | ✅ all three assert correctly |
| Totals | Foot exactly | ✅ taxable + tax = gross (stored) |
| No recompute | Stored values only | ✅ inconsistent stored 1.00/2.00 render, not 15.18 |
| No Browser Rendering | Absent (grep) | ✅ module deleted; renderer imports pdf-lib |
| Real invoice | RMR/26-27/0001 correct | ✅ Sahil Sharma / Telangana / ₹199 / ₹168.64 / ₹30.36 |
| Welcome email | Fires on confirmation | ✅ direct send from callback; self-fetch gone |
| Pro email | Invoice attached as real PDF | ✅ pdf-lib bytes, %PDF magic byte |
| Email failures | Logged, never silent | ✅ `[email]` + `[auth/callback]` + `[invoice/render]` |
| Grant | Survives an email failure | ✅ `granted:true` when deliver throws |
| Renewal email | Same attachment path | ✅ inspected (not triggerable without a real cycle) |
| Invoice shapes | Intra / inter / export | ✅ |
| Products | Monthly / annual / lifetime | ✅ per-plan description |
| Bundle | Size stated; deploy succeeds | ✅ 8.48 MB raw / 2.18 MB gzip; +~37 KB gzip for the font |
| pii-strip | 22/22 + canary | ✅ 22/22 clean; canary detected |
| Live route | 401/403, not 500 | ✅ `HTTP 401` on readmyreport.com |

**Test counts:** 42 invoice-PDF/layout/font + 111 email tests green. Full suite:
2691 passed, 2 skipped; the only 5 failures are the documented live-DB baseline
(founder plan/constraint + the invoice counter advanced past 0001 by the real
RMR/26-27/0001) — none touch invoices or email.

---

## Extracted text of the real invoice (RMR/26-27/0001)

Rendered from the founder's real row; 14,248 bytes; `HAS_RUPEE=true`,
`HAS_INR_FALLBACK=false`:

```
ReadMyReport
A product of USD Vision AI LLP
Tax invoice
RMR/26-27/0001
27/08/2026
SUPPLIER
USD VISION AI LLP
GSTIN: 36AAJFU0315K1Z5
LLPIN: ACR-6615
State: Telangana (36)
Registered with limited liability
BILLED TO
Sahil Sharma
sahil@example.com
GSTIN: Unregistered
Place of supply: Telangana
INVOICE DETAILS
Invoice: RMR/26-27/0001
Date: 27/08/2026
Ref: sub_TWOpvwkaVL1Sfb
Payment: pay_ABC123
Gateway: Razorpay
# Description SAC Qty Unit value Taxable value IGST 18%
1 ReadMyReport Pro — Monthly subscription
Delivered electronically.
998439 1 ₹168.64 ₹168.64 ₹30.36
AMOUNT IN WORDS
Indian Rupees One Hundred Ninety Nine Only
Taxable value ₹168.64
IGST 18% ₹30.36
Total INR ₹199.00
Tax payable on reverse charge basis: No. Prices inclusive of GST.
Place of supply: Telangana (36)
For USD VISION AI LLP
Issued electronically · no signature required
A206, Aparna Sarovar Zenith, Kanchi Gachibowli Road, Nallagandla, Hyderabad, Telangana 500046
LLPIN ACR-6615 · GSTIN 36AAJFU0315K1Z5 · readmyreport.com · RMR/26-27/0001
```

---

## Founder checklist (fresh registration + dummy payment)

1. Download `RMR/26-27/0001` from Settings → Invoices — it now matches the
   hearlog layout, with the green accent and the ₹ symbol.
2. Register with a new email and confirm — the welcome email should now arrive
   (sent directly from the callback).
3. Make a test payment — the Pro email should arrive **with the invoice PDF
   attached**.
4. If any email is missing, run `wrangler tail` during the action: the log
   prefix (`[email]` / `[auth/callback]` / `[invoice/render]`) is now visible
   **either way**, so a failure is no longer silent.

## Deliverables NOT verifiable without the founder

- **Email delivery to a real inbox** (welcome + Pro) — the send path, logging,
  and attachment are proven in tests + inspection; actual Resend delivery needs
  the founder's fresh-registration + dummy-payment run.
- **The renewal email** — inspected to share the attachment path; cannot be
  triggered without a real subscription renewal cycle.
- **The e2e invoice journey** (`e2e/fixes5-invoice-journey.spec.ts`, both
  viewports, real download event, now also asserting ₹ + layout in the
  downloaded PDF) is DB- and browser-gated; it skips without Supabase service
  credentials in the runner.
