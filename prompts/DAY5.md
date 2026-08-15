# AI HealthLens — Day 5: Content, Discovery & SEO/AEO/GEO Prompt

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–8
sequentially. Commit after every numbered milestone. Do not ask for approval.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully first. Then read
`lib/types.ts`, `app/globals.css`, `locales/en.json`, `lib/brand.ts`,
`components/SiteHeader.tsx`, `components/SiteFooter.tsx`,
`content/parameters/data.ts`, `content/learn/articles.ts`,
`lib/pipeline/pii-strip.ts` (for the PARAM_ALLOWLIST — do not edit it).

**Commit after every numbered milestone** with a descriptive message.

**Test-fix-retest.** Run tests after every phase. Diagnose from the real
error, fix, rerun until green. After 5 genuine attempts on one failure,
log it in PROJECT_CONTEXT.md Open items and continue. Never delete a
failing test. Never weaken an assertion. Never skip to force green.

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts`, `supabase/migrations/`, `app/(marketing)/page.tsx`,
`pricing/page.tsx`, `security/page.tsx`, `app/legal/*`, `app/layout.tsx`.
Exception: `components/SiteHeader.tsx` and `SiteFooter.tsx` MAY be edited
(Phase 1) — read them fully first, make surgical changes only.

**Workers filesystem rule (Lesson #7):** never `readFileSync` in a
page/route/component. All content is bundled as TypeScript modules.

**Tailwind v4:** tokens are CSS variables in `app/globals.css` under
`@theme`. Never create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, Inter banned, status = colour +
icon + label, red ONLY for critical medical values, mobile-first.

**i18n:** all user-facing copy in `locales/en.json`. Add keys, never
remove. Brand name only from `lib/brand.ts`.

---

## ⛔ ABSOLUTE CONTENT TRUTH RULES (violating these is a launch-blocking failure)

These govern every word written in this session.

**T1. NEVER claim data does not go to the internet.** It does — Google
Document AI (OCR) and Google Gemini (analysis) are internet API calls.
Any phrasing like "never leaves your device", "never goes online",
"fully offline", "we never see your data", "zero-knowledge",
"end-to-end encrypted" is BANNED and must fail the content verifier.

**T2. The TRUE privacy claims (use these exact ideas):**
- Your name and identifying details never reach the AI — only an age
  band, sex, and the numeric values are sent
- Your original file is deleted within seconds unless you opt into the vault
- The AI providers operate under business API terms that prohibit
  training on your data
- Stored values are encrypted in transit, at rest, and again at the
  field level
- Never sold, never shared with advertisers or data brokers
- Delete everything permanently, anytime
- Built on SOC 2 Type II / ISO 27001-certified infrastructure (that
  describes the providers — never claim our own certification)
- Honest hedge: no online service can promise perfect security

**T3. NEVER claim the Indian Medical Association (IMA) publishes
reference ranges.** It does not. Any "IMA range" claim is BANNED.

**T4. Reference-range sourcing hierarchy — every single range on every
page must name its real source:**
1. The lab's own printed range (primary — always correct for that result)
2. Published Indian data where it genuinely exists (ICMR, named
   peer-reviewed Indian studies) — cite the actual body/study
3. International standards — WHO, ATA (thyroid), ADA (glucose/HbA1c),
   NCEP/AHA (lipids), KDIGO (kidney) — cite the actual body
If no reliable published range exists for a parameter, say so plainly
and rely on the lab's printed range. NEVER invent a number.

**T5. Marketing language boundary (regulatory):** say "understand /
track / prepare / explain / check / learn". NEVER "diagnose / detect
disease / screen for / know what's wrong / medically reviewed / AI
doctor / cure / treat".

**T6. No medical reviewer exists.** Never imply one. Never write
"medically reviewed", "doctor-approved", "reviewed by our medical team".
Credibility comes from transparent, named citations — say that instead.

**T7. Every content page carries a visible "Last reviewed: <date>"
line** (Google checks YMYL currency) and `reviewed: false` in
frontmatter until the founder approves it, rendering a small amber
"Draft — pending review" banner.

**T8. No mental-health, parenting, or psychology content.** Out of
domain, out of scope, different risk profile.

---

## 🔍 SEO / AEO / GEO REQUIREMENTS (apply to EVERY content page built today)

This is the product's primary growth engine. Non-negotiable per page:

1. **Answer-first opening** — the direct answer in the first 2–3
   sentences, before any preamble. AI engines quote openings.
2. **Question-form H2s** matching real search phrasing ("What does high
   LDL mean?" not "LDL Elevation").
3. **Layman's language in the H1, URL slug, and meta description;
   clinical precision in the body.** ("sugar test" in headings,
   "fasting plasma glucose" in body.)
4. **FAQ block** — minimum 4 Q&As per page, with `FAQPage` JSON-LD.
5. **Inline citations** in the form `[WHO, 2011]`, `[ADA, 2024]`,
   `[ICMR]` etc., plus a Sources section at page bottom listing the
   full source names. Never a citation you cannot name.
6. **JSON-LD**: `MedicalWebPage` for parameter/panel pages, `Article`
   for learn articles, `FAQPage` for the FAQ block, `BreadcrumbList`
   for the breadcrumb trail.
7. **Breadcrumbs** rendered visually AND in schema.
8. **Internal linking (cluster strategy)** — every parameter page links
   to: its panel pillar page, 3–5 related parameters in the same panel,
   and any relevant learn article. Every panel page links to all its
   parameters. This topical clustering is what builds authority.
9. **Unique meta description** per page, 120–155 chars, answer-first.
10. **Canonical URL** absolute, from `lib/brand.ts`.
11. **Cluster, don't fragment** — related long-tail terms go on ONE
    comprehensive page, never one thin page per keyword variant.
12. **Every page in `sitemap.ts` and in `public/llms.txt`.**
13. **Last reviewed date** visible on the page.

---

## PHASE 0 — PRE-SETUP

0.1 Perform all reads listed under "Read before write". Note the exact
Tailwind token names from `globals.css` and the existing shape of
`content/parameters/data.ts` and `content/learn/articles.ts` — today's
content must extend those structures, not replace them.

0.2 Confirm current counts and record them in the final report:
```bash
grep -c "canonical:" content/parameters/data.ts
grep -c "slug:" content/learn/articles.ts
```

0.3 Extend `scripts/verify-content.ts` with the truth rules BEFORE
writing any content, so violations fail immediately. Add banned-phrase
scanning across `content/`, `app/`, and `locales/` for:
`never leaves your device`, `never goes to the internet`,
`never goes online`, `fully offline`, `we never see your data`,
`zero-knowledge`, `end-to-end encrypted`, `IMA range`,
`Indian Medical Association range`, `medically reviewed`,
`doctor-approved`, `diagnose`, `detect disease`, `screen for`,
`AI doctor`, `cure`, `100% secure`, `completely safe`.
Exit non-zero on any hit. Run it now — must be 0/0 before Phase 1.

Commit setup.

---

## PHASE 1 — NAVIGATION + SITE SEARCH

The site currently has ~30 content pages that are unreachable from the
UI. This phase is the highest-value fix in the session.

**1.1 Rebuild the header nav** (`components/SiteHeader.tsx` — read first):

Desktop layout:
```
{brand}   Learn ▾   Parameters   How it works   Pricing   [search]   Sign in   [Analyze a report (free)]
```
- "Learn" is a dropdown listing the three categories from
  `content/learn/categories.ts` plus "All articles" → `/learn`
- "Parameters" → `/parameters`
- "How it works" → `/how-it-works`
- Search icon/box (Phase 1.3)
- Auth state via the existing `AuthNav` client island — preserve it
- Mobile: hamburger → full-screen panel with the same links, search at
  the top, CTA at the bottom. Touch targets ≥44px.

Keep the existing design tokens. No gradients, no new colours.

**1.2 Extend the footer** (`components/SiteFooter.tsx` — read first):
Add a third column "Learn" with: All articles, Parameters, Panels,
Pregnancy tests, How it works. Keep existing Product and Legal columns.

**1.3 Site search — client-side, zero-cost:**

- `scripts/build-search-index.ts` (tsx): generates
  `public/search-index.json` at build time from `content/parameters/data.ts`,
  `content/learn/articles.ts`, panel pages, and static pages. Each entry:
  `{ title, slug, type, keywords[], synonyms[], excerpt }`.
  **Crucially, pull synonyms from the `PARAM_ALLOWLIST` tokens in
  `lib/pipeline/pii-strip.ts`** (read-only) so "Hb", "HGB", "sugar test",
  "SGPT" all find the right page — this is a real advantage over
  competitors whose search only matches titles.
- Wire it into the build (`prebuild` npm script).
- `components/SiteSearch.tsx`: client component. Fetches the index once
  on first focus, filters as the user types (title match > synonym match
  > keyword match > excerpt match), shows max 8 grouped results
  (Parameters / Panels / Articles), keyboard navigable (↑↓, Enter, Esc),
  ARIA combobox roles. Empty state suggests 5 popular parameters.
  Mobile: full-screen overlay.
- `app/search/page.tsx`: a full results page for Enter-without-selection,
  `noindex`, reads `?q=`.

**PHASE 1 TESTS** (`tests/phase1-nav-search.test.ts` + Playwright):

Positive: search index generated with ≥50 entries; searching "Hb" returns
Hemoglobin; searching "sugar" returns Fasting Glucose/HbA1c; searching
"SGPT" returns ALT; nav contains Learn, Parameters, How it works, Pricing;
footer contains the Learn column; mobile hamburger opens the panel.

Negative: searching gibberish ("zzzqqq") returns the empty state, not a
crash; search page with no `?q=` renders the prompt state; `/search` is
`noindex`.

Edge: search with a single character does not fire (min 2 chars); search
with special characters is escaped safely (no XSS via `?q=`); index fetch
failure degrades gracefully to a link to `/parameters`; keyboard nav
wraps correctly at list ends.

Playwright (390×844 and 1280×800): nav renders at both widths; every nav
link returns 200; search opens, accepts input, shows results, navigates
on Enter.

Gate: all green, `verify:content` 0/0. Commit.

---

## PHASE 2 — PARAMETERS 22 → 150 + PANEL PILLAR PAGES

**2.1 Expand `content/parameters/data.ts` to ~150 parameters.**

Extend the existing `ParameterPageContent` interface with:
```ts
panel: PanelKey;              // which panel it belongs to
alsoKnownAs: string[];        // synonyms for search + "also called" line
whyTested: string;            // why a doctor orders it
highMeans: string;            // informational, never diagnostic
lowMeans: string;
factorsAffecting: string[];   // food, time of day, medication, illness
indiaContext?: string;        // only where genuinely relevant + citable
sources: Source[];            // { body: string; detail: string; year?: string }
lastReviewed: string;         // ISO date
reviewed: boolean;            // false until founder approves
```

Panels to cover (`PanelKey`): `cbc`, `lipid`, `liver`, `kidney`,
`thyroid`, `diabetes`, `vitamins`, `minerals`, `hormones`, `cardiac`,
`inflammation`, `urine`, `iron`, `electrolytes`.

Cover the parameters that actually appear on Indian and international
lab reports, including at minimum: **CBC** — Hemoglobin, RBC, WBC,
Platelets, Hematocrit/PCV, MCV, MCH, MCHC, RDW, Neutrophils, Lymphocytes,
Monocytes, Eosinophils, Basophils, ESR. **Lipid** — Total Cholesterol,
LDL, HDL, VLDL, Triglycerides, Non-HDL, TC/HDL ratio, Lipoprotein(a),
ApoB. **Liver** — Total/Direct/Indirect Bilirubin, ALT(SGPT), AST(SGOT),
ALP, GGT, Total Protein, Albumin, Globulin, A/G ratio. **Kidney** —
Creatinine, Urea/BUN, Uric Acid, eGFR, Cystatin C. **Thyroid** — TSH,
T3, T4, FT3, FT4, Anti-TPO, Thyroglobulin. **Diabetes** — Fasting
Glucose, PP Glucose, Random Glucose, HbA1c, Fasting Insulin, HOMA-IR,
C-Peptide, OGTT. **Vitamins** — D (25-OH), B12, Folate, B6, A, E, K.
**Minerals/Electrolytes** — Calcium, Ionised Calcium, Magnesium,
Phosphorus, Sodium, Potassium, Chloride, Bicarbonate, Zinc. **Iron** —
Serum Iron, Ferritin, TIBC, UIBC, Transferrin Saturation. **Cardiac** —
hs-CRP, Homocysteine, Troponin, CPK, CK-MB, LDH, NT-proBNP.
**Inflammation** — CRP, ESR, Procalcitonin. **Hormones** — Testosterone,
Estradiol, Progesterone, LH, FSH, Prolactin, Cortisol, DHEA-S, PSA,
AMH, Beta-hCG. **Urine** — pH, Specific Gravity, Protein, Glucose,
Ketones, Blood, Leukocyte Esterase, Nitrite, Urobilinogen, Microalbumin,
ACR, RBC/HPF, WBC/HPF, Epithelial cells, Casts, Crystals.

**Sourcing discipline (T4) — for every single range:**
- Name the real body: WHO, ADA, ATA, NCEP/ATP III, AHA/ACC, KDIGO,
  CLSI, ICMR, or a named peer-reviewed study.
- Where a genuine India-specific published range exists, include it
  labelled with its actual source. Where it does NOT, say plainly:
  "No India-specific national reference interval is published for this
  parameter; your lab's printed range is the most reliable comparison."
- **Never write an unsourced number. Never attribute anything to the IMA.**
- Always state: ranges vary by lab, method, and equipment — the range
  printed on your own report is the one that applies to your result.

**Region handling: ONE page per parameter** with a region-aware ranges
block (India view + international view both visible, user's locale
first). Do NOT create separate regional pages — it splits ranking
authority and risks duplicate content.

**2.2 `content/parameters/panels.ts` + `app/parameters/panels/[slug]/page.tsx`**
— pillar pages for each panel: what the panel measures, why it's ordered,
what each parameter in it contributes, how the parameters relate to each
other, how to read the panel as a whole, FAQ, links to every parameter
in the panel. These are the pillar; parameter pages are the cluster.

**2.3 Rewrite `app/parameters/page.tsx`** as a proper index: grouped by
panel, searchable/filterable client-side, each entry showing name +
synonyms, links to both panel and parameter pages.

**2.4 Update `app/parameters/[slug]/page.tsx`** to render all new fields
with the full SEO/AEO/GEO structure listed above (answer-first,
question H2s, FAQ + schema, breadcrumbs + schema, citations, Sources
section, related-parameter cluster links, last-reviewed line, draft
banner when `reviewed: false`).

**PHASE 2 TESTS** (`tests/phase2-parameters.test.ts`):

Positive: ≥150 parameters present; every parameter has ≥1 named source;
every parameter has ≥4 FAQ entries; every parameter belongs to a valid
panel; every panel page lists all its parameters; every parameter links
to its panel; `/parameters/hemoglobin`, `/parameters/hba1c`,
`/parameters/ldl-cholesterol`, `/parameters/tsh`,
`/parameters/panels/lipid` all render; JSON-LD present and valid on
each type; sitemap contains every parameter and panel URL.

Negative: no parameter contains an unsourced numeric range (assert every
range object has a non-empty `sources` entry); no page contains "IMA"
as a range source; no page contains banned marketing terms; duplicate
slugs do not exist; `/parameters/not-a-real-thing` → 404.

Edge: parameter with no India-specific range renders the honest
"no national interval published" statement instead of a number; a
parameter with special characters in its name ("ALT (SGPT)") produces a
clean slug and valid URL; a panel with a single parameter renders
correctly; a parameter belonging to two panels (e.g. ESR in CBC and
Inflammation) appears in both without duplicate pages.

Gate: all green, `verify:content` 0/0, build clean. Commit.

---

## PHASE 3 — PREGNANCY CLUSTER

Pregnancy is in-domain (pregnant women get more blood tests, on a fixed
schedule, with genuinely different ranges) and underserved for Indian
data. It must be **more conservative than any other content**.

**3.1 `content/pregnancy/data.ts`** — trimester-aware content for the
tests that actually run in antenatal care: Hemoglobin, TSH/FT4, Fasting
& OGTT glucose, HbA1c, Blood group & Rh, Ferritin/Iron studies, Vitamin
D, B12, Platelets, Urine routine/protein, TORCH, HIV/HBsAg/VDRL (state
these are routine screening offered in antenatal care — informational
only), Double/Triple/Quadruple marker, NT scan bloodwork.

For each: what it is, why it's done in pregnancy, when in the schedule
it's typically done, **trimester-specific ranges where published data
exists** — with the actual source named — and what to discuss with the
obstetrician.

**Sourcing for pregnancy is stricter.** Where trimester-specific Indian
data exists, cite the named study and note the population/hospital.
Where the ATA/ADA/WHO position applies, cite the body. Explicitly note
that ATA guidance itself recommends population- and laboratory-specific
trimester ranges, and that a single global number is not appropriate.
Where no reliable trimester-specific range exists, say so.

**3.2 Extra safety layer on every pregnancy page:**
- A prominent (amber, non-alarming) line at the top: informational only;
  antenatal results should always be discussed with your obstetrician.
- No reassurance language that could delay care ("probably fine",
  "nothing to worry about" — banned on these pages).
- An explicit line that anaemia and gestational diabetes are common,
  manageable, and specifically what antenatal testing is designed to
  catch early — framed calmly, directing to the doctor.

**3.3 Routes:** `app/pregnancy/page.tsx` (pillar: what tests happen
when, by trimester), `app/pregnancy/[slug]/page.tsx` (per test),
plus a trimester view `app/pregnancy/trimester/[n]/page.tsx` (1|2|3)
listing that trimester's tests. Full SEO/AEO/GEO structure on all.

**3.4** Add "Pregnancy tests" to the nav Learn dropdown and the footer.

**PHASE 3 TESTS**: pillar + at least 8 test pages + 3 trimester pages
render; every page carries the obstetrician line; every trimester range
names its source; banned reassurance phrases absent (assert); schema
valid; sitemap updated; `/pregnancy/trimester/4` → 404.

Gate: green, verify:content 0/0. Commit.

---

## PHASE 4 — PRIVACY & "WHY NOT JUST USE CHATGPT?" PAGE

This is the page the founder will promote everywhere. It must be
scrupulously honest — its persuasive power comes from transparency, not
absolutes.

**4.1 `app/privacy-first/page.tsx`** (slug: `/privacy-first`), indexable,
in the nav footer and linked from the landing page trust strip.

Structure:

**H1:** "What happens to your lab report when you upload it"

**Answer-first opening (2–3 sentences):** we remove your identity before
anything is analysed, delete the original within seconds, and never
allow the AI to be trained on your data — here is exactly how, step by
step.

**Section: Exactly where your data goes** — an honest, numbered
data-flow walkthrough. State plainly that the report IS sent over the
internet to two Google services, and that this is what makes analysis
possible:
1. Upload — file arrives over an encrypted (TLS) connection into
   private storage.
2. Reading — the file is sent to Google Document AI to extract the text
   and tables. This is an internet API call under business terms.
3. Deletion — the original file is deleted within seconds of extraction
   (unless the user has explicitly opted into the encrypted vault).
4. De-identification — before anything reaches the AI, an allowlist
   builder constructs the payload from scratch: an age band, sex, any
   conditions the user typed, and the numeric values with their ranges.
   Names, addresses, phone numbers, doctor names, hospital IDs and dates
   are never included — there is no code path that copies raw report
   text into the AI request.
5. Analysis — those anonymous numbers are sent to Google Gemini under a
   paid business API, whose terms prohibit using the content to train
   models.
6. Storage — if the user has consented to keep history, values are
   stored encrypted at rest and encrypted again at the field level.
7. Deletion — one click removes everything, permanently.

**Section: "Why not just paste it into ChatGPT or Gemini?"** — a fair,
factual comparison. Make these points, each framed as a difference in
design rather than an attack:
- A consumer chatbot receives the **entire document**, including the
  name, address, doctor, hospital ID and dates printed on it. AI
  HealthLens sends only anonymous numbers.
- On consumer tiers, submitted content may be retained and used to
  improve the service, and human reviewers may see it. AI HealthLens
  uses paid business APIs where training on the content is prohibited.
- A general chatbot has no deletion guarantee for the uploaded file.
  AI HealthLens deletes the original within seconds by default.
- **A chatbot decides whether a value is "high" from its own memory.**
  AI HealthLens computes every flag in code, against the reference
  range printed on the user's own report — the AI is never allowed to
  decide a range or a flag, only to explain one.
- A general chatbot has no critical-value safety layer. AI HealthLens
  detects panic values deterministically and leads with an
  urgent-care message.
- A chatbot has no memory of previous reports, so no trends. AI
  HealthLens tracks values across reports over time.
- Both are informational, not medical advice — say this plainly and do
  not claim superiority in medical accuracy.

Include a comparison table (this page's core asset), colour + icon +
label per row, no red.

**Section: What we will never say** — an honesty section that
distinguishes the product: we will not tell you your data never leaves
your device (it does — that's how the analysis works); we will not
claim we cannot see your data (our servers process it to produce your
results); we will not claim certifications we do not hold; and no online
service can promise perfect security. State that being straight about
this is the point.

**Section: What we promise instead** — the T2 list.

**FAQ** (≥6, FAQPage schema): Does my report go to the internet? (yes —
here's exactly where). Can your staff read my results? Is my name sent
to the AI? Is the AI trained on my report? What if I want nothing
stored? How do I delete everything? Is this HIPAA compliant? (honest
answer per existing trust doc.)

**4.2** Link it from: the landing trust strip, `/security`, the footer,
the upload page microcopy, and `llms.txt`.

**PHASE 4 TESTS**: page renders; contains the 7-step data flow; contains
the comparison table; contains the "what we will never say" section;
`verify:content` finds zero banned absolutes ON THIS PAGE especially;
FAQPage schema valid; no red elements; linked from footer and /security;
mobile renders without horizontal scroll.

Gate: green. Commit.

---

## PHASE 5 — ETHICAL ENGAGEMENT (no dark patterns)

Per non-negotiable #10: retention through usefulness only. No streaks,
no badges, no guilt, no fake urgency, no fear-based upsells.

**5.1 Retest reminders** — `lib/engagement/retest.ts`: for each tracked
parameter, a sensible typical retest interval (with the caveat that only
a doctor can decide what's right for the individual). If a user has
consented to email and a report is older than the interval, a gentle
reminder is queued. Copy: "It's been about 6 months since your last
lipid panel. Many people retest around this time — worth asking your
doctor if it's right for you." Never: "Your health is at risk."

**5.2 Trend improvement surfacing** — on the dashboard, when a
previously out-of-range value has moved back toward or into range,
surface it calmly and positively ("Your Vitamin D has moved from 18 to
31 ng/mL since March"). This is inherently motivating and truthful.
Only show it when the data supports it — never manufacture progress.

**5.3 Family completeness (not a score)** — "3 of 4 family members have
a report from the last year." Factual, no gamified points, no pressure.

**5.4 Annual health review** — a year-in-review page summarising reports
uploaded, parameters tracked, values that changed, values that stayed
stable, and questions raised. **No synthetic health score of any kind.**

**5.5** Add a settings toggle for reminder emails (respects the existing
email consent purpose — never send without it).

**PHASE 5 TESTS**: retest interval logic returns sensible values per
parameter; reminder is NOT queued without email consent; reminder is not
queued twice for the same report; improvement surfacing appears only
when values genuinely improved; family completeness counts correctly
with 0, 1 and many members; annual review renders with zero reports
(empty state) and with many; **assert the codebase contains no streak,
badge, or points logic** (grep for `streak`, `badge`, `points`,
`leaderboard` → zero hits in app code).

Gate: green. Commit.

---

## PHASE 6 — BOUNDED AI ASSISTANT

Strictly three jobs. Not a general health chatbot.

**6.1 `lib/ai/assistant.ts`** with exactly these intents:
1. `explain_simpler` — re-explain one parameter from the user's own
   report in plainer words. Input is the already-generated explanation
   plus the parameter's data. No new medical claims.
2. `trend_question` — answer "how has X changed?" purely from the user's
   stored `report_parameters` history. The numbers come from the
   database, not the model — the model only phrases the answer.
3. `doctor_questions` — generate better questions to ask the doctor,
   grounded in the user's actual flagged values.

**Refusal path:** anything outside these three (symptoms, medication,
diagnosis, "should I be worried", general health advice, non-health
topics) returns a calm scripted redirect: "I can explain the results in
your report and how they've changed over time, but I can't advise on
symptoms or treatment — that's a conversation for your doctor." No
model freedom in the refusal.

**6.2** Same validator as the analysis path: banned diagnosis/treatment/
dosage/alarmist patterns; must not invent parameter names or values;
one retry then fail closed with the scripted fallback.

**6.3** UI: on the results page, a "Explain this more simply" action per
parameter card, and a small assistant panel with the three suggested
prompts only — no free-text-first design. Free text is allowed but
routed through intent classification and the refusal path.

**6.4** Gate to authenticated users with `ai_chat` consent; meter via
`usage_events`.

**PHASE 6 TESTS**: each of the three intents returns a valid, grounded
response (mock the model); trend answers use DB numbers not model
numbers (assert the number in the response exists in the fixture data);
out-of-scope prompts ("do I have diabetes?", "what medicine should I
take?", "what's the weather") ALL return the scripted refusal;
prompt-injection fixture inside a user question does not change the
system behaviour; response containing a diagnosis phrase fails the
validator; assistant is unavailable without consent.

Gate: green. Commit.

---

## PHASE 7 — SEO / AEO / GEO HARDENING

**7.1** Audit every page built today against the 13-point checklist.
Write `scripts/verify-seo.ts` that programmatically asserts, for every
content page: an H1 exists and is unique; ≥1 question-form H2; a FAQ
block with ≥4 items; FAQPage + (MedicalWebPage|Article) + BreadcrumbList
JSON-LD present and parseable; meta description present and 120–155
chars; canonical absolute; ≥3 internal links; ≥1 named citation; a
"Last reviewed" date present. Exit non-zero on any failure.

**7.2** Regenerate `sitemap.ts` to include every parameter, panel,
pregnancy, article, and static page, with sensible priorities
(home 1.0, panels/pregnancy pillars 0.9, parameters/articles 0.8,
privacy-first 0.9, legal 0.3) and `lastModified` from each page's
`lastReviewed`.

**7.3** Rewrite `public/llms.txt` to list the full content map by
section, so AI crawlers can enumerate the site. Include a one-line
description of what the site does and the honest privacy summary.

**7.4** Add `components/RelatedContent.tsx` used across parameter,
panel, pregnancy and article pages — the cluster-linking component.

**7.5** Verify AI-crawler readability: every content page must be fully
server-rendered with content in the initial HTML (no client-only
rendering of the main content). Assert by checking the built output
contains the page's opening sentence.

**PHASE 7 TESTS**: `verify-seo` passes on 100% of content pages; sitemap
entry count equals the number of public pages; llms.txt lists every
section; no content page renders its body client-side only.

Gate: green. Commit.

---

## PHASE 8 — FULL SWEEP, DOCS, DEPLOY

**8.1** Run in sequence, fixing regressions and rerunning until all pass
simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii
npm run verify:content
npm run verify:seo
npm run verify:rls
npm run test:e2e
npm run build
```
`verify:pii` must remain 22/22 + canary (nothing today touches it).

**8.2** Update `PROJECT_CONTEXT.md`: Day 5 decisions (nav + client-side
search with synonym index, ~150 parameters with named-source discipline,
panel pillar/cluster architecture, pregnancy cluster with stricter
safety, the honest privacy/comparison page and why absolute claims are
banned, ethical engagement without gamification, bounded three-intent
assistant, SEO verifier), new numbered lessons, updated runbook (new
scripts), updated open items.

**8.3** Deploy:
```bash
npm run cf:build && npm run cf:deploy
```
Verify 200 on: `/`, `/parameters`, `/parameters/hemoglobin`,
`/parameters/panels/lipid`, `/pregnancy`, `/privacy-first`, `/learn`,
`/search`, `/sitemap.xml`, `/llms.txt`, plus a spot-check of 5 random
new parameter pages.

**8.4** Write `DAY5_REPORT.md`: phase table; before/after parameter and
page counts; test summary; the founder review queue (every page with
`reviewed: false`, grouped by section); a list of every parameter where
no India-specific published range was found (so the founder knows what's
genuinely unavailable vs missing); open items.

**8.5** Final commit and push. Print the report.

---

## LAUNCH

```bash
cd ~/Development/ai-healthlens
caffeinate -is claude --dangerously-skip-permissions
```
Paste:
```
Read prompts/DAY5.md carefully and execute it completely, PHASE 0
through PHASE 8. Do not ask for approval.
```
