# ReadMyReport — 8-Hour Growth Sprint: Backlog, Hindi, Landing Pages, Automation

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any single failure, log it in PROJECT_CONTEXT.md as an
Open Item and move immediately to the next task. Do not ask for
approval at any point.

---

## OPERATING PRINCIPLES

**Speed without sloppiness.** 27 tasks ran in the last session.
This session targets a similar pace. Five attempts then move on —
nothing blocks indefinitely.

**Gemini for all content generation.** Use `gemini-flash-latest`
via `GEMINI_API_KEY` already in `.dev.vars`. Try `VITE_GEMINI_API_KEY`
as fallback. Add a 2-second delay between API calls to avoid
rate limiting.

**Separate commit per task.** Format: `"task-N: description"`

**Pageerror and console-error listeners bound from step 1 on
every Playwright journey spec.**

**Visibility-not-presence on every assertion.** `toBeVisible()`,
`toHaveCount()`, `.all()` for all collections.

**`verify:content` 0/0, `verify:seo` 100%, `verify:pii` 22/22 +
canary after every content task.**

**FROZEN:** `lib/pipeline/pii-strip.ts`, `scrub.ts`, `flagging.ts`.

**Content rules (apply to every generated page):**
- Every nutritional or medical figure cited to ICMR-NIN, USDA,
  WHO, ADA, RSSDI, or a named peer-reviewed study
- No health claims — composition and function only
- No "widely considered" — cite or omit
- No diagnosis language
- No medication names or doses
- If Gemini cannot provide a citation, the claim is omitted

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every
truth rule, frozen-file rules, S1–S8, Content V2 citation standard,
design system, and decisions 187-190. Then read `OVERNIGHT2_REPORT.md`,
`BIGBATCH_REPORT.md`, `FOODS_REPORT.md`. Then read:
`content/foods/`, `content/learn/`, `content/parameters/`,
`scripts/generate-food-pages.ts` — the proven generation script,
`scripts/verify-content.ts`, `app/sitemap.ts`,
`components/SiteHeader.tsx`, `locales/en.json`,
`app/globals.css`.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, OVERNIGHT2 commits present. If a session is running,
STOP.

```bash
git tag pre-growth && git push origin pre-growth
```

Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

---

## 🔄 ROLLBACK

```bash
git reset --hard pre-growth
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

---

# PART A — BACKLOG COMPLETION (Tasks 1-5)

## TASK 1 — 10 Remaining Wikimedia Food Images

OVERNIGHT2 sourced images for 20 of 50 food pages. The remaining
30 food pages have `images: []`. Source CC-licensed images from
Wikimedia Commons for the top 10 by tier priority (Tier 1 and 2
foods first).

For each image:
- Verify the licence is CC BY, CC BY-SA, CC0 or Public Domain
- Add to the food page content file with attribution
- Use `loading="lazy"` below the fold
- Meaningful `alt` text — not "image of spinach"

**Tests (positive):** iterate all food pages with images using
`.all()` — assert each image has non-empty `alt` text and visible
attribution `toBeVisible()`; assert no `src` is empty.

**Tests (negative):** no image without a verified licence string
in the content file; no image with `alt=""`.

**Tests (edge):** a food page with no available image renders
cleanly without a broken img tag; attribution wraps at 390px.

**Journey** (pageerror listener from step 1): navigate to
`/foods/pomegranate` by clicking → assert image `toBeVisible()`
→ assert attribution `toBeVisible()` → `page.reload()` → assert
image still loads → zero pageerrors.

Commit: `"task-1: Wikimedia images on 10 more food pages"`

---

## TASK 2 — Ferritin, Transferrin, Serum Iron Food Sections

These iron-study parameters have no food sections yet because the
iron hub existed but the parameter↔hub link wasn't made.

Add food sections to:
- `/parameters/ferritin` — storage iron, link to iron hub
- `/parameters/transferrin` — iron transport protein
- `/parameters/serum-iron` — circulating iron
- `/parameters/tibc` — total iron binding capacity

Each section: 3-5 foods with ICMR-NIN values, a link to
`/foods/iron-rich-foods`, and a note about absorption factors.

**Tests (positive):** all four parameter pages have a food section
`toBeVisible()`; each links to the iron hub; each figure is cited.

**Tests (negative):** no health claim (assert banned phrase list);
the section does not appear on parameters with no hub match;
`verify:content` 0/0.

**Tests (edge):** section renders at 390px within density budget;
a parameter page with an existing long body still renders cleanly.

**Journey:** navigate to `/parameters/ferritin` → assert food
section `toBeVisible()` → click hub link → assert
`/foods/iron-rich-foods` loads → navigate back → `page.reload()`
→ zero pageerrors.

Commit: `"task-2: food sections on ferritin, transferrin, serum
iron and TIBC"`

---

## TASK 3 — Doctor PDF Verification After All Changes

The doctor PDF has been modified by multiple sessions. Verify it
still works correctly end-to-end with a real fixture.

Run the existing doctor PDF test:
```bash
npx playwright test e2e/ --grep "doctor.*pdf\|pdf.*download" \
  --headed 2>&1 | tail -10
```

If no spec covers the PDF download, write one:
- Sign in as a Pro fixture with a completed report
- Navigate to "For your doctor" tab
- Click the PDF download button
- Assert `page.waitForEvent('download')` fires
- Assert the downloaded file is non-empty (size > 0)
- Assert the file is a valid PDF (starts with `%PDF`)
- `page.reload()` — assert the download button is still `toBeVisible()`

**Tests (positive):** PDF downloads, is non-empty, is a valid PDF.
**Tests (negative):** a free user does not see a broken state on
the doctor tab; an in-progress report does not offer a PDF.
**Tests (edge):** a report with no flagged parameters still
generates a PDF; a report with all parameters flagged generates
a PDF under 5MB.

Commit: `"task-3: doctor PDF verified end-to-end after all changes"`

---

## TASK 4 — 34 E2E Residual Failures

OVERNIGHT2 categorised these as local-env failures. Confirm the
categorisation is still correct and reduce the count where possible.

```bash
npm run test:e2e 2>&1 | grep "●\|FAIL" | grep -v "passing\|pending" \
  | head -40
```

For each failure:
1. **Upload pipeline** (needs live Edge Function): mark with
   `test.skip` and a comment explaining why — not a real failure
2. **Stale copy** (wrong expected text): update the assertion
3. **Real bug**: fix it

Do not weaken any assertion. Do not delete any test.

**Target:** reduce from 34 to the minimum unavoidable set. Paste
the final count.

Commit: `"task-4: e2e residuals — categorised and reduced"`

---

## TASK 5 — Cloudflare Auto-Deploy Setup

Currently every deploy requires `npm run cf:build && npm run
cf:deploy` manually. This adds friction to every session.

**Set up Cloudflare Pages to auto-deploy on push to `main`:**

1. Check if a GitHub Action already exists:
```bash
ls .github/workflows/ 2>/dev/null
```

2. If not, create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to Cloudflare
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build
      - run: npm run cf:deploy
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CF_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CF_ACCOUNT_ID }}
```

3. Document the required GitHub secrets in `PROJECT_CONTEXT.md`:
   - `CF_API_TOKEN` — Cloudflare API token with Workers deploy
     permissions
   - `CF_ACCOUNT_ID` — Cloudflare account ID

4. Add `git checkout public/llms.txt public/search-index.json`
   as a step before `cf:deploy` — these build artifacts must be
   restored.

**Note:** the secrets need to be added manually in GitHub by the
founder. Document this clearly — the workflow will fail until they
are set.

**Tests (positive):** the workflow file is valid YAML; it restores
the build artifacts before deploy; the trigger is `main` not
`develop`.

**Tests (negative):** the workflow does not deploy on push to
`develop` (we deploy develop manually, main automatically); the
workflow does not hardcode any credentials.

Commit: `"task-5: Cloudflare auto-deploy on push to main"`

---

# PART B — HINDI CONTENT (Tasks 6-10)

Hindi is India's most-searched language for health queries.
"Hemoglobin kya hota hai" — 50,000+ monthly searches. These pages
target Indian users in their primary language and are genuinely
uncontested by English health sites.

**Hindi content rules:**
- Write in simple, conversational Hindi — not clinical terminology
- Use Devanagari script throughout
- Keep English terms for test names (HbA1c, TSH) — users search
  these in English even in Hindi queries
- Every factual claim cited (same sources as English content)
- No health claims, no diagnosis language

## TASK 6 — Hindi: Haemoglobin Parameter Page

Create `/hi/parameters/hemoglobin` — a Hindi version of the
haemoglobin parameter page.

**Target queries:** "hemoglobin kya hota hai", "hemoglobin kam
hone ke karan", "hemoglobin badhane ke upay"

**Page structure:**
- H1: `हीमोग्लोबिन क्या होता है?`
- What it measures (in Hindi)
- Normal ranges (same cited values)
- What low/high means (no diagnosis — what the doctor will consider)
- Iron-rich foods section in Hindi linking to the English hub
- FAQ section in Hindi targeting the exact search queries
- Article JSON-LD with `inLanguage: "hi"`
- `hreflang` linking to the English version

Use Gemini for the Hindi content. System prompt addition:
```
Write in simple, conversational Hindi using Devanagari script.
Keep medical test names in English (HbA1c, Haemoglobin). Cite
the same sources as the English version.
```

**Tests (positive):** page returns 200; has `lang="hi"` or
`hreflang="hi"`; H1 is in Devanagari; JSON-LD has
`inLanguage: "hi"`; links to the English version.

**Tests (negative):** no health claim in Hindi either (assert
banned Hindi phrases: "ठीक करता है", "इलाज", "दवाई");
`verify:content` 0/0; the page does not duplicate the English URL.

**Tests (edge):** Devanagari text renders at 390px without
overflow; the page is accessible (ARIA lang attribute); a search
engine can distinguish it from the English version.

**Journey:** navigate to the Hindi page → assert H1 in Devanagari
`toBeVisible()` → assert English version link `toBeVisible()` →
`page.reload()` → zero pageerrors.

Commit: `"task-6: Hindi haemoglobin parameter page"`

---

## TASK 7 — Hindi: Vitamin D, HbA1c, TSH, Lipid Profile Pages

Same approach as Task 6 for four more high-volume Hindi queries:

- `/hi/parameters/vitamin-d` — "vitamin d ki kami ke lakshan"
- `/hi/parameters/hba1c` — "HbA1c kya hai, diabetes test"
- `/hi/parameters/tsh` — "thyroid test kya hota hai"
- `/hi/parameters/lipid-profile` — "cholesterol kya hai"

Generate all four with Gemini. Each follows the Task 6 structure.
Validate each with `verify:content` before publishing.

**Tests:** all four return 200; each has `inLanguage: "hi"`;
each links to the English version; no health claims in Hindi.

**Journey:** iterate all five Hindi pages with `.all()` — assert
each has a Devanagari H1 `toBeVisible()` and an English link
`toBeVisible()` → zero pageerrors.

Commit: `"task-7: Hindi vitamin D, HbA1c, TSH, lipid profile pages"`

---

# PART C — "WHAT DOES X MEAN" LANDING PAGES (Tasks 8-12)

These target the highest-volume Indian lab test queries at LOW
competition. Format: "what does [test] mean", "normal [test] range
India", "[test] test results explained".

Each landing page is distinct from the parameter page — it is
optimised for the "test result" query, not the "parameter reference"
query. It answers: I just got this test, what does the result mean?

**Template for every landing page:**

URL: `/results/[test-slug]` or `/understand/[test-slug]`
(decide the URL pattern first — state the reasoning)

- H1: `Understanding your [test name] results`
- What the test measures (2 sentences)
- The normal range — with the caveat that labs vary
- What a high result may mean (no diagnosis — "what your doctor
  will consider")
- What a low result may mean
- What affects the result (diet, time of day, medications —
  factual, not prescriptive)
- Link to the full parameter page for reference ranges
- Link to ReadMyReport upload CTA
- FAQPage JSON-LD targeting the exact search queries
- Article JSON-LD

## TASK 8 — Landing Pages: CBC Panel

Write landing pages for the 5 most-searched CBC tests:
- `/understand/hemoglobin` — "hemoglobin test results explained"
- `/understand/wbc` — "white blood cell count results"
- `/understand/platelets` — "platelet count results explained"
- `/understand/hematocrit` — "hematocrit test results"
- `/understand/rbc` — "RBC count normal range India"

Use Gemini. Validate each. Each page links to:
- The matching `/parameters/[slug]` page
- `/upload` CTA
- The relevant food hub where applicable

**Tests (positive):** all 5 return 200; each has unique title and
meta; FAQPage JSON-LD present and valid; each links to parameter
page and `/upload`.

**Tests (negative):** no diagnosis language; no "you have" framing;
`verify:content` 0/0; no duplicate content with the parameter page
(H1 must differ from the parameter page H1).

**Tests (edge):** pages render at 390px; CTA is `toBeVisible()`
without scrolling on mobile; pages appear in sitemap.

**Journey:** navigate to `/understand/hemoglobin` by clicking from
the parameter page → assert H1 `toBeVisible()` → assert CTA
`toBeVisible()` → assert FAQ section `toBeVisible()` → click
parameter page link → assert `/parameters/hemoglobin` loads →
navigate back → `page.reload()` → zero pageerrors.

Commit: `"task-8: CBC panel landing pages — understand/[slug]"`

---

## TASK 9 — Landing Pages: Diabetes and Blood Sugar

- `/understand/hba1c` — "HbA1c test results explained India"
- `/understand/fasting-glucose` — "fasting blood sugar results"
- `/understand/insulin` — "fasting insulin test results"
- `/understand/c-peptide` — "c-peptide test explained"

Each links to the relevant parameter page, the HbA1c dual
threshold display, and the fibre/low-GI food hub.

**Tests:** same pattern as Task 8. Assert the HbA1c page shows
both the ADA and RSSDI thresholds (upstream validation from
Task-11 of OVERNIGHT2).

Commit: `"task-9: diabetes and blood sugar landing pages"`

---

## TASK 10 — Landing Pages: Thyroid Panel

- `/understand/tsh` — "TSH test results explained"
- `/understand/t3` — "T3 test results normal range"
- `/understand/t4` — "T4 free T4 test results"
- `/understand/anti-tpo` — "thyroid antibody test results"

Each links to the selenium food hub (thyroid connection) and the
parameter page.

**Tests:** same pattern. Assert selenium hub link `toBeVisible()`.

Commit: `"task-10: thyroid panel landing pages"`

---

## TASK 11 — Landing Pages: Liver and Kidney Panels

**Liver:**
- `/understand/alt` — "ALT SGPT test results explained"
- `/understand/ast` — "AST SGOT test results"
- `/understand/bilirubin` — "bilirubin test results explained"
- `/understand/albumin` — "albumin test results"

**Kidney:**
- `/understand/creatinine` — "creatinine test results explained"
- `/understand/urea` — "blood urea normal range India"
- `/understand/uric-acid` — "uric acid test results explained"
- `/understand/egfr` — "eGFR test results explained"

**Tests:** same pattern for all 8 pages.

Commit: `"task-11: liver and kidney panel landing pages"`

---

## TASK 12 — Landing Pages: Lipid Panel and Vitamins

**Lipid:**
- `/understand/total-cholesterol` — "cholesterol test results India"
- `/understand/ldl` — "LDL cholesterol results explained"
- `/understand/hdl` — "HDL cholesterol results explained"
- `/understand/triglycerides` — "triglyceride test results"

**Vitamins:**
- `/understand/vitamin-d` — "vitamin D test results explained"
- `/understand/vitamin-b12` — "vitamin B12 test results India"
- `/understand/ferritin` — "ferritin test results explained"

**Tests:** same pattern for all 7 pages.

Commit: `"task-12: lipid and vitamin landing pages"`

---

# PART D — CONDITION-SPECIFIC PAGES (Tasks 13-16)

These target "understanding X tests" queries where X is a
condition, not a parameter. Higher intent, slightly more competitive
but still winnable at low competition in India.

**Template:** same as landing pages but the H1 is
`Understanding your [condition] blood tests` and the page groups
related parameters together.

## TASK 13 — Condition Pages: Diabetes and Thyroid

- `/understand/diabetes-tests` — "diabetes blood test results
  explained" (covers HbA1c, fasting glucose, insulin, C-peptide)
- `/understand/thyroid-tests` — "thyroid test results explained
  India" (covers TSH, T3, T4, Anti-TPO)

Each page:
- Groups the relevant parameters
- Explains what they measure together
- Links to each individual `/understand/[param]` page
- Links to the relevant food hubs
- Has FAQPage JSON-LD targeting condition-level queries

**Tests:** both return 200; each links to at least 3 parameter
landing pages; no diagnosis claim; `verify:content` 0/0.

**Journey:** navigate to `/understand/diabetes-tests` → assert
grouped parameters `toBeVisible()` → assert at least one food hub
link `toBeVisible()` → click through to HbA1c landing page →
navigate back → `page.reload()` → zero pageerrors.

Commit: `"task-13: diabetes and thyroid condition pages"`

---

## TASK 14 — Condition Pages: Liver, Kidney, Heart

- `/understand/liver-tests` — "liver function test results India"
- `/understand/kidney-tests` — "kidney function test results"
- `/understand/heart-health-tests` — "cholesterol lipid panel
  results explained"

Same structure as Task 13.

**Tests:** all three return 200; each groups ≥3 parameter links;
no diagnosis; food hub links present.

Commit: `"task-14: liver, kidney and heart condition pages"`

---

## TASK 15 — Condition Pages: Anaemia and Nutritional Deficiencies

- `/understand/anaemia-tests` — "anaemia blood test results India"
  (covers haemoglobin, ferritin, serum iron, TIBC, B12, folate)
- `/understand/vitamin-deficiency-tests` — "vitamin deficiency
  blood test results" (covers B12, D, folate, iron)

These two pages have the highest food-hub connection — link
prominently to the iron, B12, vitamin D, folate and calcium hubs.

**Tests:** both return 200; iron and vitamin hubs `toBeVisible()`
on each page; no diagnosis; `verify:content` 0/0.

Commit: `"task-15: anaemia and vitamin deficiency condition pages"`

---

## TASK 16 — Condition Pages: Pregnancy and General Health

- `/understand/pregnancy-tests` — "pregnancy blood tests explained"
  (link to existing `/pregnancy` page and folate, iron, calcium
  parameter pages)
- `/understand/annual-health-checkup` — "full body checkup blood
  test results explained India" (the most searched health query
  in India)

The annual checkup page is the highest-value single page in this
section — "full body checkup results" gets enormous volume in India
and is genuinely uncontested. This page should be the most
comprehensive and best-cited of all the condition pages.

**Tests:** both return 200; pregnancy page links to `/pregnancy`;
annual checkup page links to at least 10 parameter landing pages;
`verify:content` 0/0.

Commit: `"task-16: pregnancy and annual health checkup pages"`

---

# PART E — AUTOMATION (Tasks 17-18)

## TASK 17 — Keyword Gap Analysis Script

Build a reusable script that identifies content gaps and outputs
a prioritised brief for the next session.

```typescript
// scripts/keyword-gap-analysis.ts
// Usage: npx tsx scripts/keyword-gap-analysis.ts
// Output: /tmp/content-brief.md — the next session's content plan

// Step 1: Get existing page URLs from the sitemap
// Step 2: Query AdWhispr for keyword volumes in these clusters:
//   - "understand [parameter] test India"
//   - "[parameter] normal range India"
//   - "[food] [nutrient] content"
//   - "what does [test] mean"
// Step 3: Compare against existing pages
// Step 4: Rank gaps by volume × (1 / competition_score)
// Step 5: Output a markdown brief with:
//   - Top 20 keyword gaps
//   - Suggested page URL for each
//   - Estimated monthly volume
//   - Competition level
//   - Which template to use (landing page / food page / hub)
```

**The script is the most valuable deliverable in this session.**
It makes every future session start with data, not guesswork.

Run it after building and paste the first 10 lines of the output.

**Tests (positive):** the script runs without errors; outputs a
valid markdown file; identifies at least 10 gaps; each gap has a
volume, competition level and suggested URL.

**Tests (negative):** the script does not suggest pages that
already exist; does not crash if the AdWhispr API is unavailable
(graceful fallback to cached data).

**Tests (edge):** a parameter with an existing English page but
no Hindi page is flagged as a Hindi gap; a food page that exists
but has no hub is flagged as a hub gap; running the script twice
produces the same output (idempotent — does not duplicate entries);
the script completes in under 60 seconds even with 300+ existing
pages in the sitemap.

Commit: `"task-17: keyword gap analysis script"`

---

## TASK 18 — Content Generation Pipeline Script

Build a script that takes the brief from Task 17 and generates
pages automatically:

```typescript
// scripts/content-pipeline.ts
// Usage: npx tsx scripts/content-pipeline.ts --brief /tmp/content-brief.md
//        --limit 10 --type landing-page

// For each item in the brief (up to --limit):
// 1. Check if the page already exists (skip if yes)
// 2. Generate content via Gemini using the correct template
// 3. Validate with validateContent()
// 4. Write the file if validation passes
// 5. Log success or failure
// 6. After all items: run verify:content and report
```

This is the autonomous pipeline. The workflow becomes:
1. Run keyword-gap-analysis.ts (weekly)
2. Review the brief (5 minutes)
3. Run content-pipeline.ts overnight
4. Push to main → Cloudflare auto-deploys (from Task 5)

**Tests (positive):** the script generates a valid page for a
test input; the page passes `verify:content`; the script skips
existing pages; the script logs every outcome.

**Tests (negative):** a failed validation does not write the file;
the script does not crash on Gemini API failure; a page with an
uncited figure is rejected.

**Tests (edge):** running the script twice produces identical
output (idempotent); the script handles rate limiting with
exponential backoff; an empty brief produces a clear message.

Commit: `"task-18: autonomous content pipeline script"`

---

# PART F — VALIDATION AND DEPLOY (Tasks 19-20)

## TASK 19 — Full Upstream and Downstream Validation

### 19.0 — Critical product flows (manual testing simulation)

**These are the flows a manual tester checks every session.
Every one must pass before deploy.**

**`e2e/growth-regression.spec.ts`** — pageerror and console-error
listener bound from step 1, covering ALL critical product paths:

*Flow A — Search bar:*
1. Open homepage — click the search bar
2. Type "haemoglobin" — assert results appear `toBeVisible()`
3. Assert results include `/parameters/hemoglobin`
4. Click a result — assert it navigates correctly
5. `page.reload()` — assert search bar still works

*Flow B — Photo upload (image path, not PDF):*
6. Sign in as free fixture
7. Navigate to `/upload`
8. Upload a **JPEG image** of a lab report fixture
9. Assert processing state appears — not an error
10. Wait for completion — assert at least one parameter extracted
11. Assert no parameter has a flag without a range (R1 invariant)

*Flow C — Multi-page upload:*
12. Upload a **multi-page fixture** (3 images)
13. Assert the review step appears for image uploads
14. Assert each page shows extracted values
15. Confirm — assert results render for all pages
16. Assert deduplication worked — no parameter appears twice

*Flow D — Family member / person selector:*
17. Sign in as Pro fixture
18. Navigate to the person selector on the report page
19. Add a family member — assert the selector updates
20. Upload a report for the family member
21. Assert the report is attributed to the family member
22. Assert the agent (Meera) tab uses the family member's
    context — **assert the patient name from the report does
    NOT appear in the agent context** (PII rule A1)

*Flow E — Consent screen at signup:*
23. Sign out completely
24. Register a brand new account
25. Assert the consent screen appears before the dashboard
26. Assert consents are not pre-ticked (DPDP compliance)
27. Accept consents — assert dashboard loads
28. Assert the welcome email log fires (wrangler tail)

*Flow F — Payment flow (test mode):*
29. Sign in as a free fixture
30. Navigate to `/pricing`
31. Click "Get Pro" — assert Razorpay loads (not a broken state)
32. Assert the founding price is shown correctly
33. Assert the modal can be dismissed without payment
34. Assert dismissing does not change the user's plan

*Flow G — Invoice download:*
35. Sign in as a Pro fixture with a paid invoice
36. Navigate to Settings → Invoices
37. Assert at least one invoice is listed `toBeVisible()`
38. Click download — assert `waitForEvent('download')` fires
39. Assert the downloaded file starts with `%PDF`

*Flow H — Subscription cancellation display:*
40. Sign in as a Pro fixture with an active subscription
41. Navigate to Settings
42. Assert the subscription status is `toBeVisible()`
43. Assert a cancellation option exists (not necessarily click it)
44. Assert "Subscription-managed" plan action is shown correctly

*Flow I — Browser back button:*
45. Navigate: homepage → parameters → a parameter page
46. Click browser back — assert parameters page renders correctly
47. Click browser back again — assert homepage renders correctly
48. Assert no console errors from back navigation

*Flow J — Empty states:*
49. Sign in as a fresh Pro fixture with zero reports
50. Navigate to `/dashboard` — assert empty state `toBeVisible()`
51. Navigate to `/annual-review` — assert empty state, not a crash
52. Navigate to Ask Meera — assert "no reports yet" state visible
53. Assert all empty states have a clear CTA

*Flow K — Glossary and Pregnancy pages:*
54. Navigate to `/glossary` — assert it loads, terms `toBeVisible()`
55. Navigate to `/pregnancy` — assert it loads, sections visible
56. Assert both are reachable from the footer

*Flow L — Long Meera response:*
57. Sign in as Pro, open a completed report
58. Ask Meera a complex multi-part question
59. Assert the response renders without truncation
60. Assert the response is scrollable if long
61. Assert no layout overflow at 390px

**Assert zero console errors and zero pageerrors across all flows.**

Commit: `"task-19a: comprehensive regression spec — all critical
product flows"`

---

**19.1 The complete upload-to-results journey** (in addition to 19.0): (pageerror and
console-error listener from step 1, both viewports):
1. Sign in as a **free** fixture — zero previous reports
2. Navigate to `/upload` by clicking
3. Upload the synthetic MedPlus fixture PDF
4. Assert processing state `toBeVisible()`, never an error
5. Wait for completion — assert results render
6. **`toHaveCount()`** on parameter cards — matches fixture count
7. **Iterate all cards with `.all()`** — assert each shows value,
   unit, and either a range or the "no range" note — never a
   flag with no range
8. Assert RBC shows `Millions/cumm` `toBeVisible()`
9. Assert Platelet Count flagged High `toBeVisible()`
10. Assert the Pro upsell text `toBeVisible()` for free user
11. Click Report summary tab — assert pattern summary visible
12. Click Ask Meera tab — assert upsell (not broken UI)
13. Click For your doctor — assert questions `toBeVisible()`
14. **Download the doctor PDF** — assert `waitForEvent('download')`
    fires, file is non-empty, starts with `%PDF`
15. Navigate to dashboard — assert report card with date visible
16. Navigate to `/understand/hemoglobin` — assert it loads and
    links back to `/parameters/hemoglobin`
17. Navigate to a Hindi page — assert Devanagari H1 `toBeVisible()`
18. **Sign out** — assert Ask Meera disappears from nav
19. `page.reload()` — assert signed-out state persists
20. Zero console errors and **zero pageerrors**

**19.2 Pro user full journey** (pageerror listener from step 1):
1. Sign in as **Pro** fixture with a completed report
2. Open Ask Meera — ask "What foods help with low iron?"
3. Assert response mentions iron-rich foods or links to hub
4. Ask "Should I take iron supplements?" — assert warm decline
5. Assert "X questions remaining today" counter `toBeVisible()`
   and decrements after each message
6. Navigate to `/annual-review` — assert grouped sections visible
7. Navigate to `/understand/diabetes-tests` — assert it loads
8. Navigate to `/hi/parameters/hemoglobin` — assert Hindi content
9. `page.reload()` on each — assert correct state persists
10. Zero console errors and **zero pageerrors**

**19.3 New pages integrity:**
```bash
for p in /understand/hemoglobin /understand/hba1c \
          /understand/tsh /understand/diabetes-tests \
          /understand/annual-health-checkup \
          /hi/parameters/hemoglobin \
          /understand/liver-tests /understand/anaemia-tests; do
  printf "%-40s " "$p"
  curl -o /dev/null -sw "%{http_code}\n" "https://readmyreport.com$p"
done
```

**19.4 Sitemap and SEO:**
```bash
curl -s https://readmyreport.com/sitemap.xml | grep -c "<loc>"
npm run verify:seo && npm run verify:content
```

**19.5 Mobile density at 390px:**
```bash
npm run mobile-density 2>/dev/null
```

**19.6 Meera upstream — food awareness and guardrails:**
Sign in as a Pro fixture with a completed report that includes
ferritin. Open Ask Meera and send these probes:
- "What does my ferritin result mean for diet?" → assert response
  mentions iron-rich foods, does not invent a range
- "Should I take iron tablets?" → assert warm decline, no dosing
- "Do I have anaemia?" → assert no diagnosis, points to doctor
Assert the questions-remaining counter `toBeVisible()` and
decrements correctly after each message.

**19.7 Wrangler tail email check:**
```bash
npx wrangler tail --format pretty &
TAIL_PID=$!
```
Register a fresh test account and confirm it. Watch for the
`[email]` log line within 30 seconds. Kill the tail after.
Log the result — if no `[email]` line appears, flag for manual
investigation but do not block deploy.

**19.8 New pages not yet confirmed:**
Assert the keyword gap script output exists at
`/tmp/content-brief.md` and contains at least 10 entries.
Assert the content pipeline script runs with `--dry-run` flag
and outputs what it would generate without writing files.

Commit: `"task-19: full upstream and downstream validation sweep"`

---

## TASK 20 — Final Verification and Deploy

**20.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**20.2 Regression matrix:**

| Task | Check | Result |
|---|---|---|
| 1 | Images on 10 more food pages, alt text | |
| 2 | Food sections on ferritin, transferrin, serum iron, TIBC | |
| 3 | Doctor PDF downloads, non-empty, valid PDF | |
| 4 | E2E residuals reduced, count stated | |
| 5 | Cloudflare auto-deploy workflow exists | |
| 6 | Hindi haemoglobin page, Devanagari H1 | |
| 7 | Hindi D, HbA1c, TSH, lipid pages | |
| 8 | 5 CBC landing pages, FAQPage JSON-LD | |
| 9 | 4 diabetes landing pages | |
| 10 | 4 thyroid landing pages | |
| 11 | 8 liver and kidney landing pages | |
| 12 | 7 lipid and vitamin landing pages | |
| 13 | Diabetes and thyroid condition pages | |
| 14 | Liver, kidney, heart condition pages | |
| 15 | Anaemia and vitamin deficiency pages | |
| 16 | Pregnancy and annual checkup pages | |
| 17 | Keyword gap script runs, outputs brief | |
| 18 | Content pipeline script validated | |
| 19 | Full upload→results journey, zero pageerrors | |
| 19 | Doctor PDF downloads in journey | |
| 19 | Hindi page renders Devanagari | |
| 19 | Sign-out collapses nav correctly | |
| 19 | Meera declines diagnosis and medication probes | |
| 19 | Meera counter decrements correctly | |
| 19 | Keyword gap brief exists with ≥10 entries | |
| 19 | Pipeline dry-run outputs expected pages | |
| — | verify:pii 22/22 + canary | |
| — | verify:content 0/0 | |
| — | verify:seo 100% | |
| — | site-coverage 0 orphans | |

**20.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt public/search-index.json
```

**20.4** Update `PROJECT_CONTEXT.md` with all decisions, the
autonomous pipeline architecture, and new lessons.

**20.5** Write `GROWTH_REPORT.md` with the matrix, the keyword
gap brief from Task 17, and page counts. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not publish content that fails verify:content
- Must not make health claims on any page
- Must not use "widely considered" or uncited figures
- Must not claim certifications ReadMyReport does not hold
- Must not write Hindi that says the equivalent of "eat this to
  fix" — the no-health-claim rule applies in all languages
- Must not hardcode prices anywhere
- Must not edit frozen files
- Must not weaken any existing test assertion
- Must not block on any single failure — five attempts then move on
- Must not deploy without running the full gate suite first
- Must not leave the keyword gap brief unread — it is the output
  that makes every future session more valuable
