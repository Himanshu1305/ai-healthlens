# ReadMyReport — Brand Identity: Logo, Tagline, Emails, Social Preview

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–7
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

The product has been running with no logo, no tagline, and a
placeholder social-preview image. The header renders "ReadMyReport" as
plain text. The emails have no brand identity. The doctor PDF — the
artefact a patient hands to a clinician — carries nothing identifying
the product.

The founder has now finalised the brand assets and the copy. **This
session wires them in. It does not redesign them.**

---

## THE FINALISED BRAND

### The mark

A cluster of dots with three connected by a path, resolving into an
upward arrow. The idea: **making sense of scattered noise**. It
deliberately avoids the category clichés — no magnifying glass (the
nearest competitor uses one), no stethoscope, no document outline.

### The tagline — final, use verbatim

> **Understand your results. Ask better questions.**

46 characters. Fits a header, an email footer, a meta description
alongside a page description, and the doctor PDF.

**Do not vary it, shorten it, or write an alternative anywhere.** An
earlier two-line version was considered and rejected by the founder
after discussion — this single line is the decision.

### Assets already in place — verified present

```
app/favicon.ico              6 resolutions (16/32/48/64/128/256)
public/apple-touch-icon.png  180×180, opaque paper background
public/logo.svg              the mark alone, no text
public/logo-mark-16.svg      simplified mark for small sizes
public/logo-email.png        200×200 raster, for email clients
public/og-default.svg        PLACEHOLDER — replaced in Phase 5
```

**There is deliberately no lockup SVG.** The founder and I agreed the
header should compose the mark and the wordmark separately — the mark
as an image, "ReadMyReport" as live text in Fraunces. This keeps the
text selectable, scalable, readable by screen readers without alt
text, and adaptable if dark mode is ever added.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — the design
system, S1–S8, every truth rule, the frozen-file rules, and the
FIXES3 lessons (62–66). Then read:
`components/SiteHeader.tsx` and the account-menu component,
`app/layout.tsx`, `lib/brand.ts`, `app/globals.css` (the `@theme`
block), `lib/email/` (every template and the sender config),
`app/api/reports/[id]/doctor-summary/route.ts` (now `pdf-lib`),
`app/sitemap.ts`, `locales/en.json`, `scripts/verify-seo.ts`,
`app/(marketing)/page.tsx`, and the footer component.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the real
root cause, fix the cause, rerun that gate. After five genuine
attempts on one failure, log it in `PROJECT_CONTEXT.md` Open items and
continue. Do not abandon before five; do not spend more than five.
**Never delete a failing test. Never weaken an assertion. Never skip a
test.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` stays 22/22 + canary.

**Tailwind v4** — tokens live in `app/globals.css` under `@theme`.
Never create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent
(`#0F6E56`), Fraunces headings, Source Sans 3 body, **Inter banned**,
mobile-first, 44px touch targets, no horizontal scroll at 390px.

---

## ⛔ RULES SPECIFIC TO THIS SESSION

**B1. Do not redesign the mark.** The founder chose it. Use the SVG as
supplied. Scale and position it; do not alter its paths, colours or
proportions.

**B2. The tagline is verbatim and singular.** "Understand your
results. Ask better questions." Nothing else, nowhere.

**B3. The email copy below is final.** It was drafted, reviewed
against BornClock's and hearlog's live emails, and revised with the
founder. **Implement it as written.** Improving the wording is not in
scope.

**B4. Never claim clinical review.** No email, page or PDF may imply a
doctor has reviewed the content. None has.

**B5. Truth rules apply to email copy** exactly as to page content: no
diagnosis language, no "never leaves your device", no medication
names, no claim about what doctors think.

**B6. Emails must degrade gracefully.** Many clients block images and
most do not render SVG. Every email must be fully understandable with
images off — the logo is decoration, never the only carrier of
meaning.

**B7. EMAIL COMPLIANCE — not optional.**

- **A working unsubscribe link on every non-transactional email.**
  The welcome email is arguably transactional (it follows a user
  action), but retest reminders and any future marketing email are
  not. **Read the existing email templates first** and state which
  category each falls into. Where required, the unsubscribe must
  actually work — a link that does nothing is worse than none.
- **`Reply-To: hello@readmyreport.com`** on every email. The Pro
  email says *"just reply to this email"* — that promise must be
  true. Verify the reply path reaches the Cloudflare Email Routing
  forward that is already configured.
- **A plain-text alternative** alongside the HTML for every template.
  Gmail and Outlook use its presence as a positive deliverability
  signal, and some clients render it exclusively.
- **A preheader** (the ~90 characters shown after the subject line in
  most inboxes). Without one, clients pull whatever text comes first —
  often the logo alt text or a stray link. Set it deliberately per
  template.

**B8. Deliverability matters more than usual right now.** The Resend
domain for `readmyreport.com` was verified days ago and has no sending
reputation. **Do not send bulk test emails** during this session — test
the template functions directly, and send at most one or two real
emails for verification.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | Site header | Mark + wordmark replaces plain text | Layout at 390px |
| 2 | Footer | Tagline added | Height budget |
| 3 | `app/layout.tsx` | Favicon and apple-touch metadata | Wrong path = no icon |
| 4 | Welcome email | New template, fires on confirmation | Must not fire on signup |
| 5 | Pro email | New template, carries the invoice | Attachment must survive |
| 6 | Renewal email | New template | One caller only |
| 7 | Doctor PDF | Logo and tagline added | `pdf-lib`, must not overflow |
| 8 | OpenGraph | Placeholder replaced | Every share preview |
| 9 | `verify:seo` | Meta descriptions may change | Must stay 100% |
| 10 | Mobile density | Header and footer grow | Budgets must hold |

Before Phase 1, run and paste:
```bash
grep -rn "ReadMyReport" components/SiteHeader.tsx app/layout.tsx 2>/dev/null | head -20
grep -rln "og-default\|favicon\|apple-touch" app/ lib/ 2>/dev/null | sort
```
State for each: verified-unchanged / needs-update / needs-new-test.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence (lessons 55–58) applies in full.** Every
Playwright assertion uses `toBeVisible()`, asserts a specific expected
string, or verifies a real interaction outcome. DOM presence is not
sufficient.

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

**Playwright at 390×844 AND 1280×800**, zero console errors and
pageerrors asserted explicitly, no horizontal scroll at 390px.

**Part 3 — verifiers every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest, `site-coverage` 0 orphans, `mobile-density` within budget.

**Email-specific testing.** Emails cannot be rendered in Playwright.
Test the **template functions** directly: assert the rendered HTML
contains the expected strings, that the logo `<img>` has meaningful
`alt` text, that every link is an absolute `https://readmyreport.com`
URL, and that stripping all `<img>` tags leaves the email fully
comprehensible (B6).

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, FIXES3 commits present. **If a session is running, STOP.**

`prompts/DOCGATE.md` is queued and must not run concurrently.

---

## 🔄 ROLLBACK

```bash
git tag pre-branding && git push origin pre-branding
```
Revert:
```bash
git reset --hard pre-branding
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

---

## PHASE 0 — PRE-FLIGHT

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read. Paste the downstream inventory grep with a
disposition per file.

**0.3** Verify every asset is present and valid:
```bash
for f in app/favicon.ico public/apple-touch-icon.png public/logo.svg \
         public/logo-mark-16.svg public/logo-email.png; do
  [ -f "$f" ] && echo "OK   $f" || echo "MISS $f"
done
file -b app/favicon.ico
file -b public/logo-email.png | grep -o '[0-9]* x [0-9]*' | head -1
```
**If any asset is missing, stop and report it** rather than
substituting a placeholder.

**0.4** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. The 3 live-DB failures in
`tests/batch2-phase1.test.ts` are pre-existing (lesson #35).

**0.5** Tag: `git tag pre-branding && git push origin pre-branding`

Commit: "branding: pre-flight baseline".

---

## PHASE 1 — HEADER, FAVICON AND METADATA

**1.1** `components/SiteHeader.tsx` currently renders "ReadMyReport"
as plain text. Replace with the mark plus the wordmark:

- `public/logo.svg` as an `<img>` or inline SVG on the **left**
- "ReadMyReport" beside it as **live text in Fraunces** — not an image
- The whole lockup links to `/`
- Meaningful `alt` on the mark, or `aria-hidden` if the adjacent text
  already names the brand (**prefer the latter** — a screen reader
  should not hear the name twice)

**1.2 The header must not break at 390px.** The nav already carries
Health Library, Parameters, How it works, Pricing, search, account and
a CTA. Adding a mark increases pressure. Verify the mobile layout and
adjust the mark's size rather than removing nav items.

**1.3** `app/layout.tsx` metadata — Next.js picks up `app/favicon.ico`
automatically, but declare the apple-touch icon explicitly:
```ts
icons: {
  icon: "/favicon.ico",
  apple: "/apple-touch-icon.png",
}
```
Confirm no competing declaration exists elsewhere.

**PHASE 1 TESTS** (`tests/branding-header.test.ts`):

Positive: the header renders the mark and the wordmark; the lockup
links to `/`; the apple-touch icon is declared in metadata.

Negative: the wordmark is **live text, not an image** (assert a text
node exists, not just an `<img>` — this is the accessibility
requirement); the mark does not carry redundant alt text duplicating
the adjacent wordmark; no `tailwind.config.ts` was created.

Edge: the header renders correctly with the mark at 390px without
wrapping the nav; a very narrow viewport (320px) degrades gracefully;
the mark renders if the SVG fails to load (text still identifies the
brand).

**PHASE 1 PLAYWRIGHT** at 390×844 AND 1280×800: the mark is
`toBeVisible()`; the wordmark text is visible; clicking the lockup
navigates to `/`; **no horizontal scroll at 390px**; zero console
errors.

Gate: 3-part standard + mobile-density budget. Commit: "feat: logo
mark and wordmark in the header".

---

## PHASE 2 — THE TAGLINE

**2.1** Add **"Understand your results. Ask better questions."** —
verbatim, per B2 — to:

- The **footer**, beneath the existing product description
- The **homepage hero**, positioned per the existing design
- The **About / How it works** page if one carries an identity line
- `lib/brand.ts` as a single exported constant, so nothing hardcodes
  it in two places and it can never drift

**2.2 Meta descriptions.** Do **not** blanket-prepend the tagline to
every page's meta description — each page needs its own descriptive
text and the tagline would consume 46 of the available ~155
characters. Use it only where a page has no more specific description
to give. **`verify:seo` must stay at 100%.**

**2.3** The homepage currently opens with *"Understand your lab
results. Track your health over time. Prepare better questions for
your doctor."* — three sentences doing a tagline's job. Reconcile:
either replace it with the tagline, or keep it as body copy with the
tagline positioned distinctly. **State the decision.**

**PHASE 2 TESTS** (`tests/branding-tagline.test.ts`):

Positive: the tagline constant exists in `lib/brand.ts`; the footer
renders it; the homepage renders it.

Negative — critical: the tagline string is not hardcoded anywhere
outside `lib/brand.ts` (assert by grep); no variant or paraphrase
appears anywhere (assert the two-line version and any shortened form
are absent); no meta description exceeds 155 characters after the
change.

Edge: the tagline wraps sensibly at 390px without overflow; a page
with a long existing meta description is not truncated below 120
characters.

**PHASE 2 PLAYWRIGHT** at both viewports: the tagline is
`toBeVisible()` in the footer and on the homepage; no horizontal
scroll at 390px.

Gate: 3-part standard + `verify:seo` 100%. Commit: "feat: tagline in
the footer, homepage and brand constants".

---

## PHASE 3 — THE WELCOME EMAIL

**3.1 It fires on email confirmation, never on signup.** The founder's
decision, and the reasoning matters: an unconfirmed address may be a
typo, and sending to invalid addresses generates bounces that damage a
new sending domain's reputation. The Resend domain for
`readmyreport.com` was verified recently and has no reputation buffer.

Read how the confirmation callback works before wiring the trigger.
FIXES3 touched auth — **read its report first.**

**3.2 The copy — implement as written (B3):**

Subject: `You're in, [name] 🔬`

> **You're in, [name].**
>
> Most people get a lab report, see a column of numbers and arrows,
> and have no idea what any of it means for them.
>
> > **Every result is checked against the reference range printed on
> > your own report — not a generic range from somewhere else. Your
> > name and identifying details are removed before anything reaches
> > the AI — unlike pasting your report into a chatbot.**
>
> **Your first two reports are free. Here's what you get:**
>
> 🔬 **Every result explained** — what the test measures, in plain
> English
> 📊 **Your number in context** — where it sits against your lab's
> own range
> 💬 **Questions for your doctor** — specific to your results, not
> generic
> 📈 **Track changes over time** — see what's moved between reports
> 🔒 **Your data stays yours** — the original file is deleted within
> seconds
>
> > 💡 **Start by uploading your most recent report.** It takes about
> > 30 seconds and you'll see every value explained.
>
> **[Analyse My Report →]**
>
> *2 free reports · No card needed · Results always visible*
>
> ---
> *Understand your results. Ask better questions.*
> ReadMyReport · Privacy · Contact

**3.2b Existing users must not be emailed.** Wiring a
confirmation-triggered welcome email must not fire for accounts that
already confirmed before this session. **Verify the trigger is scoped
to new confirmations only** — a batch of unexpected welcome emails to
existing users would be both confusing and a deliverability risk on a
new domain (B8).

Count existing confirmed users and state the number, so the scale of
the risk is known:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.auth.admin.listUsers().then(({data,error}) => {
  if (error) return console.log(error);
  const confirmed = data.users.filter(u => u.email_confirmed_at).length;
  console.log('total users:', data.users.length, 'confirmed:', confirmed);
});
"
```

**3.3** The logo uses `public/logo-email.png` (200×200) at an absolute
URL — `https://readmyreport.com/logo-email.png`. **Not the SVG**; most
email clients will not render it.

**3.4** Every link absolute. The CTA points at `/upload`.

**PHASE 3 TESTS** (`tests/branding-welcome-email.test.ts`):

Positive: the template renders with the name interpolated; the CTA
links to the absolute upload URL; the tagline appears in the footer;
the logo `<img>` uses the PNG at an absolute URL.

Negative — critical: the email does **not** fire on signup (assert the
trigger is the confirmation callback); no banned string appears
("never leaves your device", "zero-knowledge", diagnosis language);
no relative URL anywhere; **stripping every `<img>` leaves the email
fully comprehensible** (B6 — assert the text content alone conveys the
message).

Edge: a name with non-ASCII characters renders correctly; a missing
name falls back gracefully without rendering "undefined"; a very long
name does not break the layout; the plain-text alternative conveys the
same information as the HTML version.

**Compliance assertions (B7), applied to every template:**
- `Reply-To` is set to `hello@readmyreport.com`
- A plain-text alternative exists and is non-empty
- A preheader is set deliberately, not left to default
- Where an unsubscribe is required, the link is present and resolves
- The trigger does not fire for already-confirmed existing users

Gate: 3-part standard. Commit: "feat: welcome email, fires on
confirmation".

---

## PHASE 4 — THE PRO AND RENEWAL EMAILS

**4.1 The Pro email fires on first successful payment** and carries
the invoice PDF as an attachment. Session A built the invoice
pipeline — **reuse it, do not reimplement.**

Subject: `Welcome to Pro, [name] 🎉`

> **Welcome to Pro, [name].** 🎉
>
> Thank you — it genuinely matters to a small product like this one.
>
> **Here's everything that's now yours:**
>
> 🧠 **A reading of your whole report** — what the results say
> together, not one at a time
> 💬 **Questions worth a doctor's time** — drawn from how your results
> relate
> 📄 **A sheet for your appointment** — print it or show it on your
> phone
> 📈 **Unlimited reports** — track as long as you need
> 👨‍👩‍👧 **Family profiles** — up to 4 people
> 🔔 **Retest reminders** — a gentle nudge when one's due
>
> Your GST tax invoice **[INVOICE_NO]** is attached as a PDF.
>
> If anything ever needs sorting, just reply to this email or write to
> hello@readmyreport.com — a real person will read it.
>
> **[Open ReadMyReport →]**

**4.2 The renewal email** — shorter, does not re-sell features the
subscriber already has:

Subject: `Your ReadMyReport renewal — invoice [INVOICE_NO]`

> **Your subscription renewed, [name].**
>
> Invoice **[INVOICE_NO]** is attached.
>
> You can cancel any time from your account settings. Cancelling stops
> future billing, and you keep access until the end of the period
> you've paid for.
>
> **[Open ReadMyReport →]**

**4.3 One live caller per template.** BornClock's audit found two
orphaned email templates and an admin screen advertising an email that
no longer sent. **List each template and its single caller** in the
report.

**4.4** An email send failure must never fail the payment or change
the grant — fire-and-forget, as Session A established.

**PHASE 4 TESTS** (`tests/branding-pro-emails.test.ts`):

Positive: the Pro template renders with the invoice number
interpolated; the renewal template renders; each has exactly one
caller (assert by grep).

Negative — critical: an email send failure does not change
`profiles.plan` or the payment record (assert the grant survives); the
renewal email does not re-list Pro features; no orphaned template
exists (assert every template in the directory has a caller); the
invoice attachment is a real PDF, never HTML named as one.

Edge: an invoice number at a series boundary renders correctly; a
payment where the invoice failed to generate sends the email stating
the invoice will follow, rather than failing; a name with non-ASCII
characters renders.

Gate: 3-part standard. Commit: "feat: Pro and renewal emails with
invoice attachment".

---

## PHASE 5 — SOCIAL PREVIEW IMAGE

**5.1** `public/og-default.svg` is a placeholder predating the brand.
It is what appears when someone shares a ReadMyReport link on
WhatsApp, LinkedIn or X — **the first impression for anyone arriving
via a share.**

**5.2** Generate a proper OpenGraph image: **1200×630**, using the
mark, the wordmark in Fraunces, the tagline, and the paper background
(`#FAF9F5`) with the botanical green accent.

**5.3 Produce a PNG, not an SVG.** Several social platforms do not
render SVG previews reliably. Generate `public/og-default.png` at
1200×630 and update the metadata to point at it. **Keep the SVG source
if useful, but the referenced file must be the PNG.**

**5.4** Confirm the OpenGraph URL is absolute in every metadata
declaration — a relative path produces no preview at all.

**PHASE 5 TESTS:**

Positive: `public/og-default.png` exists at exactly 1200×630; the
metadata references it at an absolute URL; the tagline appears in the
image.

Negative: no page references the old `og-default.svg` (assert by
grep); no OpenGraph URL is relative.

Edge: the image renders legibly when scaled to a small preview
thumbnail (state how this was checked); the file size is reasonable
for fast loading (under ~200KB).

Gate: 3-part standard + `verify:seo` 100%. Commit: "feat: branded
OpenGraph preview image".

---

## PHASE 6 — THE DOCTOR PDF

**6.1** The doctor sheet is the artefact a patient hands to a
clinician. It currently carries nothing identifying the product.

Add the mark and "ReadMyReport" to the header, and the tagline to the
footer. It now renders via `pdf-lib` (the REDESIGN session removed the
Browser Rendering dependency) — **read that implementation before
adding anything.**

**6.2 Print constraints, unchanged:** greyscale-legible, status as
colour + icon + word, system fonts only, A4. **The logo must not
consume space the clinical content needs** — it is an identifier, not
a banner.

**6.3** The existing medical disclaimer stays exactly as it is.

**PHASE 6 TESTS:**

Positive: the generated PDF contains the brand name and tagline; it
still contains every flagged parameter, the summary and the questions;
the response begins with `%PDF-`.

Negative — critical: the logo does not push clinical content onto an
extra page (assert page count for a fixture report is unchanged); the
disclaimer is still present; a generation failure returns a clear
error, never HTML named as a PDF.

Edge: a 40-parameter report still paginates without losing rows
(assert row count equals parameter count); the PDF is legible in
greyscale (state how verified).

**PHASE 6 PLAYWRIGHT:** as a pro fixture, click the download and
assert `page.waitForEvent('download')` fires and the file is
non-empty.

Gate: 3-part standard. Commit: "feat: brand identity on the doctor
sheet".

---

## PHASE 7 — VERIFICATION AND DEPLOY

**7.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**7.2 Regression matrix:**

| Area | Check | Result |
|---|---|---|
| Header | Mark visible, wordmark is live text | |
| Header | No horizontal scroll at 390px | |
| Favicon | Declared and resolving | |
| Tagline | Verbatim, single source in brand.ts | |
| Tagline | No variant anywhere | |
| Welcome email | Fires on confirmation, not signup | |
| Welcome email | Readable with images off | |
| Pro email | Invoice attached as real PDF | |
| Renewal email | Exactly one caller | |
| Reply-To | Set on every email | |
| Plain text | Alternative present on every template | |
| Preheader | Set deliberately per template | |
| Existing users | Not emailed retroactively | |
| Orphan templates | None | |
| OG image | PNG 1200×630, absolute URL | |
| Doctor PDF | Branded, page count unchanged | |
| verify:seo | 100%, no meta over 155 chars | |
| pii-strip | 22/22 + canary | |

**7.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```
The Edge Function is unchanged unless email templates live there —
**check and state which**.

**7.4 Live verification** — paste each:
```bash
curl -sI https://readmyreport.com/favicon.ico | head -3
curl -o /dev/null -sw "%{http_code}\n" https://readmyreport.com/logo.svg
curl -o /dev/null -sw "%{http_code}\n" https://readmyreport.com/og-default.png
curl -s https://readmyreport.com | grep -o 'og:image[^>]*' | head -2
```

**7.5 Founder checklist — four things:**
1. Open the site — is the logo in the header, and does it look right
   on a phone?
2. Check the browser tab — is the favicon the mark, not the Next.js
   default?
3. Paste `readmyreport.com` into WhatsApp — does the preview show the
   branded image and tagline?
4. Register a test account — does the welcome email arrive **after
   confirming**, with the logo and correct copy?

**If any fail, the automated tests were wrong. Say so plainly.**

**7.6** Update `PROJECT_CONTEXT.md`: the tagline as a permanent
constant, the mark-plus-live-text header decision and why, the
confirmation-not-signup email trigger and why, the OG PNG requirement,
and new lessons.

**7.7** Write `BRANDING_REPORT.md` with the matrix and each template's
single caller. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not redesign the mark or rewrite the tagline
- Must not rewrite the email copy — implement as given
- Must not fire the welcome email on signup
- Must not render the wordmark as an image in the header
- Must not use SVG for the email logo or the OG image
- Must not let an email failure affect a payment or a grant
- Must not claim clinical review anywhere
- Must not edit any frozen file
