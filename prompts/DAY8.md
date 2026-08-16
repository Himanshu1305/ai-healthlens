# AI HealthLens — Day 8: Exact-Value Capture, Units, Report Mechanics & Publish Gating

> **Sequencing note:** this prompt was authored before Day 7 and is run
> AFTER it. All Day-7 standards (plain language S1–S8, direction field,
> uncapped grouped questions, mobile density tokens and height budgets)
> are already in force and are inherited by everything built here.
> Read `PROJECT_CONTEXT.md` first — it is the authority.

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–8
sequentially. Commit after every numbered milestone. Do not ask for approval.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully first. Then read
`lib/types.ts`, `app/globals.css`, `locales/en.json`, `lib/brand.ts`,
`content/parameters/data.ts` (and its `facts/*.json` generators),
`content/parameters/panels.ts`, `content/pregnancy/data.ts`,
`app/parameters/[slug]/page.tsx`, `scripts/verify-content.ts`,
`scripts/verify-seo.ts`, `app/sitemap.ts`, `app/robots.ts`,
`public/llms.txt`.

**Commit after every numbered milestone.**

**Test-fix-retest.** Run tests after every phase. Diagnose from the real
error, fix, rerun until green. After 5 genuine attempts, log in
PROJECT_CONTEXT.md Open items and continue. Never delete a failing test,
never weaken an assertion, never skip to force green.

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts`, `supabase/migrations/`, `app/legal/*`, `app/layout.tsx`,
`app/(marketing)/pricing/page.tsx`, `app/(marketing)/security/page.tsx`.
**UNFROZEN for this session only:** `app/(marketing)/page.tsx` — Phase 6
may make surgical additions (report-analyzer copy + a `/privacy-first`
link). Read it fully first; change only what Phase 6 specifies.

**Workers filesystem rule:** never `readFileSync` in a page/route/
component. Content stays bundled as TypeScript modules.

**Tailwind v4:** tokens are CSS variables in `app/globals.css` under
`@theme`. Never create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, Inter banned, status = colour +
icon + label, **red ONLY for critical medical values**, mobile-first.

**i18n:** all user-facing copy in `locales/en.json`. Add keys, never remove.

---

## ⛔ TRUTH RULES (carried forward from Day 5 — still absolute)

**T1.** NEVER claim data does not go to the internet. It does — Google
Document AI and Gemini. Banned: "never leaves your device", "never goes
online", "fully offline", "we never see your data", "zero-knowledge",
"end-to-end encrypted".

**T2.** The IMA does NOT publish reference ranges. Banned: "IMA range",
"Indian Medical Association range".

**T3. EVERY NUMBER MUST BE CITED.** Every threshold, band boundary,
conversion factor and reference range must name its actual source
inline (e.g. `[ADA, 2024]`) and appear in the page's Sources section.
**If you cannot name a real source for a number, do not publish the
number.** Write instead: "No widely-accepted published threshold exists
for this parameter; the range printed on your own report is the
reliable comparison."

**T4. Approved citation bodies** (use the correct one per domain; never
attribute to a body that doesn't cover that parameter):
- **WHO** — anaemia/haemoglobin, vitamin D public-health thresholds
- **ADA** — glucose, HbA1c, prediabetes/diabetes bands
- **RSSDI** (Research Society for the Study of Diabetes in India) —
  India-specific diabetes guidance
- **ATA** — thyroid, incl. pregnancy trimester guidance
- **NCEP/ATP III, AHA/ACC** — lipids
- **KDIGO** — kidney/eGFR
- **CLSI** — laboratory methodology and reference-interval practice
- **ICMR** — Indian public-health nutrition and disease guidance
- **NIN** (National Institute of Nutrition, India) — Indian dietary context
- **FOGSI** — Indian obstetric guidance
- **ACOG** — global obstetric guidance
- **Named peer-reviewed studies** — cite author/journal/year explicitly
NEW BODIES THIS SESSION: RSSDI, NIN, FOGSI, ACOG. Add them to the
citation type/allowlist so `verify-content` recognises them.

**T5. Marketing language boundary:** say "understand / track / prepare /
explain / check / learn / analyse". NEVER "diagnose / detect disease /
screen for / know what's wrong / medically reviewed / AI doctor / cure /
treat".

**T6. No medical reviewer exists.** Never imply one.

**T7. No medication names, no dosages, no treatment protocols.**
A competitor's page naming metformin and SGLT2 inhibitors was written by
a credentialed pathologist. We do not have one. Our content stops at
"discuss with your doctor." Add drug-name + dosage patterns to the
content verifier's banned list.

**T8. Symptoms framing (new nuance).** Symptom *content* is permitted
ONLY when framed as preparation for a medical conversation — e.g.
"Symptoms people often discuss with their doctor when this value is
raised". NEVER "Symptoms of [disease]" or any phrasing that invites
self-diagnosis. The verifier must flag `symptoms of` followed by a
disease noun; the doctor-discussion framing must pass.

**T9.** Every page keeps a visible `Last reviewed:` date and
`reviewed: false` until founder approval (amber draft banner).

---

## 📖 PLAIN-LANGUAGE STANDARD — INHERITED FROM DAY 7 (MANDATORY)

Day 7 established S1–S8 as a **permanent standing rule** recorded in
`PROJECT_CONTEXT.md` and enforced by `verify-content` and
`lib/content/plain-language.ts`. **Every word written in this session
must meet it.** Read the standard in PROJECT_CONTEXT before writing any
content. Restated for enforcement:

- **S1.** One idea per sentence. Maximum 25 words. Average ≤18 per page.
  No paragraph over 4 sentences.
- **S2.** Every new parameter-level or test-level entity gets an
  `inPlainWords` line — one sentence, no digits, no parentheses,
  ≤20 words.
- **S3.** Ground abstractions in lived experience where clinically
  honest ("that's often why people feel tired climbing stairs").
- **S4.** Everyday word over clinical term; introduce the clinical term
  once in brackets where it appears on the report.
- **S5.** No unexplained abbreviations — spell out on first use.
- **S6.** Active voice, second person.
- **S7.** Numbers always contextualised, never bare.
- **S8.** Calm register. "Worth discussing with your doctor" is the
  standard escalation phrase. Never "dangerous"/"alarming"/"severe" for
  a user's likely result (critical values use the existing §7a wording).

This applies to: all value-band prose, all report-mechanics content, all
format guides, the analyzer landing page, and every FAQ answer written
today. `verify-content` already enforces it and will fail the build on
violation — run it after each phase, not only at the end.

**Also inherited from Day 7 and mandatory for any new content type:**
- `direction` + `directionExplanation` (default `balance`; a non-balance
  direction REQUIRES a citation; the direction never overrides the flag)
- `questionGroups` with NO cap — as many genuinely useful questions as
  the topic warrants, grouped and ordered by importance, specific rather
  than generic, never containing a drug name or self-diagnosis phrasing
- Mobile density conventions: `margin-bottom` only, responsive spacing
  tokens, Disclosure accordions for secondary sections with content
  present in the HTML (never lazy-loaded)
- The mobile page-height budgets in `e2e/mobile-density.spec.ts` must
  still pass after this session's additions — new content must not blow
  the budget. If a page exceeds it, collapse secondary sections rather
  than trimming substance.

---

## 🔍 SEO / AEO / GEO — EXPLICIT PER-PAGE REQUIREMENTS

Every page created or modified today must satisfy ALL of the following.
`scripts/verify-seo.ts` must be EXTENDED this session to assert each one
programmatically on the new page types — a rule that isn't machine-checked
will rot.

**Head / metadata**
1. `<title>` unique sitewide, ≤60 chars, contains the page's primary
   keyword phrase in natural language.
2. `meta description` unique sitewide, 120–155 chars, answer-first
   (states the answer, not a teaser).
3. Canonical URL, absolute, built from `lib/brand.ts`.
4. OpenGraph title/description/image present.
5. `robots` meta: indexable for content pages; `noindex` for `/search`,
   auth pages, and app pages.

**Headings**
6. Exactly ONE `<h1>` per page, containing the primary keyword in
   layman's phrasing (not clinical jargon).
7. At least three `<h2>` headings, of which **at least two are
   question-form** matching real search phrasing ("What does a high
   HbA1c mean?" not "HbA1c Elevation").
8. Heading hierarchy is not skipped (no h4 without a preceding h3).

**Keyword targeting (from the Day-5/6 keyword analysis)**
9. Each page declares its `primaryKeyword` and `secondaryKeywords[]` in
   its content object. `verify-seo` asserts: the primary keyword appears
   in the title, in the h1, in the meta description, and in the first
   150 words of body copy — naturally, never stuffed (assert the primary
   keyword density is under 2.5% of body words; fail if above).
10. **Exact-value long-tail:** for parameters with value bands, the band
    prose must literally contain the `commonValues` strings, because
    those ARE the search queries.

**Structured data (JSON-LD)**
11. `MedicalWebPage` on parameter, panel and pregnancy pages;
    `Article` on learn/report-mechanics pages.
12. `FAQPage` on every page carrying a FAQ block (minimum 4 Q&As).
13. `BreadcrumbList` on every content page, matching the visible
    breadcrumb trail.
14. All JSON-LD must parse as valid JSON and contain required fields
    (`@context`, `@type`, `name`/`headline`, `description`).

**Content structure (AEO/GEO — being quotable by AI engines)**
15. Answer-first opening: the direct answer in the first 2–3 sentences,
    before any preamble.
16. A FAQ block with ≥4 question/answer pairs.
17. Inline citations `[Body, Year]` for every number, plus a Sources
    section listing full body names.
18. Server-rendered content — the page's opening sentence must appear in
    the initial HTML (no client-only body rendering). AI crawlers do not
    execute JavaScript.
19. Tables use real `<table>` markup with `<th>` headers (AI engines
    extract tables; CSS-grid fake tables are invisible to them).

**Internal linking / discoverability**
20. **Every page must be reachable from the site navigation within two
    clicks.** `verify-seo` must build a link graph from the nav + footer
    + index pages and assert ZERO orphan pages. (This is the Day-5 bug:
    30 pages existed that no user could reach.)
21. ≥3 contextual internal links in body copy to related pages.
22. Every page present in `sitemap.ts` (unless `publishEnv: 'staging'`)
    and in `public/llms.txt`.

**Accessibility (also an SEO signal)**
23. Every image/SVG has meaningful `alt` text or `aria-label`; decorative
    graphics are `aria-hidden`.
24. Status indicators are colour + icon + text label (never colour alone).
25. Touch targets ≥44px; no horizontal scroll at 390px width.

**Freshness (YMYL)**
26. Visible `Last reviewed: <date>` on every content page.

---

## 🧪 TESTING STANDARD (applies to EVERY phase — no exceptions)

Each phase ends with a gate that has THREE parts. A phase is not done
until all three are green.

**Part 1 — Unit tests (vitest): positive, negative, edge.**
Every phase must have all three categories explicitly. Not prose
descriptions — named test cases. If a phase's test list below does not
already have all three, write them.

**Part 2 — Playwright browser tests (this is mandatory and was
under-specified previously).** Vitest cannot prove a page renders.
Playwright can. For every phase that creates or modifies pages, add
browser tests at BOTH viewports (mobile 390×844 and desktop 1280×800):
- The page returns HTTP 200 and renders its `<h1>`
- The page's key new content is visible (not just present in the DOM —
  use visibility assertions)
- No console errors on load (fail the test on any `pageerror` or
  console `error`)
- No horizontal scroll at 390px
- Interactive elements actually work when clicked (unit toggle switches
  values, band accordion opens, nav dropdown opens, search returns results)
- The page is reachable by CLICKING from the homepage nav within two
  clicks — navigate by clicking, never by direct URL, for at least one
  representative page per new page type

**Part 3 — Verifier scripts.** `verify:content`, `verify:seo`,
`verify:pii` must all be green. `verify:seo` must be extended in the
same phase that introduces a new page type, so the new type is covered.

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real cause, fix, rerun that gate. Repeat until
green. After 5 genuine attempts on one failure, log it precisely in
`PROJECT_CONTEXT.md` Open items (file, test name, error, attempts made)
and continue to the next phase. **Never delete a failing test. Never
weaken an assertion. Never mark a test skipped to force green. Never
change an expected value to match wrong output.**

**Regression protection.** Every phase gate also re-runs the full vitest
suite, not just the new tests — a phase that breaks an earlier phase is
not done.

**A NEW SITEWIDE PLAYWRIGHT SUITE IS REQUIRED THIS SESSION**
(`e2e/site-coverage.spec.ts`), built in Phase 0 and re-run in every
phase gate:
- Enumerate EVERY public route from the sitemap
- Assert each returns 200, renders exactly one `<h1>`, has a non-empty
  meta description, and produces no console errors
- Assert every route is reachable from the nav/footer/index link graph
  (zero orphans)
- Assert every route's JSON-LD parses
- Run at mobile and desktop viewports
This suite is the safety net that catches the class of bug we shipped on
Day 5 (pages that existed but nobody could reach).

---

## PHASE 0 — PRE-SETUP + PUBLISH GATING

**0.1** Perform all reads listed above. Record current counts:
```bash
grep -c "canonical:" content/parameters/data.ts
grep -c "slug:" content/learn/articles.ts
```

**0.2 Publish gating infrastructure** (new — needed by Phase 7).

Add to the parameter/article/page content types:
```ts
publishEnv?: 'staging' | 'production';   // default 'production'
```
Create `lib/publish.ts`:
```ts
// Content marked publishEnv:'staging' renders in dev and on staging,
// but is excluded from production: no route generated, not in sitemap,
// disallowed in robots, absent from llms.txt and search index.
export const IS_PRODUCTION_BUILD =
  process.env.NEXT_PUBLIC_PUBLISH_ENV === 'production';
export function isPublished(item: { publishEnv?: string }): boolean
export function filterPublished<T extends { publishEnv?: string }>(items: T[]): T[]
```
Wire `NEXT_PUBLIC_PUBLISH_ENV` into `.dev.vars` (`staging` locally) and
`wrangler.toml` `[vars]` (`production`). Add to `.dev.vars.example`.

Every `generateStaticParams`, the sitemap, `llms.txt`, the search index
and every index/listing page must use `filterPublished`. A staging-only
page requested in production returns 404 via `notFound()`.

**0.3 Extend `scripts/verify-content.ts` BEFORE writing content:**
- Add the new banned patterns: drug names + dosage forms (regex for a
  capitalised drug-like token adjacent to `mg`/`mcg`/`IU`/`units`), plus
  an explicit list of common diabetes/lipid/thyroid drug names.
- Add `symptoms of <disease>` detection (allow the doctor-discussion
  framing, flag the diagnostic framing).
- Add: **every numeric threshold in content must have a citation marker
  within the same paragraph.** Implement as: for each content string
  containing a number followed by a unit or `%`, assert a `[Source]`
  marker exists in that paragraph. This is the anti-hallucination gate.
- Add the four new citation bodies to the recognised set.
Run it — must be 0/0 before Phase 1.

**0.4 Extend `scripts/verify-seo.ts`** with the 26 explicit rules above.
It currently checks a subset; it must now assert every one of them,
including: single-h1, ≥2 question-form h2s, meta description length,
primary-keyword presence in title/h1/meta/first-150-words, keyword
density under 2.5%, JSON-LD parseability and required fields, real
`<table>` markup where tables are rendered, alt/aria on every image,
`Last reviewed` presence, and **the orphan-page link-graph check**.

**0.5 Build `e2e/site-coverage.spec.ts`** — the sitewide Playwright
suite described in the Testing Standard. This runs in every subsequent
phase gate. Confirm it passes against the current site BEFORE adding new
content, so any later failure is attributable to today's work.

**0.6 Add keyword fields to every content type:**
```ts
primaryKeyword: string;        // the single phrase this page targets
secondaryKeywords: string[];   // 3–8 related long-tail phrases
```
Populate them for every existing parameter, panel, pregnancy and article
page as part of this phase, using layman's phrasing (what a patient
would actually type), not clinical terminology. These drive both the
`verify-seo` assertions and the search index weighting.

Commit setup.

---

## PHASE 1 — EXACT-VALUE BAND SECTIONS (the highest-ROI work today)

**Rationale (do not deviate):** users search their exact number
("hba1c 6.9 means", "hemoglobin 10.8 female", "tsh 5.5"). Capturing this
requires naming individual values *in prose* on the parent parameter
page. **Do NOT create a page per value** — that is a doorway-page
pattern and will be penalised. One rich page captures hundreds of
long-tail queries.

**1.1** Extend the parameter content type:
```ts
interface ValueBand {
  label: string;          // "Prediabetes range", "Mild low", "At target"
  low: number | null;     // null = open-ended
  high: number | null;
  unit: string;
  commonValues: string[]; // the exact numbers users search, e.g.
                          // ["5.7","5.8","5.9","6.0","6.1","6.2","6.3","6.4"]
  whatItMeans: string;    // informational only — no diagnosis, no drugs
  discussWithDoctor: string[]; // NO CAP — as many as genuinely useful,
                               // ordered by importance (Day-7 rule)
  source: CitationRef;    // REQUIRED — the body defining this band
  sex?: 'male' | 'female' | 'any';
  ageBand?: string;
}
valueBands?: ValueBand[];
```

**1.2** Author `valueBands` for parameters where **a real, citable
banding exists**. Priority order (review-and-deepen sequence from the
keyword analysis): CBC → Lipid + Diabetes → Liver + Kidney → Vitamins +
Iron → Thyroid → Pregnancy.

Bands MUST come from a named body. Examples of legitimate banding:
HbA1c (ADA thresholds, with RSSDI for Indian context), fasting glucose
(ADA), LDL/HDL/triglycerides (NCEP ATP III / AHA-ACC), haemoglobin
anaemia severity (WHO, sex-specific), eGFR CKD stages (KDIGO), vitamin D
sufficiency thresholds (cite the specific body and note that thresholds
are contested between bodies — say so plainly).

**Where no authoritative banding exists** (which will be true for many
of the 151), set `valueBands: undefined` and render instead: "There is
no widely-accepted set of value bands for this parameter. Compare your
result with the reference range printed on your own report, and discuss
it with your doctor." **Do not invent bands to fill the template.**
Record in the final report exactly which parameters got real bands and
which did not — that list is the honest coverage map.

**1.2b Band prose must meet the Day-7 plain-language standard.** Each
band's `whatItMeans` follows S1–S8: short sentences, everyday words,
lived-experience grounding where honest, calm register. Run
`verify-content` after each panel group, not only at the end.

**1.3** Render on `app/parameters/[slug]/page.tsx`:
- H2: "What does a [parameter] of [X] mean?" — question-form, answer-first
- A bands table (colour + icon + label; **no red unless the band is
  genuinely a critical/panic level**)
- Per band, a subsection with an H3 naming the range, prose that
  **explicitly names the common values** ("If your result is 5.8, 5.9,
  6.1 or anywhere in this band…"), what it means informationally, the
  citation, and the doctor-discussion questions
- Sex/age-specific band tables where the source defines them separately
  (e.g. WHO haemoglobin thresholds differ by sex)
- An anchor-linked in-page table of contents for the bands

**1.4** Add band content to the search index (Phase 1 of Day 5's
`build-search-index.ts`) so searching "6.9" surfaces HbA1c.

**PHASE 1 TESTS** (`tests/day6-value-bands.test.ts`):

Positive: every `ValueBand` has a non-empty `source`; bands within a
parameter do not overlap and are ordered ascending; `commonValues` all
fall inside their band's numeric range; HbA1c, fasting glucose, LDL,
haemoglobin, eGFR all have bands; band prose renders the common values
verbatim in the HTML; parameters without bands render the honest
fallback statement.

Negative: no band exists without a citation (assert across ALL
parameters); no band prose contains a drug name or dosage; no band
labelled with a diagnosis phrase ("you have diabetes"); no red styling
on non-critical bands (assert the critical token appears only where
`label` denotes a critical/panic level).

Edge: open-ended bands (`low: null` or `high: null`) render correctly
("below 5.7", "12.0 and above"); a parameter with sex-specific bands
renders both tables; a `commonValues` entry that is a decimal boundary
(5.7 exactly) is assigned to exactly one band, not two; a parameter with
exactly one band renders without a broken table.

**PHASE 1 PLAYWRIGHT** (`e2e/day6-bands.spec.ts`): a parameter page with
bands renders the band table visibly at both viewports; the band
accordion/anchor links work when clicked; the common values are visible
in rendered text (search the page body for "5.8", "6.1" etc.); a
parameter WITHOUT bands shows the honest fallback sentence visibly; no
console errors; no horizontal scroll at 390px; the page is reachable by
clicking Parameters in the nav then selecting the parameter.

Gate: vitest (pos/neg/edge) green + Playwright green + full suite
re-run green + `verify:content` 0/0 (incl. citation-adjacency) +
`verify:seo` 100% + `e2e/site-coverage.spec.ts` green. Commit.

---

## PHASE 2 — UNIT CONVERSION DISPLAY

Indian reports mix conventions; global users need the other unit.

**2.1** `lib/units.ts`: conversion factors between conventional and SI
units for every parameter where a conversion exists (glucose mg/dL↔mmol/L
÷18.0182, cholesterol mg/dL↔mmol/L ÷38.67, triglycerides ÷88.57,
creatinine mg/dL↔µmol/L ×88.4, bilirubin, calcium, urea/BUN, vitamin D
ng/mL↔nmol/L ×2.496, B12 pg/mL↔pmol/L ×0.738, ferritin, etc.).
**Every conversion factor must carry a citation** (CLSI or the relevant
body). Pure functions, exhaustively tested.

**2.2** `components/UnitToggle.tsx`: client component, remembers choice
in React state (NOT localStorage — banned in this codebase per artifact
rules; use a URL query param or context so it survives navigation).
Renders both units inline where space allows ("100 mg/dL (5.6 mmol/L)")
and toggles the primary unit for tables.

**2.3** Apply to parameter pages, band tables, and panel pages. The
canonical stored value never changes — this is display only.

**PHASE 2 TESTS**: round-trip conversion accuracy to 3 decimal places
for every mapped parameter; conversion factors match their cited source;
toggle switches all values on the page; parameters with no SI equivalent
(e.g. ratios, percentages) render without a toggle and do not crash;
converting a null/absent value does not throw; the displayed conversion
in HTML matches the computed value.

**PHASE 2 PLAYWRIGHT** (`e2e/day6-units.spec.ts`): the unit toggle is
visible and clickable at both viewports; clicking it changes the
displayed values on the page (assert a specific value before and after);
the toggle state persists across a client-side navigation to another
parameter page; a parameter with no SI conversion shows no toggle and
does not error; no console errors.

Gate: vitest (pos/neg/edge) + Playwright + full suite + verifiers.
Commit.

---

## PHASE 3 — SOURCE-IN-TITLE + CITATION EXPANSION

**3.1** Add RSSDI, NIN, FOGSI, ACOG to the citation types and to
`verify-content`'s recognised bodies. Update any existing pages where
these are the *correct* body (RSSDI for Indian diabetes context, FOGSI
for the pregnancy cluster alongside ACOG, NIN for Indian dietary
context). **Only where genuinely applicable — do not sprinkle.**

**3.2 Source-in-title pattern.** Where a named body genuinely governs a
parameter's thresholds, include it in the title, H1 and meta
description. Examples: "HbA1c Normal Range — ADA and RSSDI Thresholds
Explained", "Vitamin D Levels — WHO and ICMR Guidance Explained",
"eGFR and CKD Stages — KDIGO Classification Explained".
**Only where TRUE.** For the many parameters with no governing body,
keep the plain title and do not fabricate authority.

**3.3** Add a "Sources" section pattern sitewide: full body name, what
it governs, year where known, and a link where a stable public URL
exists. Render at the bottom of every content page.

**PHASE 3 TESTS**: every citation reference resolves to a known body in
the allowlist; no page attributes a range to a body that doesn't cover
that domain (assert a body↔domain mapping, e.g. ATA never cited for
lipids); source-in-title only appears on parameters that actually have
that body in their sources; Sources section present on 100% of content
pages; no page cites the IMA.

**PHASE 3 PLAYWRIGHT**: pages with source-in-title render that title in
the browser tab and h1; the Sources section is visible at the page
bottom on both viewports; citation links (where present) have valid
hrefs and open correctly.

Gate: vitest (pos/neg/edge) + Playwright + full suite + verifiers.
Commit.

---

## PHASE 4 — REPORT MECHANICS CLUSTER (unclaimed gap)

Nobody explains how to physically read an Indian lab report. This is the
most on-mission content available and it has no serious competition.

**4.1** `content/learn/report-mechanics.ts` + routes under
`/learn/reading-your-report/`:
- **Pillar: "How to read a blood test report"** — the anatomy of a
  report: header block, test name, result column, unit column,
  biological reference interval, method column, flags.
- "What does the 'Biological Reference Interval' column mean?"
- "What does an H or L flag mean on a lab report?"
- "Why are some values printed in red on my report?"
- "What does the 'Method' column mean (HPLC, ELISA, Enzymatic)?"
- "Why do reference ranges differ between labs?" — the single most
  important explainer on the site; cite CLSI on method- and
  population-dependent reference intervals.
- "What does 'sample type' mean (EDTA whole blood, serum, plasma)?"
- "Why did my lab print two columns of previous results?"

**4.2 Annotated dummy report visual.** Build a **synthetic** example
report as an inline SVG or styled HTML component — **never a real
patient report, never a real lab's branding**. Label the zones with
callouts (result, unit, reference interval, method, flag). Must be
accessible: every callout has text, not image-only. Responsive on mobile.

**4.3** Link this cluster from: the nav Learn dropdown, every parameter
page ("New to reading lab reports? Start here"), the upload page, and
`llms.txt`.

**PHASE 4 TESTS**: pillar + 7 sub-pages render; the dummy report
component contains no real lab name and no real patient data (assert
against a banned-brand list); every callout has an accessible text
label; cluster linked from parameter pages; full SEO checklist passes;
`verify-content` 0/0.

**PHASE 4 PLAYWRIGHT** (`e2e/day6-mechanics.spec.ts`): pillar and all
sub-pages render at both viewports; the annotated dummy-report component
is visible and its callout labels are readable at 390px (assert no
overflow); every callout has an accessible name (query by role/label);
the cluster is reachable by clicking Learn in the nav; links from a
parameter page to the mechanics pillar work when clicked; no console
errors.

Gate: vitest (pos/neg/edge) + Playwright + full suite + verifiers.
Commit.

---

## PHASE 5 — LAB FORMAT GUIDES

**Important distinction:** these are *format* guides ("how a report in
this layout is structured"), NOT brand pages and NOT booking pages. Do
not use lab logos, do not reproduce their branding, do not imply
affiliation. Describe layout conventions only.

**5.1** `/learn/reading-your-report/formats/[slug]` covering the common
Indian report layouts you actually process — describe each layout
generically and helpfully: where the reference interval sits, whether
previous visits are shown, how flags are rendered, whether method is
printed, how multi-page panels are split.

**5.2** Each format page: a disclaimer that the guide is independent and
not affiliated with or endorsed by any laboratory; a link to the
mechanics pillar; a CTA to upload.

**PHASE 5 TESTS**: format pages render; each contains the
non-affiliation disclaimer; no page contains a lab's trademark styling
or claims partnership; no page links to a lab's booking flow; SEO
checklist passes.

**PHASE 5 PLAYWRIGHT**: each format page renders at both viewports; the
non-affiliation disclaimer is visible (not hidden behind an accordion);
reachable from the mechanics pillar by clicking; no console errors.

Gate: vitest (pos/neg/edge) + Playwright + full suite + verifiers.
Commit.

---

## PHASE 6 — "REPORT ANALYZER" INTENT

High-commercial-intent queries in India ("blood test report analyzer",
"check lab report online", "thyroid report check online") want the
*product*, not an article. Target them on the pages that convert.

**6.1** `app/(marketing)/page.tsx` — **surgical additions only**
(unfrozen for this purpose). Read fully first. Add:
- A secondary H2 section using report-analyzer phrasing naturally
  ("Analyse your lab report online, free") with the existing CTA
- A link to `/privacy-first` in the trust strip (the Day-5 gap)
Do not restructure the hero, do not alter existing copy, do not add
colours outside the token set.

**6.2** Panel pillar pages: add a natural "analyse your [panel] report"
section with the upload CTA.

**6.3** `app/analyze/page.tsx` — a dedicated landing page for this
intent: what the analyser does, the 3-step flow, the privacy summary
with a link to `/privacy-first`, FAQ, upload CTA. Full SEO structure.

**PHASE 6 TESTS**: landing page renders and is indexable; homepage
contains the `/privacy-first` link (assert); homepage hero copy
unchanged (assert the original H1 string still present); panel pages
contain the analyse CTA; no banned marketing terms introduced.

**PHASE 6 PLAYWRIGHT**: `/analyze` renders and its CTA navigates to
`/upload` when clicked; the homepage still renders its original h1
(assert exact string, proving no regression); the `/privacy-first` link
in the trust strip is visible and navigates correctly when clicked;
panel pages show the analyse CTA; all at both viewports; no console
errors on the homepage.

Gate: vitest (pos/neg/edge) + Playwright + full suite + verifiers.
Commit.

---

## PHASE 7 — CANCER MARKERS: STAGING-ONLY GATE

Cancer-marker pages (PSA, CA-125, CEA, CA 19-9, CA 15-3, AFP, beta-hCG
as a tumour marker, and any others in the dataset) carry the highest
anxiety and YMYL scrutiny on the site, and we have no medical reviewer.

**7.1** Mark every cancer-marker parameter `publishEnv: 'staging'`.
**Do not delete them.** They remain in the codebase and render in dev
and staging for future review.

**7.2** Verify the gate works end to end: with
`NEXT_PUBLIC_PUBLISH_ENV=production`, these pages must be absent from
`generateStaticParams` (no route built), absent from the sitemap,
disallowed in `robots.txt`, absent from `llms.txt`, absent from the
search index, absent from the `/parameters` index listing, and return
404 when requested directly. With `staging`, all of the above render
normally.

**7.3** Add a note in `PROJECT_CONTEXT.md` Open items: these pages are
built and awaiting a qualified reviewer before production publication.

**PHASE 7 TESTS**: with production env — cancer-marker route returns
404, sitemap excludes them, search index excludes them, index page
excludes them, llms.txt excludes them; with staging env — all render;
a non-gated parameter is unaffected in both environments; the count of
production pages equals total minus gated.

**PHASE 7 PLAYWRIGHT**: build with `NEXT_PUBLIC_PUBLISH_ENV=production`
and assert in a real browser that a cancer-marker URL returns the 404
page; the `/parameters` index does not list them (assert absence by
text); `/sitemap.xml` fetched in-browser does not contain them. Then
build with `staging` and assert the same pages render normally.

Gate: vitest (pos/neg/edge) + Playwright + full suite + verifiers.
Commit.

---

## PHASE 8 — FULL SWEEP, DOCS, DEPLOY

**8.1** Run in sequence until all pass simultaneously:
```bash
npm run lint
npm run typecheck
npm test                      # full vitest suite, all phases
npm run verify:pii            # must remain 22/22 + canary
npm run verify:content        # 0/0 banned phrases + citation adjacency
npm run verify:seo            # all 26 rules, 100% of content pages
npm run verify:rls            # unchanged from Day 1
npm run test:e2e              # ALL Playwright specs incl. site-coverage
npm run build
```

**8.1b Explicit navigation-coverage proof.** Run the site-coverage suite
and paste its output showing: total public routes, routes reachable from
nav/footer/index within two clicks, and **orphan count — which must be
zero**. If any page is unreachable, add it to the nav, footer, or a
relevant index page and rerun. This is the single most important check
of the session: on Day 5 we shipped ~30 pages no user could find.

**8.2** Build and deploy with the production publish env:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```
Verify on the deployed site: `/parameters/hba1c` shows value bands with
citations; a cancer-marker slug returns 404; `/learn/reading-your-report`
renders; `/analyze` renders; homepage links to `/privacy-first`;
`/sitemap.xml` excludes gated pages; unit toggle works on a parameter page.

**8.3** Update `PROJECT_CONTEXT.md`: Day 6 decisions (exact-value band
architecture and why one-page-per-value was rejected; unit conversion
display layer; source-in-title rule; the four new citation bodies; the
report-mechanics cluster; format-guide non-affiliation rule; publish
gating via `NEXT_PUBLIC_PUBLISH_ENV`; cancer markers staged pending
reviewer). New numbered lessons. Updated runbook (new env var, new
build command). Updated open items.

**8.4** Write `DAY6_REPORT.md` including:
- Phase table with test counts
- **Coverage map: the exact list of parameters that received real,
  cited value bands, and the exact list that did not because no
  authoritative banding exists** — this is the honest record
- The list of parameters gated to staging
- Founder review queue (everything still `reviewed: false`)
- Open items

**8.5** Final commit and push. Print the report.

---

## LAUNCH

```bash
cd ~/Development/ai-healthlens
caffeinate -is claude --dangerously-skip-permissions
```
Paste:
```
Read prompts/DAY8.md carefully and execute it completely, PHASE 0
through PHASE 8. Do not ask for approval.
```
