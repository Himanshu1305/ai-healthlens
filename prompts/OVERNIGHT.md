# ReadMyReport — Overnight: Meera, Navigation, Content Pages, and Emails

## HOW TO USE
Read this file completely before doing anything. Execute PART A then
PART B sequentially. Commit after every numbered milestone. Do not ask
for approval. This session is designed to run overnight.

---

## WHAT THIS SESSION DELIVERS

**PART A — UI, navigation and emails (Phases 0–6):**
- Meera: named agent, dedicated `/meera` page, nav link, tab rename,
  10-question daily limit with counter, two-way signposting
- Results page tabs renamed and reordered
- Tab styling — bold active, botanical green underline
- `/privacy-first` and `/security` added to nav
- `/compare` moved to nav, embeddable version for emails
- Welcome email copy rewrite
- "Email me my results" → "Email me reminders" consent label fix

**PART B — Content pages (Phases 7–11):**
- Homepage security copy — bolder, AES-256, SOC 2 surfaced
- New `/why-readmyreport` page naming ChatGPT and Gemini explicitly
- "Cancer marker" terminology on 12 published tumour marker pages
- Articles 6–10 researched and written to Content V2 standard

---

## THE DECISIONS — FINAL, NOT OPEN FOR DEBATE

**Meera:**
- Name: Meera — warm, Indian, memorable
- Nav link: "Ask Meera" below Dashboard, signed-in users only
- Tab on results page: "Ask Meera"
- Dedicated page: `/meera` — indexed, SEO-optimised, Pro gated with
  upsell for free users
- Message limit: **10 per day** (not per session, not per report) —
  resets at midnight. Shows "X questions remaining today"
- The limit is a deliberate product decision to encourage daily return

**Results page tabs — new order and names:**
1. **Report summary** (was "What this means overall")
2. **Ask Meera** (was "Ask the agent")
3. **For your doctor** (unchanged)

**Tab styling:** bold text on the active tab, botanical green
`#0F6E56` underline or background indicator. Consistent with the
existing design system.

**Two-way signposting:**
- Inside "Report summary": *"This is what your results say together.
  To ask Meera about diet, lifestyle or next steps, open Ask Meera."*
- Inside "Ask Meera": *"Meera can help with diet, exercise and
  lifestyle questions. For explanations of your results, see Report
  summary."*

**Nav changes:**
- Main nav gains: **Privacy** (→ `/privacy-first`) and **Security**
  (→ `/security`)
- `/compare` moves from footer-only to nav and footer
- "Ask Meera" appears in the authenticated nav below Dashboard

**Welcome email copy — implement verbatim:**

Subject: `Welcome to ReadMyReport, [name]`

> **Welcome to ReadMyReport.**
>
> Thanks for signing up — we're glad you're here.
>
> Most people get a lab report, see a column of numbers and arrows,
> and have no idea what any of it means for them. That's what we're
> here to fix.
>
> **What you get**
>
> 🔬 **Every result explained** — what each test measures, in plain
> English
> 📊 **Your number in context** — compared against the range printed
> on your own report, not a generic one
> 💬 **Questions for your doctor** — specific to your results
> 📈 **Track changes over time** — see what's moved between reports
>
> **Your data stays yours**
>
> Your name and personal details are removed before anything reaches
> the AI. Your original file is deleted within seconds. We never sell
> your data or share it with advertisers — and we never use it to
> train anything.
>
> **Your first two reports are free.** Start by uploading your most
> recent one — it takes about 30 seconds.
>
> [Analyse My Report →]
>
> *2 free reports · No card needed · Results always visible*

**Consent label fix:** "Email me my results" → "Email me reminders"
with description: *"A gentle nudge when a retest is due. No marketing
emails."*

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, S1–S8, the design system, Content V2
citation standard, and all lessons. Then read `AGENT_REPORT.md`,
`BRANDING_REPORT.md`, `FIXES4_REPORT.md`. Then read:
`components/SiteHeader.tsx`, `app/(app)/results/[id]/page.tsx`,
`locales/en.json`, `lib/brand.ts`, `lib/email/`,
`app/(marketing)/page.tsx`, `app/(marketing)/pricing/page.tsx`,
`app/privacy-first/page.tsx`, `app/security/page.tsx`,
`app/compare/page.tsx`, `content/parameters/facts/tumour-markers.json`,
`scripts/verify-content.ts`, `app/sitemap.ts`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Never delete a failing test. Never weaken
an assertion. After five genuine attempts on one failure, log it in
`PROJECT_CONTEXT.md` and continue. Do not spend more than five
attempts on any single failure.

**FROZEN:** `lib/pipeline/pii-strip.ts`, `scrub.ts`, `flagging.ts`.
`verify:pii` stays 22/22 + canary.

**Tailwind v4** — tokens in `app/globals.css`. Never create
`tailwind.config.ts`.

**Design system:** botanical-green `#0F6E56`, paper background,
ink text, Fraunces headings, Source Sans 3 body, Inter banned,
mobile-first, 44px touch targets, no horizontal scroll at 390px.

**Content V2 citation standard applies to all new pages and
articles** — every factual claim citable, no invented statistics,
no diagnosis language, no medication names.

---

## ⛔ ABSOLUTE RULES

**N1. The welcome email copy is final — implement verbatim.**
Do not improve the wording. It was drafted and reviewed with the
founder.

**N2. Never claim certifications ReadMyReport does not hold.**
SOC 2 and ISO 27001 describe Supabase and Cloudflare — our
providers. The correct form: *"Built on SOC 2 / ISO 27001 certified
infrastructure."*

**N3. Never lie about ChatGPT or Gemini.** Every claim on the
`/why-readmyreport` page must be verifiable. Cite Google's published
API terms for the training prohibition. Do not invent capabilities
or limitations.

**N4. Bold, not dishonest.** The founder's instruction: *"no lying
but not hiding either — be aggressive."* State true things
confidently. Do not soften or hedge what is genuinely true.

**N5. Meera is Pro-only.** Free users see an upsell — never a
broken state or a 403 error page.

**N6. The `/meera` page is indexed.** It has full SEO treatment —
title, meta description, canonical, OG tags. It is a rankable page
for "AI health guide" and "ask about my lab results."

**N7. Articles follow Content V2.** Every claim cited. No diagnosis
language. No medication names. No invented statistics.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence applies in full.** `toBeVisible()` on every
meaningful assertion. DOM presence is not sufficient.

### Journey specs — mandatory

**`e2e/overnight-nav-journey.spec.ts`** at 390×844 and 1280×800 —
pageerror and console-error listener bound from step 1:

*Part 1 — signed-out user:*
1. Open homepage **by clicking** from a fresh tab — not `goto`
2. **Assert Privacy and Security are `toBeVisible()` in the nav**
3. Click Privacy — assert `/privacy-first` loads, title is correct
4. Click Security — assert `/security` loads, title is correct
5. Navigate back — assert the homepage renders correctly
6. Click Compare — assert `/compare` loads with the comparison table
   `toBeVisible()`
7. **Assert the Google API terms link exists and has an `href`**
   (the `/why-readmyreport` page links to it — assert it's a real
   external URL, not a placeholder)
8. `page.reload()` on `/privacy-first` — assert it still renders

*Part 2 — Pro user:*
9. Sign in as a Pro fixture
10. **Assert "Ask Meera" is `toBeVisible()` in the nav**
11. Click "Ask Meera" — assert `/meera` loads
12. Assert the report selector is `toBeVisible()`
13. Assert the page has a title tag and meta description (SEO)
14. **Sign out** — assert "Ask Meera" disappears from the nav
15. `page.reload()` — assert signed-out state persists

*Part 3 — Free user:*
16. Sign in as a free fixture
17. Click "Ask Meera" — assert the **upsell is `toBeVisible()`**
    not a broken page, not a 403
18. Assert the upsell links to `/pricing`
19. **Navigate to `/why-readmyreport` by clicking** from the homepage
20. Assert ChatGPT and Gemini are both `toBeVisible()` on the page
21. Assert the comparison table renders at 390px **without horizontal
    scroll**

*Part 4 — Article reading:*
22. Navigate to `/learn` — assert at least one article link is
    `toBeVisible()`
23. Click an article — assert it loads with a title, body text, and
    internal links
24. **Assert zero console errors and zero pageerrors collected from
    step 1**

**`e2e/overnight-tabs-journey.spec.ts`** at 390×844 and 1280×800 —
pageerror and console-error listener bound from step 1:

*Part 1 — Pro user full tab walk:*
1. Sign in as a Pro fixture with a completed report
2. Navigate to the report **by clicking** from the dashboard
3. **Assert `toHaveCount(3)` on the tab list** — exactly three tabs
4. **Iterate all tabs with `.all()`** and assert each label matches
   the expected name — Report summary, Ask Meera, For your doctor —
   in that exact order
5. **Assert the first tab (Report summary) is active by default**
   and has the botanical green indicator `toBeVisible()`
6. Click Report summary — assert the signpost text is `toBeVisible()`
7. Click Ask Meera — assert the signpost text is `toBeVisible()`
8. **Assert "X questions remaining today" counter is `toBeVisible()`**
9. Send one message — **assert the counter decremented by one**
10. Click For your doctor — assert questions list or PDF download
    is `toBeVisible()`
11. `page.reload()` — assert **tab order persists, active tab
    resets to Report summary**, counter still shows correct count
12. **Navigate to dashboard and back** — assert tabs still render
    correctly on return

*Part 2 — Free user:*
13. Sign in as a free fixture with a completed report
14. Open the report by clicking
15. Assert the Ask Meera tab exists — **click it and assert the
    upsell is `toBeVisible()`**, not a broken tab
16. Assert Report summary tab works for free users — content visible
17. Assert For your doctor tab works for free users

*Part 3 — Mobile specific:*
18. At 390px, assert **no horizontal scroll on the tab bar**
19. Assert all three tab labels are readable — not truncated or hidden
20. Assert the Ask Meera input is not obscured by the keyboard
    (assert the input is in the lower portion of the viewport)

**Zero console errors and zero pageerrors asserted at step 20.**

**Part 3 — verifiers every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7,
full vitest, `site-coverage` 0 orphans, `mobile-density` within budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, CLEANUP commits present. If a session is running, STOP.

---

## 🔄 ROLLBACK

```bash
git tag pre-overnight && git push origin pre-overnight
```
Revert:
```bash
git reset --hard pre-overnight
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

---

# PART A — UI, NAVIGATION AND EMAILS

## PHASE 0 — PRE-FLIGHT

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. Known baseline: 5 live-DB failures.

**0.4** Inventory of current tab labels from `locales/en.json`:
```bash
grep -n "tabAgent\|tabDoctor\|tabOverall\|tabMeera\|tabSummary" \
  locales/en.json
```
Paste output.

**0.5** Tag: `git tag pre-overnight && git push origin pre-overnight`

Commit: "overnight: pre-flight baseline".

---

## PHASE 1 — MEERA: TAB, LIMIT AND SIGNPOSTING

**1.1** Rename the agent tab in `locales/en.json`:
- `tabAgent` → `tabMeera` with value `"Ask Meera"`
- `tabOverall` → `tabSummary` with value `"Report summary"`
- Add signpost strings for both tabs

**1.2** Update `app/(app)/results/[id]/page.tsx`:
- New tab order: Report summary → Ask Meera → For your doctor
- Add the two-way signpost line inside each tab
- Bold active tab + botanical green underline via Tailwind tokens

**1.3** Change the daily message limit from 20 to 10.
The limit is per user per day — resets at midnight UTC. Find the
limit constant in the agent route and update it. The counter display
changes to "X questions remaining today."

**1.4** The daily reset: when a user opens the agent after midnight,
their count resets. Assert this in a test.

**PHASE 1 TESTS** (`tests/overnight-meera-ui.test.ts`):

Positive: tabs render in the correct order; active tab has the green
indicator; signpost text is visible in both tabs; counter shows
"10 questions remaining today" for a fresh Pro user; counter
decrements on each message.

Negative — critical: the old tab names "Ask the agent" and "What
this means overall" do not appear anywhere (assert by grep on
locales); a free user sees the upsell on Ask Meera, never a 403;
the counter cannot go below zero; the 11th message in a day is
blocked.

Edge: a user with 0 questions remaining sees a clear message and
cannot send; at midnight the count resets; the tab order is correct
at 390px without horizontal scroll.

**PHASE 1 PLAYWRIGHT:** the tabs journey spec above.

Gate: 3-part standard + mobile-density. Commit: "feat: Meera tab,
report summary tab, 10/day limit with counter".

---

## PHASE 2 — THE /meera PAGE

**2.1** Create `app/(marketing)/meera/page.tsx` — a dedicated,
indexed, SEO-optimised page.

**Full SEO treatment:**
- Title: `"Ask Meera — Your AI Health Guide | ReadMyReport"`
- Meta description: `"Meera knows your actual lab results. Ask about
  diet, exercise and lifestyle — grounded in your values, not generic
  advice. Pro feature on ReadMyReport."`
- Canonical, OG tags, structured data

**2.2 Page structure:**

**Hero:**
> **Meet Meera.**
> Your AI health guide — she knows your actual results.
>
> Most health chatbots give generic answers. Meera has read your
> report. Ask her what your HDL result means for your diet. Ask her
> what exercise suits someone with slightly elevated triglycerides.
> Ask her what questions are worth raising with your doctor.
>
> [Start with your results →] (→ /upload for free users, → /meera/chat
> or the results page for Pro)

**What Meera can help with:**
- Diet and nutrition grounded in your values
- Exercise and lifestyle recommendations
- Explaining what a parameter measures
- Preparing questions for your doctor

**What Meera won't do** (builds trust — honesty is a feature):
- She won't name, recommend or discuss medications
- She won't diagnose you
- She won't alarm you — if a value needs urgent attention, your
  results page already tells you

**How it works:**
1. Upload a report (free)
2. Upgrade to Pro
3. Select the report and ask Meera anything about it

**For free users:** a clear, warm upsell. *"Meera is a Pro feature.
Your first two reports are free — upgrade to ask Meera about them."*
CTA → `/pricing`

**2.3** The page is indexed (N6). Add to sitemap. Add to the footer
under Product.

**PHASE 2 TESTS:**

Positive: `/meera` returns 200; the page has a title, meta
description and canonical; it links to `/pricing` for free users;
it appears in the sitemap.

Negative: it does not claim Meera diagnoses or recommends medication;
no banned health claim appears; `verify:seo` stays 100%.

Edge: the page renders correctly at 390px; it is accessible (ARIA
headings in order); a search engine can index it (no noindex tag).

Gate: 3-part standard + `verify:seo` 100%. Commit: "feat: /meera
dedicated page, indexed and SEO-optimised".

---

## PHASE 3 — NAV AND /compare

**3.1** Add to the main nav (all users):
- **Privacy** → `/privacy-first`
- **Security** → `/security`

These are trust pages and your strongest differentiators. They belong
in the nav, not the footer. Position them after "How it works" and
before "Pricing."

**3.2** Add to the authenticated nav (signed-in users):
- **Ask Meera** → `/meera` — below Dashboard

Free users see it but it leads to the upsell on `/meera` (N5).

**3.3** Move `/compare` from footer-only to the nav under Pricing,
or as a standalone nav item. Also add it to the footer if not already
there.

**3.4 Embeddable compare section.** The founder intends to embed the
comparison in emails. Create a clean, self-contained section at
`/compare` that renders correctly when linked from an email — no
JavaScript dependency for the basic table, clean HTML fallback.

**PHASE 3 TESTS:**

Positive: Privacy and Security are visible in the nav at both
viewports; Ask Meera appears for signed-in users; `/compare` is
reachable from the nav.

Negative — critical: the nav does not break at 390px (assert no
horizontal scroll); adding nav items does not push the CTA button
off screen on mobile.

Edge: a signed-out user sees Privacy and Security but not Ask Meera;
the nav collapses correctly on mobile.

**PHASE 3 PLAYWRIGHT:** the nav journey spec above.

Gate: 3-part standard + mobile-density. Commit: "feat: Privacy,
Security and Ask Meera in nav; /compare promoted".

---

## PHASE 4 — WELCOME EMAIL AND CONSENT LABEL

**4.1** Replace the current welcome email template with the copy
in the Decisions section above. **Verbatim — do not improve it.**

**4.2** Change the consent label:
- `"Email me my results"` → `"Email me reminders"`
- Description: `"A gentle nudge when a retest is due. No marketing
  emails."`

Update in `locales/en.json`, the consent screen, and Settings.

**4.3** Confirm the welcome email still fires on confirmation (not
signup) and still logs on every path. EMAILS session fixed this —
do not reintroduce the bug.

**PHASE 4 TESTS** (`tests/overnight-email.test.ts`):

Positive: the welcome template renders the new copy; "Email me
reminders" appears on the consent screen and in Settings; the
template fires on confirmation.

Negative — critical: the old subject line and opening line do not
appear anywhere (assert by grep); the consent label "Email me my
results" does not appear anywhere; the send still logs its outcome.

Edge: a name with non-ASCII characters renders; a missing name falls
back gracefully; stripping images leaves the email comprehensible.

Gate: 3-part standard. Commit: "feat: welcome email rewrite and
consent label fix".

---

## PHASE 5 — PART A DOWNSTREAM SWEEP

**5.1** Mobile density budgets after nav additions.

**5.2** `site-coverage` — all new pages appear in the sitemap, no
orphans.

**5.3** The agent daily limit change: confirm existing tests that
assert 20 messages are updated to 10.

**5.4** The results page tab order change: confirm the doctor PDF
still downloads (the For your doctor tab is now third).

**5.5** `verify:seo` 100% — new pages have correct meta.

Gate: full regression. Commit: "overnight: Part A downstream sweep".

---

## PHASE 6 — PART A VERIFICATION AND DEPLOY

**6.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**6.2** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**6.3** Live checks:
```bash
for p in /meera /privacy-first /security /compare; do
  printf "%-20s " "$p"
  curl -o /dev/null -sw "%{http_code}\n" "https://readmyreport.com$p"
done
```
All should return 200.

Commit: "overnight: Part A complete and deployed".

---

# PART B — CONTENT PAGES

**Do not begin until Part A is committed and deployed.**

---

## PHASE 7 — HOMEPAGE SECURITY COPY

**7.1** The current homepage security section says:
*"Your name never reaches the AI. No ads. Your data is never sold."*

That's honest but soft. Replace with a bold trust strip using these
exact claims — all true, all verifiable (N2, N4):

```
🔒 AES-256 encryption — data encrypted in transit and at rest
🗑️ Deleted within seconds — your file is gone before you finish reading
🚫 Your name never reaches the AI — identity stripped before analysis  
📵 Google cannot train on your data — contractually prohibited on the
   paid API we use
🏗️ SOC 2 certified infrastructure — built on Supabase and Cloudflare,
   both independently audited
💰 No ads, ever — your health data is never sold or used for targeting
```

**7.2** Add a link to `/security` and `/privacy-first` from this
section. *"See exactly how we protect your data →"*

**7.3** The existing three bullet points on the homepage stay — add
the trust strip as a distinct visual section, not replacing what
exists.

**PHASE 7 TESTS:**

Positive: all six claims are visible on the homepage; the section
links to `/security` and `/privacy-first`.

Negative: no claim exceeds what is verifiable (N2); "SOC 2
certified" is attributed to infrastructure providers, not claimed
for ReadMyReport itself.

Edge: the trust strip renders at 390px without horizontal scroll;
it does not push the hero below the fold on a small screen.

Gate: 3-part standard. Commit: "feat: bold security trust strip on
homepage".

---

## PHASE 8 — /why-readmyreport PAGE

**8.1** Create `app/(marketing)/why-readmyreport/page.tsx`.

**Full SEO treatment:**
- Title: `"Why ReadMyReport beats ChatGPT and Gemini for lab results"`
- Meta description: `"ChatGPT sees your name and doctor. Gemini may
  train on your submissions. ReadMyReport strips your identity, deletes
  your file in seconds, and checks your values against your own lab's
  range — not a chatbot's training data."`
- Canonical, OG, indexed (N6)

**8.2 The page names ChatGPT and Gemini explicitly.** No softening,
no "consumer chatbots." (N3, N4)

**8.3 Page structure:**

**Hero:**
> **Your lab report deserves better than a chatbot.**
>
> ChatGPT and Gemini are remarkable tools. But they were not built
> for lab reports — and the differences matter.

**The comparison table** — bold, visual, specific:

| | ChatGPT | Gemini (free) | ReadMyReport |
|---|---|---|---|
| **What the AI sees** | Your full document — name, address, doctor, hospital ID | Your full document | An age band, sex, and the numbers. Never your name. |
| **Training on your data** | May be used to train models on consumer tier | May be used to train models on free tier | Contractually prohibited. We use Google's paid business API. [Verify yourself →](https://ai.google.dev/gemini-api/terms) |
| **Your file after upload** | No deletion guarantee | No deletion guarantee | Deleted within seconds by default |
| **Reference ranges** | Estimated from training data — not your lab's ranges | Estimated from training data | Checked against the range printed on your own report |
| **Critical value safety** | No dedicated safety layer | No dedicated safety layer | Detected in code, leads with an urgent-care message |
| **Your history** | No memory of previous reports | No memory of previous reports | Tracked across reports over time |
| **Ask Meera** | Generic answers | Generic answers | A health guide who has read your actual report |

**Why this matters — a real example:**
> You paste your blood test into ChatGPT. It sees your name, your
> doctor's name, your hospital ID, and your date of birth — everything
> printed on the report. It estimates whether your values are high or
> low from its training data, which may not match your lab's specific
> ranges. And on the free tier, that submission may be used to improve
> the model.
>
> ReadMyReport strips your identity before analysis. It checks your
> values against the ranges your lab printed — not a model's
> approximation. And Google's paid API terms prohibit training on
> your data.

**The honest section** (builds trust — hearlog pattern):
> **What we won't claim:**
> - We won't say we're HIPAA compliant — that's a US framework.
>   We operate under India's DPDP Act.
> - We won't claim ChatGPT or Gemini are unsafe — they are
>   remarkable tools, just not designed for this.
> - We won't claim perfect security — no online service can.

**CTA:** *"See exactly how ReadMyReport protects your data →"*
→ `/privacy-first`

And: *"Try it free — your first two reports are free."*
→ `/upload`

**8.4** Link to this page from:
- The homepage security section
- The `/privacy-first` page
- The footer under Product
- The Pro email (one line: "See why ReadMyReport is safer than a
  chatbot for lab results →")

**PHASE 8 TESTS:**

Positive: the page renders with the comparison table; ChatGPT and
Gemini are named; the Google API terms link is present; the page
is indexed; it appears in the sitemap.

Negative — critical: no false claim about ChatGPT or Gemini (assert
against a list of banned fabricated claims); the "honest section" is
present; no diagnosis language.

Edge: the comparison table renders at 390px without horizontal
scroll — use a card layout on mobile if the table overflows; all
external links open correctly.

Gate: 3-part standard + `verify:seo` 100%. Commit: "feat:
/why-readmyreport — ReadMyReport vs ChatGPT and Gemini, named".

---

## PHASE 9 — "CANCER MARKER" TERMINOLOGY

**9.1** Add "cancer marker" to the body copy of all 12 published
tumour marker pages. The H1 stays "Tumour markers" — body copy
uses both terms naturally. SEO and AEO value without changing the
clinical framing.

**The pattern** (vary naturally, do not template it identically
across all 12):
- In the `inPlainWords` or `purpose` field, add one sentence using
  "cancer marker" naturally
- In at least one FAQ entry, use both terms: *"CEA is sometimes
  called a cancer marker or tumour marker — the terms are used
  interchangeably."*
- In the meta description where appropriate

**9.2** The 12 published markers: PSA, Free PSA, Free-to-Total PSA
Ratio, CA-125, CEA, CA 19-9, AFP, HE4, CA 15-3, CA 27-29,
Thyroglobulin, Calcitonin.

**9.3** `verify:content` must stay 0/0 — the Content V2 citation
standard applies. Every new sentence citable. No invented claim.

**PHASE 9 TESTS:**

Positive: all 12 published markers contain "cancer marker" in body
copy; the FAQ on at least one uses both terms; meta descriptions
updated where applicable.

Negative — critical: the H1 still says "Tumour" not "Cancer" on
every page; no new diagnosis claim introduced; `verify:content` 0/0.

Edge: the term appears naturally, not as a repeated SEO keyword
stuffed identically into every page.

Gate: 3-part standard + `verify:content` 0/0. Commit: "content:
add cancer marker terminology to 12 published tumour marker pages".

---

## PHASE 10 — ARTICLES 6–10

**10.1** Research and write five articles to the Content V2 standard.
Choose topics from the highest-value gaps — parameters and health
topics that:
- Have high search volume in India
- Are not covered by the existing parameter pages
- Complement the existing four articles

**Suggested starting points for research** — confirm search volume
before writing, then proceed with the top five:
1. How to read a CBC (complete blood count) report
2. What high creatinine means and when to worry
3. Understanding thyroid test results (TSH, T3, T4)
4. What your cholesterol numbers actually mean
5. How to prepare for a blood test

**10.2** Each article follows Content V2:
- Every factual claim cited to a named source (ICMR, WHO, ADA,
  RSSDI, named peer-reviewed study)
- No diagnosis language — "may indicate", "worth discussing", never
  "you have"
- No medication names
- No invented statistics
- Minimum 800 words, maximum 1,500
- FAQ section, minimum 4 pairs
- Internal links to relevant parameter pages

**10.3** `publishEnv: 'production'` only after Content V2 passes.
If a topic cannot be written to the standard, leave it as staging
and state why.

**PHASE 10 TESTS:**

Positive: all published articles pass `verify:content`; each has a
title, meta description, canonical and OG tags; internal links
resolve; they appear in the sitemap.

Negative: no article makes a diagnosis; no medication is named; no
statistic without a citation.

Gate: `verify:content` 0/0 + `verify:seo` 100%. Commit per article:
"content: article — [title]".

---

## PHASE 11 — PART B VERIFICATION AND DEPLOY

**11.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**11.2 Final regression matrix:**

| Area | Check | Result |
|---|---|---|
| Tabs | Order: summary, Meera, doctor | |
| Tabs | Active tab green indicator | |
| Tabs | Signposting in both tabs | |
| Meera limit | 10/day, counter visible | |
| /meera page | Indexed, SEO, upsell for free | |
| Nav | Privacy, Security, Ask Meera visible | |
| Nav | No horizontal scroll at 390px | |
| /compare | In nav and footer | |
| Welcome email | New copy, fires on confirmation | |
| Consent label | "Email me reminders" | |
| Homepage | Trust strip with AES-256, SOC 2 | |
| /why-readmyreport | ChatGPT and Gemini named | |
| /why-readmyreport | Google API terms link present | |
| Cancer marker | In body copy on all 12 pages | |
| Articles | 5 published, verify:content 0/0 | |
| verify:pii | 22/22 + canary | |
| verify:seo | 100% | |

**11.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**11.4 Live checks:**
```bash
for p in / /meera /why-readmyreport /privacy-first /security /compare; do
  printf "%-24s " "$p"
  curl -o /dev/null -sw "%{http_code}\n" "https://readmyreport.com$p"
done
```

**11.5** Update `PROJECT_CONTEXT.md`: Meera's name and page, the
10/day limit decision and why, the tab naming and order, the nav
additions, the welcome email as final copy, the bold security
positioning, and new lessons.

**11.6** Write `OVERNIGHT_REPORT.md` with the full matrix, the
articles published and held back, and any UNPROVEN items. Push to
develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not change the welcome email copy — implement verbatim
- Must not claim SOC 2 for ReadMyReport itself — only for providers
- Must not fabricate any claim about ChatGPT or Gemini
- Must not soften the ChatGPT/Gemini comparison — name them
- Must not use diagnosis language in any article or page
- Must not publish an article that fails verify:content
- Must not break the nav at 390px
- Must not make Meera accessible to free users without the upsell
- Must not change the tab order from: summary, Meera, doctor
- Must not edit any frozen file
- Must not report anything fixed without live evidence
