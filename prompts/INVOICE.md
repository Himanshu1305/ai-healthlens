# ReadMyReport — Invoice Format Parity and the Missing Emails

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–6
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

Two things, both confirmed by the founder on the live product.

**The invoice PDF now downloads** — the FIXES5 migration to `pdf-lib`
worked. **But its layout does not match the established USD Vision AI
format** used by hearlog and BornClock. The founder: *"the invoice
created for readmyreport is not correct. it is not inline with the
invoices created for bornclock and hearlog."*

**No email carrying the invoice was received.** Nor was the welcome
email. Both were reported as wired by earlier sessions.

---

## 📄 THE REFERENCE INVOICE — MATCH THIS STRUCTURE

The founder supplied a live hearlog invoice (`HL/26-27/1002`) as the
reference. **Reproduce this structure exactly, with ReadMyReport's own
identity.**

### Layout, top to bottom

**Header row.** Logo and product name top-left, with *"A product of
USD Vision AI LLP"* in smaller grey text beneath it. Top-right,
right-aligned: **"Tax invoice"** in bold, then the invoice number,
then the date. A coloured horizontal rule beneath the whole row.

**Three boxed columns**, equal width, each with a small-caps heading
in the accent colour:

| SUPPLIER | BILLED TO | INVOICE DETAILS |
|---|---|---|
| USD Vision AI LLP | *buyer name* | Invoice: *number* |
| GSTIN: 36AAJFU0315K1Z5 | *buyer email* | Date: *date* |
| LLPIN: ACR-6615 | GSTIN: Unregistered *or the buyer's* | Ref: *subscription id* |
| State: Telangana (36) | Place of supply: *state* | Payment: *payment id* |
| *"Registered with limited liability"* in small grey | | Gateway: Razorpay |

**Items table** with a solid accent-coloured header bar and white
text. Columns: `#`, `Description`, `SAC`, `Qty`, `Unit value`,
`Taxable value`, and the tax column — `IGST 18%`, or `CGST 9%` and
`SGST 9%` as two columns for an intra-state sale.

The description cell has a bold first line and a smaller grey subtitle
beneath — for hearlog: *"Founding member pricing. Delivered
electronically."*

**Amount in words** in a tinted box on the left — *"Indian Rupees One
Hundred Ninety Nine Only"* — with the totals stacked right-aligned
opposite it: taxable value, the tax line, then **Total INR** in bold.

**Declarations**, two lines: *"Tax payable on reverse charge basis:
No. Prices inclusive of GST."* and *"Place of supply: …"*.

**Signature block:** *"For USD Vision AI LLP"* in bold, then *"Issued
electronically · no signature required"* in grey.

**Footer**, separated by a rule, in small grey text: the registered
office address, then a line of identifiers — LLPIN, GSTIN, the domain,
and the invoice number.

### What differs for ReadMyReport

**The accent colour is botanical green `#0F6E56`**, not hearlog's
blue. It applies to the rule under the header, the three column
headings, the items table header bar, and the tinted amount-in-words
box.

**The logo is `public/logo.svg`** — the connected-nodes mark — with
**"ReadMyReport"** beside it, and *"A product of USD Vision AI LLP"*
beneath.

**The domain in the footer is `readmyreport.com`.**

**The line item description** is *"ReadMyReport Pro — Monthly
subscription"* (or annual, or *"ReadMyReport founding lifetime
access"*), with the subtitle *"Founding member pricing. Delivered
electronically."* where the founding rate applies.

### The exact constants — do not paraphrase

```
Legal entity:  USD VISION AI LLP
GSTIN:         36AAJFU0315K1Z5
LLPIN:         ACR-6615
SAC code:      998439
State:         Telangana (36)
Registered office: A206, Aparna Sarovar Zenith, Kanchi Gachibowli
                   Road, Nallagandla, Hyderabad, Telangana 500046
LUT ARN:       AD360726011878N, dated 27/07/2026, FY 2026–27
Series:        RMR/26-27/####   domestic
               RMR/EXP/26-27/#### export
               RMR/CN/26-27/#### credit notes
```

---

## ₹ — THE RUPEE SYMBOL IS REQUIRED

FIXES5 fell back to `"INR"` because the Rupee sign is absent from
Helvetica's WinAnsi encoding. **The founder has ruled that out:** *"use
symbol as its a govt approved sign — its done for all other apps."*

He is right. ₹ is standard on Indian tax invoices and every other USD
Vision product renders it. ReadMyReport must not be the exception.

**The fix: embed a font that contains the glyph.** The founder's
existing Python invoice script uses **DejaVu Sans** for exactly this
reason. `pdf-lib` supports embedded fonts via `@pdf-lib/fontkit`.

**Requirements:**
- Embed a font containing U+20B9 — DejaVu Sans is the established
  choice across this founder's products
- **Subset the font if possible** to keep the Worker bundle small;
  state the size impact either way
- Verify by **extracting text from the generated PDF and asserting the
  ₹ character is present**, not by visual inspection alone
- If the glyph still fails to render, **stop and report it** rather
  than silently reverting to "INR" — the founder has decided this

---

## 📧 THE MISSING EMAILS

**Neither the welcome email nor the Pro email with its invoice
attachment has ever been received by the founder**, despite FIXES4
reporting the welcome trigger fixed and one real email accepted by
Resend.

**Diagnose before fixing.** Check, in order:

1. **Resend's delivery logs.** Resend "accepting" a send is not
   delivery. The dashboard shows sent, delivered, bounced, or
   rejected — establish which actually happened.
2. **Whether the send is called at all.** FIXES4 found both the
   welcome email and consent-at-signup failed for the same reason —
   gated on `!profileExists` while the callback races the profiles
   trigger. Verify that fix actually holds.
3. **Whether the attachment is built.** The Pro email should carry the
   invoice PDF. With the `pdf-lib` migration, confirm the attachment
   path uses the new renderer and not the deleted Browser Rendering
   module.
4. **Whether an error is being swallowed.** An email failure is
   deliberately non-fatal so it cannot break a payment — which means a
   failure could be silent. **It must be logged loudly enough to find
   in `wrangler tail`.**

**The founder will re-test with a fresh registration and a dummy
payment once this ships**, so the fix must work end to end, not just
in unit tests.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — the truth
rules, frozen-file rules, S1–S8, the design system, and the lessons
from FIXES3 (62–66), BRANDING (67–70), FIXES4 and FIXES5. Then read
`FIXES5_REPORT.md` and `BRANDING_REPORT.md`. Then read:
`lib/invoices/render.ts` — the current `pdf-lib` implementation,
`lib/invoices/template.ts` if present, `lib/pdf/doctor-summary-pdf.ts`
— the working reference for `pdf-lib` usage,
`app/api/invoices/[invoiceNo]/route.ts`, `lib/email/` — every template
and its caller, the payment verify route and the webhook,
`lib/brand.ts`, `public/logo.svg`, `app/(auth)/` — the confirmation
callback.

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

**Design system:** botanical-green accent `#0F6E56`, paper background,
ink text. **Red is reserved for critical medical values** — never on
an invoice.

---

## ⛔ RULES SPECIFIC TO THIS SESSION

**I1. Render only values already stored on the invoice row. Never
recompute tax at render time.** This was correct in FIXES5 and must
stay — the stored row is the legal record.

**I2. The ₹ symbol renders, or the session reports failure.** No
silent fallback to "INR".

**I3. Do not reintroduce Cloudflare Browser Rendering.** FIXES5
removed it after it broke two separate code paths. `pdf-lib` only.

**I4. An email failure must never fail a payment or change a grant.**
Fire-and-forget stays — but **log loudly**.

**I5. Every email template has exactly one live caller.** Assert by
grep. BornClock's audit found orphaned templates and an admin screen
advertising an email that no longer sent.

**I6. Do not claim clinical review** anywhere, in any document.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence (lessons 55–58) applies in full.**

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

**PDF testing must extract and assert text**, not merely check the
file is non-empty. Use `unpdf` — already a dependency — to pull the
text and assert the expected strings appear, including **₹**.

**Fixtures needed — one invoice of each shape**, because the layout
branches on tax mode and product:
- **Intra-state** (Telangana, code 36) → CGST 9% + SGST 9%, two tax
  columns
- **Inter-state** (any other Indian state) → IGST 18%, one column
- **Export** (USD, no Indian state) → zero-rated, LUT declaration,
  FX rate
- **A monthly subscription**, an **annual subscription**, and a
  **one-time lifetime purchase** — the description line and subtitle
  differ for each
- **A credit note** (`RMR/CN/26-27/`) if the series is implemented

**Assert each renders its correct tax columns and description.** A
layout that only works for the founder's inter-state monthly invoice
would break on the first Telangana customer.

**Email testing.** Emails cannot render in Playwright. Test the
template functions: assert the rendered HTML contains expected
strings, that **stripping every `<img>` leaves it comprehensible**,
that every link is absolute, and that each template has **exactly one
live caller**.

### Journey spec — mandatory

**`e2e/invoice-journey.spec.ts`** at 390×844 **and** 1280×800:
1. Sign in as a fixture with a paid invoice
2. Navigate to Settings **by clicking**
3. Assert the invoice is `toBeVisible()`
4. **Click download and assert `page.waitForEvent('download')` fires
   and the file is non-empty**
5. `page.reload()` and assert the invoice still lists
6. Zero console errors collected from the start

**Part 3 — verifiers, every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest, `site-coverage` 0 orphans, `mobile-density` within budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, FIXES5 commits present. **If a session is running, STOP.**

---

## 🔄 ROLLBACK

```bash
git tag pre-invoice && git push origin pre-invoice
```
Revert:
```bash
git reset --hard pre-invoice
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** after five genuine attempts: the ₹ glyph cannot
be rendered; `verify:pii` below 22/22; the invoice PDF stops
generating; an email fix that breaks a payment path.

---

## PHASE 0 — PRE-FLIGHT AND DIAGNOSIS

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. Known environmental failures: `batch2-phase1`
live-DB tests (lesson #35) and two invoice-counter tests the founder's
real invoice advanced past.

**0.4 Generate the current invoice and describe it factually.**
Produce `RMR/26-27/0001`, extract its text with `unpdf`, and paste the
output. **State precisely how it differs from the reference structure
above** — which sections are missing, which are ordered differently,
what the current header looks like.

**0.5 Diagnose the emails.** For each of welcome, Pro-with-invoice and
cancellation, state factually:
- Does the template exist, and does it have a live caller?
- Where is it triggered from, and does that trigger actually fire?
- Is a failure logged, or swallowed silently?
- What do Resend's logs show — **note that Resend logs are a dashboard
  the founder must check; state clearly what he should look for**

**Paste the findings.** FIXES4 reported the welcome email fixed and it
still has not arrived — **a fix without a reproduced cause is how that
happened.**

**0.6** Tag: `git tag pre-invoice && git push origin pre-invoice`

Commit: "invoice: pre-flight and diagnosis".

---

## PHASE 1 — EMBED A FONT WITH ₹

**1.1** Add `@pdf-lib/fontkit` and embed a font containing U+20B9.
DejaVu Sans is the established choice across this founder's products.

**1.2** Register fontkit with the `PDFDocument` and embed the font
bytes. Subset if the tooling allows — **state the bundle size impact
either way**, since the Worker has a size limit.

**1.3** Use the embedded font for every text run that may contain ₹ —
the items table, the totals block, and the amount in words.

**1.4 Verify by extraction, not by eye.** Generate a PDF, pull the
text with `unpdf`, and **assert the ₹ character is present**.

**1.5** If the glyph cannot be made to render after five genuine
attempts, **stop and report it** (I2). Do not revert to "INR".

**PHASE 1 TESTS** (`tests/invoice-font.test.ts`):

Positive: a generated PDF contains ₹ when extracted; the font embeds
without error; amounts render with the symbol.

Negative — critical: the output does **not** contain the literal
string "INR " where a ₹ was expected (assert — this is the FIXES5
fallback being removed); no `.notdef` or replacement glyph appears;
the PDF still begins with `%PDF-`.

Edge: a large amount with grouping separators renders correctly; a
zero-tax export invoice renders; the font handles the full set of
characters used elsewhere in the document.

Gate: 3-part standard + the extracted text pasted showing ₹. Commit:
"feat: embed DejaVu Sans so the Rupee symbol renders".

---

## PHASE 2 — THE INVOICE LAYOUT

**2.1** Rebuild `lib/invoices/render.ts` to match the reference
structure section by section, with the botanical green accent.

**2.2** The logo. `public/logo.svg` is vector — `pdf-lib` cannot embed
SVG directly. Either convert the paths to `pdf-lib` drawing primitives
(the approach BRANDING used for the doctor PDF), or embed
`public/logo-email.png`. **State which and why.** Vector is preferable
for print quality.

**2.3 Tax mode branching.** Intra-state (Telangana, code 36) shows
**CGST 9% and SGST 9% as two columns**. Inter-state shows **IGST 18%**
as one. Export shows a zero-rated column plus the LUT declaration
naming ARN `AD360726011878N` dated 27/07/2026, and the FX rate.

**2.4 Amount in words.** *"Indian Rupees One Hundred Ninety Nine
Only"*. Write a helper if none exists; it must handle lakhs and crores
correctly for Indian numbering.

**2.5** Render only stored values (I1).

**2.6 Verify against the founder's real invoice** — generate
`RMR/26-27/0001` and confirm it contains Sahil Sharma, Telangana,
₹199.00 gross, ₹168.64 taxable, ₹30.36 IGST, and the reference number.

**PHASE 2 TESTS** (`tests/invoice-layout.test.ts`):

Positive: extracted text contains every section heading — SUPPLIER,
BILLED TO, INVOICE DETAILS, AMOUNT IN WORDS; the GSTIN, LLPIN, SAC and
registered office all appear; an intra-state invoice shows CGST and
SGST; inter-state shows IGST; export shows the LUT declaration.

Negative — critical: the template does **not** recompute tax (assert
it renders stored values even when deliberately inconsistent with a
recomputation); no Browser Rendering import (assert by grep); the
totals foot exactly — taxable + taxes = gross; red is not used
anywhere.

Edge: a null buyer name renders as a dash, not "null"; a very long
buyer name does not overflow its column; a multi-line description
renders; an invoice with sequence `10000` formats correctly; a
₹1,00,000 amount renders with Indian grouping and correct words.

Gate: 3-part standard + the real invoice generated and its extracted
text pasted. Commit: "feat: invoice layout matching the USD Vision AI
format".

---

## PHASE 3 — THE EMAILS

**3.1** Fix what Phase 0.5 diagnosed. Do not guess.

**3.2 The welcome email.** FIXES4 identified the `!profileExists` race
against the profiles trigger and reported it fixed. **It has still not
arrived.** Verify the fix is present and working; if it is, the failure
is elsewhere — Resend configuration, the sender, or a swallowed error.

**3.3 The Pro email's invoice attachment.** Confirm it uses the
`pdf-lib` renderer. If the attachment build fails, the email should
still send, stating the invoice will follow — **but that failure must
be logged loudly** (I4).

**3.4 Logging.** Every email send logs its outcome with a greppable
prefix, visible in `wrangler tail`. A silent failure is how this
survived two sessions.

**3.5 The renewal email also carries an invoice** and has never been
tested — no renewal has occurred yet. Confirm it uses the same
attachment path as the Pro email, so a renewal in a month's time does
not fail the same way. **State whether it was verified or only
inspected**, since it cannot be triggered without an actual renewal.

**3.6** Confirm every template has exactly one live caller (I5).

**PHASE 3 TESTS** (`tests/invoice-emails.test.ts`):

Positive: the welcome template fires on confirmation; the Pro email
carries a real PDF attachment; the cancellation template fires; each
send logs its outcome.

Negative — critical: an email failure does **not** change
`profiles.plan` or a payment record (assert the grant survives); no
attachment is HTML named as a PDF; no template lacks a caller; no
template has two; a send failure is logged, not swallowed.

Edge: an invoice that failed to generate sends the email stating it
will follow rather than failing; a name with non-ASCII characters
renders; stripping every `<img>` leaves each email comprehensible.

Gate: 3-part standard. Commit: "fix: welcome and Pro emails with the
invoice attached, failures logged".

---

## PHASE 4 — DOWNSTREAM SWEEP

**4.1** The doctor PDF still generates and downloads — it shares the
`pdf-lib` approach and may share the font embedding.

**4.2** Credit notes, if implemented, use the same layout and font.

**4.3** Worker bundle size after embedding the font — **state the
before and after**, and confirm the deploy still succeeds.

**4.4** Settings → Invoices still lists correctly after the changes.

Gate: every row addressed + full regression. Commit: "invoice:
downstream sweep".

---

## PHASE 5 — VERIFICATION AND DEPLOY

**5.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**5.2 Regression matrix:**

| Area | Check | Result |
|---|---|---|
| ₹ symbol | Present in extracted PDF text | |
| Layout | Every reference section present | |
| Accent | Botanical green, not blue | |
| Logo | Renders in the header | |
| Tax modes | CGST+SGST, IGST, and export all correct | |
| Totals | Foot exactly | |
| No recompute | Stored values only | |
| No Browser Rendering | Absent (grep) | |
| Real invoice | RMR/26-27/0001 correct | |
| Welcome email | Fires on confirmation | |
| Pro email | Invoice attached as real PDF | |
| Email failures | Logged, never silent | |
| Grant | Survives an email failure | |
| Renewal email | Same attachment path, stated as verified or inspected | |
| Invoice shapes | Intra-state, inter-state, export all correct | |
| Products | Monthly, annual, lifetime descriptions correct | |
| Bundle | Size stated; deploy succeeds | |
| pii-strip | 22/22 + canary | |

**5.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**5.4 Live verification:**
```bash
curl -o /dev/null -sw "%{http_code}\n" \
  "https://readmyreport.com/api/invoices/RMR/26-27/0001"
```
Expect 401 or 403 unauthenticated — **not 500**.

**5.5 Founder checklist — the founder has said he will re-test with a
fresh registration and a dummy payment.** Give him exactly what to
check:
1. Download `RMR/26-27/0001` from Settings — does it match the hearlog
   layout, with the green accent and the ₹ symbol?
2. Register with a new email and confirm — does the welcome email
   arrive?
3. Make a test payment — does the Pro email arrive **with the invoice
   PDF attached**?
4. If any email is missing, run `wrangler tail` during the action and
   look for the email log prefix — **it should now be visible either
   way.**

**5.6** Update `PROJECT_CONTEXT.md`: the font embedding and why ₹ is
required, the invoice layout as the cross-product standard, the email
diagnosis and fix, and new lessons.

**5.7** Write `INVOICE_REPORT.md` with the matrix, the extracted text
of the real invoice, and the email diagnosis. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not fall back to "INR" — the ₹ symbol is required
- Must not reintroduce Cloudflare Browser Rendering
- Must not recompute tax at render time
- Must not let an email failure affect a payment or a grant
- Must not let an email failure be silent
- Must not claim clinical review anywhere
- Must not edit any frozen file
- Must not report an email fixed without a reproduced cause
