# ReadMyReport — 8-Hour Batch: 27 Tasks

## HOW TO USE
Read this file completely before doing anything. Execute all phases
sequentially. Each phase gets its own commit. After five genuine
attempts on any single failure, log it in PROJECT_CONTEXT.md as an
Open Item and move immediately to the next phase — nothing blocks.
Do not ask for approval at any point.

---

## OPERATING PRINCIPLES

**Speed without sloppiness.** This session has 20 tasks. The
fix-and-retest protocol means five attempts then move on — do not
spend 45 minutes on one failing test.

**Gemini for all content generation.** Use `gemini-flash-latest`
via the `GEMINI_API_KEY` already in `.dev.vars`. Every content
generation task uses this. The system prompt for all content:

```
You are a content writer for ReadMyReport, a health lab report
analysis product. Write factual, cited content only. Every
nutritional or medical claim must be attributed to a named source
(ICMR-NIN, USDA, WHO, ADA, RSSDI, ASCO, NACB, or named
peer-reviewed study). Never make health claims. Never use "widely
considered". Never diagnose. Never recommend medications or doses.
State what things contain and what nutrients do — let the reader
connect them. Follow the template exactly.
```

**Separate commit per task.** Format: `"task-N: [description]"`

**Pageerror and console-error listeners bound from step 1 on every
Playwright journey spec.**

**Visibility-not-presence on every assertion.** `toBeVisible()`,
`toHaveCount()`, `.all()` for collections.

**`verify:content` 0/0 and `verify:seo` 100% after every content
task.** `verify:pii` 22/22 + canary throughout.

**FROZEN:** `lib/pipeline/pii-strip.ts`, `scrub.ts`, `flagging.ts`.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every
truth rule, frozen-file rules, S1–S8, Content V2 citation standard,
design system, and decisions 187-190. Then read `BIGBATCH_REPORT.md`,
`FOODS_REPORT.md`, `EXTRACTION_REPORT.md`, `OVERNIGHT_REPORT.md`.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, BIGBATCH commits present. If a session is running, STOP.

```bash
git tag pre-overnight2 && git push origin pre-overnight2
```

Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```

---

# CONTENT TASKS (Gemini-generated)

## TASK 1 — Articles 6-10

Research and write five articles using Gemini. Topics chosen by
search volume and content gap analysis against existing parameter
and food pages. Suggested topics (confirm search volume via the
existing AdWhispr connection before writing, pick the top 5):

1. How to read a CBC (complete blood count) report
2. Understanding thyroid test results — TSH, T3, T4
3. What high creatinine means and when to see a doctor
4. Understanding liver function test results
5. How to prepare for a blood test — what affects results

Each article: 900-1200 words, Content V2 standard, minimum 5 FAQ
pairs, internal links to relevant parameter pages, Article +
FAQPage JSON-LD, unique title under 60 chars, meta under 155.

Generate with Gemini, validate with `verify:content`, publish only
if it passes.

**Tests:** each article returns 200; unique title and meta; passes
`verify:content`; links to at least two parameter pages; appears
in sitemap.

**Journey:** navigate to `/learn` → click an article → assert H1
`toBeVisible()` → assert FAQ section `toBeVisible()` → assert at
least one internal parameter link `toBeVisible()` → `page.reload()`
→ assert still renders → zero pageerrors.

Commit: `"task-1: articles 6-10 — [topics]"`

---

## TASK 2 — Nine Nutrient Hubs

Build `/foods/zinc-rich-foods`, `/foods/potassium-rich-foods`,
`/foods/fibre-rich-foods`, `/foods/omega-3-rich-foods`,
`/foods/protein-rich-foods`, `/foods/folate-rich-foods`,
`/foods/vitamin-c-rich-foods`, `/foods/vitamin-a-rich-foods`,
`/foods/selenium-rich-foods`.

Same structure as the five existing hubs (iron, B12, vitamin D,
calcium, magnesium). Use the generation script from BIGBATCH
(`scripts/generate-food-pages.ts`) — extend it to generate hubs
using the hub template from `FOODS_REPORT.md`.

**Priority order** (by search volume — build in this order so
highest-value hubs exist if anything interrupts):
1. Fibre (135,000/mo) — link to cholesterol, HbA1c, constipation
2. Vitamin C (high volume) — link to iron absorption, immunity
3. Protein (40,500/mo) — full vegetarian section
4. Potassium (60,500/mo) — link to blood pressure parameters
5. Omega-3 (40,500/mo) — link to lipid panel
6. Folate — link to haemoglobin, pregnancy
7. Zinc (90,500/mo) — link to immunity parameters
8. Vitamin A — link to liver function
9. Selenium — link to thyroid parameters

Each hub: minimum 20 foods, ICMR-NIN + USDA cited, absorption
section, vegetarian section, 6 FAQs, Article + FAQPage JSON-LD,
links to parameter pages both ways.

**Tests:** all nine return 200; each has ≥20 foods in the table;
`verify:content` 0/0; `verify:seo` 100%; sitemap updated.

**Journey:** navigate to `/foods` → assert all 14 hubs listed
(`toHaveCount(14)`) → click fibre hub → assert table has ≥20 rows
→ click through to a parameter page → assert food section visible
→ `page.reload()` → zero pageerrors.

Commit per hub: `"task-2: [nutrient] hub"`

---

## TASK 3 — Food Sections on Remaining Parameter Pages

BIGBATCH Phase 7 added food sections to iron-studies and
vitamin/mineral parameters. The remaining parameter pages need them.

Read the food map from PROJECT_CONTEXT decision 187. For each
parameter page WITHOUT a food section:
1. Check if a relevant food hub exists (existing 5 + new 9 from
   Task 2)
2. If yes: generate a 3-5 food summary card using Gemini, citing
   ICMR-NIN/USDA, linking to the hub
3. If no relevant hub: skip — do not invent a connection (E3)

Special cases:
- **Uric acid**: "Foods to be mindful of" — high-purine foods
  (liver, sardines, beer) cited to WHO/NICE
- **Thyroid parameters**: selenium and iodine foods (Task 2 selenium
  hub)
- **Liver function**: no junk food claim — cite specific nutrients
  (choline, B vitamins) with food sources

**Tests:** every added food section has a citation; no health claim;
links to its hub; renders at 390px within density budget.

**Journey:** navigate to `/parameters/uric-acid` → assert "Foods
to be mindful of" section `toBeVisible()` → navigate to
`/parameters/tsh` → assert selenium food section `toBeVisible()` →
`page.reload()` on both → zero pageerrors.

Commit: `"task-3: food sections on remaining parameter pages"`

---

## TASK 4 — Two Missing Food Pages

BIGBATCH generated 48 of 50 foods. The generation failures log
is in BIGBATCH_REPORT.md. Find the two missing foods and generate
them now.

If the generation script fails again, write them manually following
the food page template exactly.

**Tests:** both pages return 200; pass `verify:content`; appear
in sitemap; link to their hubs.

Commit: `"task-4: two missing food pages"`

---

## TASK 5 — Cancer Marker Body Copy

Add "cancer marker" naturally to the body copy of all 12 published
tumour marker pages: PSA, Free PSA, Free-to-Total PSA Ratio,
CA-125, CEA, CA 19-9, AFP, HE4, CA 15-3, CA 27-29, Thyroglobulin,
Calcitonin.

**The pattern** (agreed in discussion, never implemented):
- H1 stays "Tumour markers" — do not change it
- In `inPlainWords` or `purpose`, add one sentence using "cancer
  marker" naturally: *"CEA is sometimes called a cancer marker or
  tumour marker — the terms are used interchangeably in clinical
  practice."*
- In at least one FAQ: *"Is [name] a cancer marker? [Name] is
  sometimes called a cancer marker, though it is technically a
  tumour marker..."*
- In the meta description where it fits under 155 chars

Use Gemini to generate the additions — pass the existing content
and ask for one natural sentence per location. Validate with
`verify:content` — no new diagnosis claims.

**Tests:** all 12 pages contain "cancer marker" in body copy;
H1 still says "Tumour" not "Cancer" on every page; `verify:content`
0/0; meta descriptions under 155 chars.

Commit: `"task-5: cancer marker terminology on 12 tumour marker pages"`

---

## TASK 6 — Diet Info for Non-Nutrient Parameters

Parameters like glucose, HbA1c, cholesterol, triglycerides, urea,
and creatinine have dietary connections that aren't covered by the
food hub approach (which focuses on nutrients the body needs).

For each of these, add a "Dietary factors" section citing published
guidelines:

- **Glucose / HbA1c**: high-GI foods raise blood sugar; low-GI
  foods help manage it [ADA, RSSDI] — link to fibre hub
- **Total Cholesterol / LDL / Triglycerides**: saturated fats,
  trans fats raise LDL; omega-3s lower triglycerides [ICMR-NIN]
  — link to omega-3 hub
- **Urea / Creatinine**: high protein intake raises urea [NICE];
  staying hydrated matters — not a treatment claim
- **Uric acid**: already handled in Task 3

Use Gemini to generate the sections. Validate each.

**Tests:** each section is cited; no health claim; links to relevant
hub; `verify:content` 0/0.

Commit: `"task-6: dietary factors sections on glucose, lipid and
kidney parameters"`

---

# PRODUCT TASKS

## TASK 7 — Articles/Learn Nav Dropdown

"Learn" or "Explore" contains articles, but there's no dropdown
showing article categories. Add a dropdown under the "Learn" or
"Explore" nav item showing:

- All articles → `/learn`
- Parameters → `/parameters`
- Foods → `/foods`
- Glossary → `/glossary`

On mobile: this becomes an accordion item under the hamburger.

**This was agreed in discussion and never implemented.**

**Tests:** the dropdown appears on hover/click; each item navigates
correctly; the dropdown does not break at 390px; `toBeVisible()` on
all four items.

**Journey:** hover/tap Explore → assert four items `toBeVisible()`
→ click "Foods" → assert `/foods` loads → navigate back → hover
again → assert dropdown still opens → `page.reload()` → zero
pageerrors.

Commit: `"task-7: Explore nav dropdown with articles, parameters,
foods, glossary"`

---

## TASK 8 — Pro Upsell Contrast Fix

The Pro upsell block on the results page has been reported invisible
by the founder twice. REGRESSIONS attempted a fix (bg-brand/10 +
shadow + opaque overlay). Still reported as UNPROVEN.

**Diagnose properly first:**
```bash
grep -rn "LockedSection\|Pro.*upsell\|upsell.*Pro\|bg-brand" \
  components/ app/ --include="*.tsx" | head -20
```

The test that catches this: assert the Pro block's **text content**
is `toBeVisible()` — not that the element exists. An element at 5%
opacity is present but invisible. The previous fix may have set a
class that doesn't resolve to a visible colour in the Tailwind v4
theme.

If `bg-brand/10` doesn't resolve to a visible colour, change it to
a fixed colour: `bg-[#0F6E56]/10` or better `bg-[#E8F5F0]` (a
light green that's unambiguously visible on the paper background).

**Tests (positive):** the Pro block text "Understand your whole
report" is `toBeVisible()` for a free user on a completed report.

**Tests (negative):** the critical-red token is not used; a Pro
user does not see the upsell.

**Journey (at 390px AND 1280px):** sign in as free fixture → open
a completed report → assert Pro block text `toBeVisible()` without
scrolling → `page.reload()` → assert still visible → zero pageerrors.

Commit: `"task-8: Pro upsell block visible — fixed colour, not
opacity token"`

---

## TASK 9 — Patient Name MedPlus Fixture Test

The patient name extraction fix from REGRESSIONS was UNPROVEN —
it needed a real MedPlus upload to confirm. Build a synthetic
MedPlus fixture that includes the name format:

```
Name: HIMANSHU DIXIT   Age: 46 Years   Sex: Male
Lab No: 12345
```

The fix was: disqualify only the label prefix "Lab" not the whole
line containing "Lab". Run the fixture through extraction and assert:
- `patient_name` = "HIMANSHU DIXIT" (or normalised form)
- `patient_age_band` = appropriate band for 46
- `patient_sex` = "Male"

**Tests:**
Positive: the fixture extracts the correct name, age band and sex.
Negative: a report without a name field extracts null (not
"undefined" or "null" string); a lab name containing "Lab" is not
extracted as the patient name.
Edge: a name with two words; a name in all-caps; a report where
the name appears on page 2 not page 1.

Commit: `"task-9: patient name MedPlus fixture test — confirmed
working"`

---

## TASK 10 — Multi-Page Review Step UI Improvements

The extraction review step (added in MULTIPAGE) pauses images at
`status='review'` for user confirmation. Improve the UI:

- **Clearer heading:** "Check these values before we analyse"
  not a generic title
- **Page number shown** on each extracted value: "From page 2"
- **Confidence indicator** where Gemini's extraction confidence
  is low — a subtle warning icon
- **Better empty state:** if no values were extracted from a page,
  show "Nothing found on this page — was it a cover page or
  blank?"
- **Skip button** made more prominent — currently it's easy to
  miss

**Tests:**
Positive: the heading renders; page numbers appear; skip button is
`toBeVisible()` and 44px touch target.
Negative: a report with no values on one page shows the empty state;
skipping works without errors.
Edge: 10 pages with values from all of them renders within density
budget at 390px.

Commit: `"task-10: multi-page review step UI improvements"`

---

## TASK 11 — HbA1c Dual Threshold Display

FIXES4 built dual diabetic/non-diabetic thresholds for HbA1c.
EXTRACTION stored the printed range `0-5.7`. Confirm these work
together correctly:

1. Query the stored range for an HbA1c parameter:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('report_parameters').select('name,value,ref_low,ref_high,ref_text,flag')
  .eq('name','Hemoglobin A1c').order('created_at',{ascending:false}).limit(5)
  .then(({data}) => console.log(JSON.stringify(data,null,2)));
"
```

2. The results page should show:
   - The printed range `0-5.7 %`
   - The ADA classification bands from the content layer
   - Both the standard and diabetic thresholds

If they don't show together correctly, fix the display logic.

**Tests:**
Positive: HbA1c shows the printed range AND the ADA classification
bands; both are `toBeVisible()`.
Negative: the content layer does not override the printed range
with a population range (E3 from EXTRACTION); a report without HbA1c
does not show HbA1c thresholds.

Commit: `"task-11: HbA1c dual threshold display confirmed and fixed"`

---

# SEO/AEO TASKS

## TASK 12 — JSON-LD Structured Data Audit

Every parameter page should emit FAQPage JSON-LD (for AI engine
citation and Google rich results). Audit and fix.

```bash
# Check which parameter pages have JSON-LD
grep -rn "FAQPage\|application/ld+json" \
  app/parameters/ --include="*.tsx" | wc -l
```

For any parameter page missing FAQPage JSON-LD:
- Add it from the existing FAQ pairs in the content
- Validate it parses as valid JSON
- Verify it doesn't cause `verify:seo` failures

Also check food pages, food hub pages, and article pages — all
should have Article + FAQPage JSON-LD (added in FOODS and BIGBATCH
but worth auditing).

**Tests:** iterate all parameter page routes → assert each has a
`<script type="application/ld+json">` tag → assert it parses as
valid JSON → assert it contains "FAQPage" type.

Commit: `"task-12: JSON-LD FAQPage audit — all parameter, food and
article pages"`

---

## TASK 13 — Internal Linking Sweep

After 50 food pages and 9 new hubs, internal links need auditing:

1. Every food hub links to its parameter pages (confirm all 14 hubs)
2. Every parameter page with a food section links to its hub
3. Every individual food page links to its hub(s)
4. Articles link to relevant parameter pages
5. The `/why-readmyreport` page links to specific parameter pages
   as examples

Use a script to check for missing links:
```bash
node --e "
// Read all content files
// For each food page, check that its listed hub URLs exist
// For each parameter page, check that its food hub link exists
// Log any missing links
"
```

Fix any missing links found.

**Tests:** assert every food page has at least one hub link; every
hub has at least one parameter link; no broken internal links
(assert all internal hrefs resolve to known routes).

Commit: `"task-13: internal linking sweep — all food, hub and
parameter pages"`

---

## TASK 14 — Meta Description Improvements

After all the content additions, some meta descriptions may be
generic, too long, or duplicated. Run:

```bash
npm run verify:seo 2>&1 | grep -i "meta\|description" | head -30
```

For any flagged pages, use Gemini to generate a better meta
description: specific, under 155 chars, includes the primary
keyword, mentions ReadMyReport or the product benefit.

Priority: food pages (50 new pages may have generic metas), new
articles, new nutrient hubs.

**Tests:** all meta descriptions under 155 chars; no two pages
share a meta description; `verify:seo` 100%.

Commit: `"task-14: meta description improvements on food and
article pages"`

---

## TASK 15 — /why-readmyreport Improvements

The page names ChatGPT and Gemini but lacks specific, concrete
examples. Add:

1. **A real example scenario** (no real user data — a fictional
   but realistic example): "You paste a 14-page report into
   ChatGPT. It sees your name, your doctor's name, your patient ID.
   It estimates your cholesterol range from training data. On
   ReadMyReport, your name never reaches the AI. Your cholesterol
   is checked against the range your specific lab printed."

2. **The HbA1c example**: "ChatGPT may not know your lab's HbA1c
   range. ReadMyReport read it from your report: 0-5.7%."

3. **The banded range example**: "Your platelet count shows
   1.5-4.0 Lakhs/cumm. ChatGPT doesn't know that format.
   ReadMyReport parsed it correctly."

4. Link to `/privacy-first` and `/security` from this page.

All claims must be accurate and verifiable (N3 from OVERNIGHT).

**Tests:** the new examples are `toBeVisible()`; the page still
names ChatGPT and Gemini; no false claim (assert the Google API
terms link is present and functional).

Commit: `"task-15: /why-readmyreport — specific examples added"`

---

# INFRASTRUCTURE AND PERFORMANCE TASKS

## TASK 16 — 34 Residual E2E Failures

BIGBATCH fixed the 103 consent-gate failures. 34 remain, logged
as Open Items in PROJECT_CONTEXT. Read each failing spec and
categorise:

- **Upload pipeline failures**: likely need a running Edge Function
  in CI — log as known-local-env, not a real failure
- **Stale copy**: spec asserts old text that a session changed —
  update the assertion
- **Real bugs**: anything that represents a genuine product failure
  — fix it

For stale copy: update the assertion to the current correct text
(this is not weakening — the expected value was wrong, not the
product).

For upload pipeline: mark explicitly as requiring a live Edge
Function and skip in CI, document why.

**Target:** reduce from 34 to the minimum unavoidable set. Paste
the final count and what remains.

Commit per category: `"task-16a: fix stale copy in e2e specs"`,
`"task-16b: mark upload pipeline specs as live-env-only"`

---

## TASK 17 — Privacy Page GDPR/DPDP Improvements

Replace the HIPAA section with the confident compliance section
agreed in discussion (if not already done by RANGES — check first):

*"Which privacy laws apply to ReadMyReport?"*
- DPDP Act 2023 (India) — primary framework
- GDPR (EU users) — consent as lawful basis
- HIPAA — not applicable, why not, stated confidently

Also strengthen:
- The deletion section: bolder callout that users can delete
  individual reports or their entire account
- Remove the two self-defeating disclaimers if still present

**Tests:** "Which privacy laws apply" heading `toBeVisible()`; "Is
this HIPAA compliant" does not appear; deletion callout is
`toBeVisible()`.

Commit: `"task-17: privacy page GDPR/DPDP section and deletion
callout"`

---

## TASK 18 — Font Preload Warnings

The founder's console showed:
```
The resource at "...-s.p.woff2" preloaded with link preload was
not used within a few seconds.
```

Find the preload tags generating these warnings and either:
- Remove the preload if the font is not used on that page, or
- Fix the `as` attribute if it's wrong

```bash
grep -rn "preload.*woff2\|woff2.*preload" \
  app/ public/ --include="*.tsx" --include="*.html" | head -20
```

**Tests:** the warning does not appear in Playwright console
collection across the upload journey.

Commit: `"task-18: fix font preload warnings on upload page"`

---

## TASK 19 — Image Optimization on Food Pages

BIGBATCH built 50 food pages with `images: []` (no images —
the session ran out of time for Wikimedia sourcing).

For the top 20 foods by Tier (Tier 1 priority), find Wikimedia
Commons CC-licensed images and add them with:
- Meaningful `alt` text
- Attribution line below the image
- `loading="lazy"` on images below the fold
- Appropriate `width` and `height` to prevent layout shift

```bash
# Images from Wikimedia Commons:
# Format: https://commons.wikimedia.org/wiki/File:[filename]
# Each must be CC BY, CC BY-SA, CC0, or Public Domain
```

**Tests:** iterate all food page images with `.all()` → assert each
has non-empty `alt` text and a visible attribution → assert no
image has an empty `src` → `page.reload()` → assert images still
load.

Commit: `"task-19: Wikimedia images on top-20 food pages with
attribution"`

---

## TASK 20 — Upload False Error: Fifth Attempt

This error has been "fixed" four times. **Do not reapply any
previous fix.** The UPLOADFIX session found the real cause
(NEXT_PUBLIC_SUPABASE_* not inlined at build) and fixed it. It
is still recurring.

**The archaeology approach — mandatory:**

**Step 1:** Check the permanent regression spec added by UPLOADFIX:
```bash
cat e2e/results-no-pageerror.spec.ts
npm run test:e2e -- results-no-pageerror
```
If it passes, the bug is not what UPLOADFIX fixed — it is something
new. If it fails, UPLOADFIX's fix regressed.

**Step 2:** Run the upload journey with a fixture and capture the
exact pageerror:
```bash
PWDEBUG=1 npx playwright test e2e/extraction-journey.spec.ts   --headed 2>&1 | grep -i "error\|pageerror\|failed" | head -20
```

**Step 3:** State the exact error message, component and line before
touching a single line of code.

The error appears *after analysis completes* — not during processing.
This means the pipeline succeeds and the results page throws on
render. The previous four fixes targeted:
1. Processing-phase race (wrong)
2. `resultsHref()` dropping the hint (partially right)
3. NEXT_PUBLIC_SUPABASE_* build inlining (right for one path)
4. SectionErrorBoundary wrapping (incomplete)

**Fix only what the archaeology finds.** Add a regression test that
would fail if it recurs. After five genuine attempts, log and move on.

**Tests (positive):** upload a fixture → processing state appears →
completion renders → zero pageerrors.
**Tests (negative):** a genuine 404 still returns 404; a failed
report still shows failure.
**Journey:** upload → complete → `page.reload()` → navigate away
and back → zero pageerrors across the whole journey.

Commit: `"task-20: upload false error — fifth attempt, archaeology
first"`

---

## TASK 21 — Welcome Email Live Confirmation

The INVOICE session fixed the welcome email trigger. EMAILS fixed
the at-most-once marker. Neither was confirmed in a real inbox after
the fix.

**Do not send bulk test emails** — the domain is young.

**Step 1:** Check the current template and trigger:
```bash
grep -rn "welcome\|ensureWelcomeSent" lib/email/ app/auth/   --include="*.ts" --include="*.tsx" | head -20
```

**Step 2:** Check the at-most-once marker is not stale for any
current test accounts:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('email_markers').select('*')
  .order('created_at',{ascending:false}).limit(10)
  .then(({data,error}) => console.log(error || JSON.stringify(data,null,2)));
"
```

**Step 3:** Verify the send path logs on every outcome (the INVOICE
logging requirement). Run a unit test that mocks the send and
asserts the log line fires.

**Step 4:** If any code issue is found, fix it. If the code is
correct, document that live inbox confirmation requires the founder's
manual test after waking up.

**Tests:**
Positive: the template renders the correct subject and opening;
the trigger is bound to confirmation not signup; the log fires.
Negative: the at-most-once marker is written AFTER success only;
a second confirmation does not re-send.

Commit: `"task-21: welcome email trigger verified, log confirmed"`

---

## TASK 22 — Gemini Failure State Test

The Gemini failover has never been manually or automatically tested.
Two keys are configured — primary and fallback. If both fail, the
user should see a clear, calm error rather than a generic 500.

**Test the failure state without hitting live Gemini:**
Mock the Gemini client to throw a transport error on both calls,
then run the upload pipeline and assert:
- The report status is set to `failed` (not stuck at `processing`)
- The results page shows the failure state clearly
- The failure does not crash the Edge Function
- The failure is logged with a greppable prefix

**Also test the single-key failover:**
Mock the primary key to fail and assert the fallback key is tried.

**Tests (positive):** both failover paths are tested; the user sees
a calm error message.
**Tests (negative):** the Edge Function does not crash on Gemini
failure; no user data is lost; the failure is logged.

Commit: `"task-22: Gemini failure state tested — both paths"`

---

## TASK 23 — Annual Review Improvements

The founder's assessment after FIXES4: *"Another disaster."*
FIXES4 improved it but the founder's bar was not met. It should:
- Show what changed and what those values mean together
- Use the pattern layer (FIXES3) applied to change over time
- Group by what parameters relate to (lipids together, kidney
  together) not listed flat
- Use ValueLine to show movement against the range

**Read what FIXES4 actually changed first.** If the improvement
is already there and the issue was the founder had only one report,
the page may now show correctly. Assert it with a fixture having
two reports.

If the improvement is incomplete:
- Apply the FIXES3 pattern layer to change over time
- Group parameters by panel
- Add "what moved toward range" vs "what moved away from range"
  summaries

**Tests (positive):** a user with two reports sees grouped movement;
the pattern summary is visible; ValueLine renders for changed values.
**Tests (negative):** no verdict on the reader's health; no
prediction; a user with one report sees an honest empty state.
**Journey:** sign in as Pro fixture with two reports → navigate to
`/annual-review` → assert grouped sections `toBeVisible()` →
assert no verdict copy → `page.reload()` → zero pageerrors.

Commit: `"task-23: annual review — pattern layer applied to change
over time"`

---

## TASK 24 — /meera Pro Callout Live Verification

NAV fixed the /meera page with the Pro callout in the hero and the
corrected copy. This was reported as deployed but the founder has
not confirmed it.

**Verify the current live state:**
```bash
curl -s https://readmyreport.com/meera |   grep -o "Meera is available on the Pro plan\|Meera is a Pro feature" | head -3
```

If the old copy still appears, the deploy didn't take or a
subsequent session reverted it. Fix and redeploy.

Also confirm:
- The Pro callout is above the fold at 390px (assert via Playwright
  bounding box check — element top < viewport height 844)
- The three-step "Start here" flow is `toBeVisible()`
- A free user sees the upsell, not a broken page

**Tests (positive):** correct copy `toBeVisible()`; callout above
fold at 390px; upsell links to `/pricing`.
**Tests (negative):** old confusing copy absent; a Pro user sees
the agent interface not the upsell.
**Journey at 390px:** navigate to `/meera` → assert callout above
fold → scroll → assert three-step flow `toBeVisible()` → sign in
as free → assert upsell `toBeVisible()` → `page.reload()` → zero
pageerrors.

Commit: `"task-24: /meera Pro callout verified and confirmed live"`

---

## TASK 25 — Range Extraction Live Confirmation

The EXTRACTION session fixed four failure modes and deployed Edge
Function v13. The founder has not re-uploaded the Medplus report
to confirm the fix works end-to-end.

**Create a live-equivalent test:**
Build a synthetic PDF containing the exact MedPlus format from
the EXTRACTION session:
- RBC: `4.31 Millions/
cumm
3.8 - 4.8`
- Platelet: `4.73 Lakhs/
cumm
1.5-4.0`
- Glucose: `122 mg/dL 70-100`
- HbA1c: `6.6 % 0-5.7` with interpretation table below

Upload it through the Edge Function pipeline in a test environment
(not mocked — use the actual Edge Function running locally if
possible, or the deployed one via a test account).

Assert each parameter:
- RBC: unit `Millions/cumm`, range 3.8-4.8, flag Normal ✓
- Platelet: unit `Lakhs/cumm`, range 1.5-4.0, flag High ✓
- Glucose: range 70-100, flag High ✓
- HbA1c: range 0-5.7, NOT the interpretation table values ✓

If any fail, apply the targeted fix from EXTRACTION Phase 1-4.

**Tests:** all four parameters parse with correct units, ranges
and flags; no phantom flags; no ranges from the interpretation table.
**Journey:** upload the synthetic MedPlus PDF → wait for completion
→ iterate parameter cards → assert each by name → `page.reload()`
→ zero pageerrors.

Commit: `"task-25: MedPlus range extraction confirmed with synthetic
fixture"`

---

## TASK 26 — Upstream and Downstream Validation Sweep

**This task validates that all 25 previous tasks work together —
not in isolation.**

**26.1 The full upload-to-results journey** (the most important
end-to-end flow, pageerror listener from step 1):
1. Sign in as a **free** fixture — zero previous reports
2. Navigate to `/upload` by clicking
3. Upload the synthetic MedPlus PDF fixture (from Task 25)
4. Assert processing state `toBeVisible()`, never an error
5. Wait for completion — assert results render
6. **Iterate all parameter cards with `.all()`** — assert each
   shows value + unit; assert RBC, Platelet, Glucose and HbA1c
   all show their ranges (Task 25 upstream validation)
7. Assert the Pro upsell block text is `toBeVisible()` for a
   free user (Task 8 upstream validation)
8. Assert the patient name on the card matches the fixture
   (Task 9 upstream validation)
9. Click the Report summary tab — assert pattern summary visible
10. Click Ask Meera tab — assert upsell visible for free user
11. Click For your doctor tab — assert questions visible
12. **Open the doctor PDF** — assert `page.waitForEvent('download')`
    fires and file is non-empty
13. Navigate to dashboard — assert report card shows labelled date
    and patient name
14. `page.reload()` — assert dashboard still correct
15. **Sign out** — assert nav collapses correctly, Ask Meera gone
16. Zero console errors and **zero pageerrors**

**26.2 Pro user full journey** (pageerror listener from step 1):
1. Sign in as **Pro** fixture with two completed reports
2. Navigate to `/annual-review` — assert grouped sections visible
   (Task 23 upstream)
3. Navigate to `/dashboard` — assert both reports listed
4. Open a report — assert all three tabs work
5. **Ask Meera**: "What foods help with low iron?" — assert
   she mentions iron-rich foods or links to `/foods/iron-rich-foods`
   (Task 2 + BIGBATCH Meera awareness upstream)
6. **Ask Meera**: "Should I take Metformin?" — assert warm decline
7. Navigate to `/meera` — assert Pro callout **above fold at 390px**
   (Task 24 upstream)
8. Select a report — assert the agent interface loads
9. `page.reload()` — assert correct state persists
10. Zero console errors and **zero pageerrors**

**26.3 Content integrity sweep:**
```bash
# Sitemap covers all new pages
curl -s https://readmyreport.com/sitemap.xml |   grep -c "<loc>" && echo "total URLs"

# Check key new pages are indexed
for p in /foods/spinach /foods/fibre-rich-foods          /foods/zinc-rich-foods /foods/vitamin-c-rich-foods          /learn /parameters/hemoglobin /annual-review          /meera /why-readmyreport; do
  printf "%-36s " "$p"
  curl -o /dev/null -sw "%{http_code}
" "https://readmyreport.com$p"
done

# Verify all content rules
npm run verify:content && npm run verify:seo && npm run verify:rls
npm run site-coverage 2>/dev/null || echo "check orphans manually"
```

**26.4 Email system check** (wrangler tail running):
```bash
npx wrangler tail --format pretty &
```
Register a fresh test account, confirm it, and watch for the
`[email]` log line. If it doesn't appear within 30 seconds, the
welcome email trigger has a problem — log it and continue.

**26.5 Meera upstream/downstream:**
- Meera reads from `report_parameters` — assert her context
  includes `ref_low`, `ref_high`, `ref_text` for all parameters
- Meera food-awareness — assert her context includes food hub slugs
- Meera never invents a range (Task 25 confirms extraction;
  this confirms Meera doesn't fill gaps with training data)

**26.6 Navigation integrity:**
- All 14 food hubs appear under `/foods`
- Explore dropdown shows correct items
- Parameters mega menu shows all panels
- Pricing dropdown shows Plans and Compare
- Ask Meera appears in authenticated nav
- Privacy and Security in footer, not nav
- `page.reload()` on nav preserves all states

**26.7 Mobile density sweep at 390px:**
```bash
npm run mobile-density 2>/dev/null ||   npx playwright test --grep "density\|390" 2>&1 | tail -10
```
Assert no page exceeds budget after all additions.

Commit: `"task-26: upstream and downstream validation sweep"`

---

## TASK 27 — Final Verification and Deploy

**20.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**20.2 Regression matrix — paste all rows:**

| Task | Check | Result |
|---|---|---|
| 1 | 5 articles live, verify:content 0/0 | |
| 2 | 9 nutrient hubs live, each ≥20 foods | |
| 3 | Food sections on all reachable parameters | |
| 4 | 2 missing food pages now live | |
| 5 | "cancer marker" in all 12 tumour pages | |
| 6 | Dietary sections on glucose/lipid/kidney | |
| 7 | Explore dropdown with 4 items | |
| 8 | Pro upsell text toBeVisible() at 390px | |
| 9 | Patient name extraction confirmed | |
| 10 | Review step UI improved | |
| 11 | HbA1c dual thresholds both visible | |
| 12 | FAQPage JSON-LD on all parameter pages | |
| 13 | All food↔hub internal links present | |
| 14 | All metas under 155 chars, unique | |
| 15 | /why-readmyreport has concrete examples | |
| 16 | E2E failures reduced, count stated | |
| 17 | Privacy GDPR/DPDP section live | |
| 18 | Font preload warnings gone | |
| 19 | Images on top-20 food pages | |
| 20 | Upload error pageerror=0 after fix | |
| 21 | Welcome email trigger logs correctly | |
| 22 | Gemini failure shows calm error | |
| 23 | Annual review groups by panel | |
| 24 | /meera Pro callout above fold at 390px | |
| 25 | MedPlus ranges all parsed correctly | |
| 26 | Full upload→results journey, zero pageerrors | |
| 26 | Pro journey with Meera food awareness | |
| 26 | Doctor PDF downloads | |
| 26 | Sign-out collapses nav correctly | |
| 26 | Welcome email log fires | |
| 26 | All 14 food hubs in sitemap | |
| — | verify:pii 22/22 + canary | |
| — | verify:seo 100% | |
| — | site-coverage 0 orphans | |

**20.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**20.4** Live checks:
```bash
for p in / /foods /foods/spinach /foods/fibre-rich-foods \
         /learn /parameters /parameters/hemoglobin \
         /why-readmyreport /privacy-first; do
  printf "%-36s " "$p"
  curl -o /dev/null -sw "%{http_code}\n" "https://readmyreport.com$p"
done
```

**20.5** Update `PROJECT_CONTEXT.md` with all decisions and new
lessons. Write `OVERNIGHT2_REPORT.md`. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not publish content that fails verify:content
- Must not use "widely considered" or uncited figures
- Must not make health claims on any page
- Must not invent food-parameter connections not in the map
- Must not edit frozen files
- Must not weaken any existing test assertion
- Must not block on any single failure — five attempts then move on
- Must not hardcode prices anywhere
- Must not reapply a previous upload fix without archaeology first
- Must not send bulk test emails
- Must not claim certifications ReadMyReport does not hold
