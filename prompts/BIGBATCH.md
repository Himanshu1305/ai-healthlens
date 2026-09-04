# ReadMyReport — Big Batch: Nav Fixes, E2E Sweep, Food Pages, Parameter Food Sections

## HOW TO USE
Read this file completely before doing anything. Execute PART A then
PART B sequentially. PART B starts only after PART A deploys
successfully. Commit after every numbered milestone. Do not ask for
approval. This session is designed to run for 5 hours unattended.

**Fix-and-retest protocol applies throughout.** After five genuine
attempts on any single failure, log it in `PROJECT_CONTEXT.md` as an
Open Item and move to the next phase. Nothing blocks indefinitely.
Each phase commits separately regardless of what follows.

---

## PART A — NAV FIXES, E2E SWEEP, COPY FIXES

### What PART A delivers:
1. Nav dropdown sensitivity fix
2. "All Parameters" link in the mega menu
3. 103 failing e2e specs — consent gate seed sweep
4. "Email me reminders" consent label confirmed
5. Search placeholder fixed
6. Welcome email copy confirmed wired correctly

---

## PART B — FOOD PAGES AND PARAMETER FOOD SECTIONS

### What PART B delivers:
- 50 individual food pages at `/foods/[slug]`
- Food sections on the remaining ~145 parameter pages

### How PART B generates content:
**PART B uses the Gemini API to generate food page content.**
The key is already in `.dev.vars` as `GEMINI_API_KEY` (or
`VITE_GEMINI_API_KEY` — try both). Use `gemini-1.5-flash` — cheap,
fast, sufficient for structured templated content.

**The mechanism:** Claude Code writes a Node script that:
1. Reads the food list and the hub map from PROJECT_CONTEXT
2. Calls Gemini with the template and the food data
3. Validates the output against the rules (no health claims, every
   figure cited, no "widely considered")
4. Writes the file only if validation passes
5. Logs any failure and moves to the next food

**This is economical.** 50 food pages at ~800 words each costs
under $0.05 total at Gemini Flash pricing.

---

## THE FOOD PRIORITY ORDER

Start with highest search-volume foods first so the most valuable
pages exist even if the session is interrupted.

**Tier 1 — Iron cluster (246,000/mo searches):**
Spinach, pomegranate, dates, jaggery, beetroot, lentils, ragi,
sesame seeds, drumstick leaves, amaranth leaves

**Tier 2 — Blood sugar and HbA1c cluster:**
Bitter gourd, fenugreek, jamun, guava, amla, oats, barley

**Tier 3 — Lipid and heart cluster:**
Almonds, walnuts, flaxseed, garlic, avocado, rajma, chana

**Tier 4 — Vitamin D and calcium:**
Mushroom, ragi (already in Tier 1), curd/yoghurt, paneer, milk

**Tier 5 — General high-search fruits and vegetables:**
Apple, banana, orange, mango, papaya, tomato, carrot, sweet
potato, pumpkin, cucumber, watermelon, grapes, pear, kiwi,
broccoli, cauliflower, onion, coconut, lemon, pineapple

---

## THE FOOD PAGE TEMPLATE

Every food page follows this exact structure. Gemini must follow
it verbatim — no improvisation on structure.

**URL:** `/foods/[slug]` where slug is the food name hyphenated

**SEO:**
- Title: `[Food name]: nutrients, [key nutrient] content and what
  it means for your health | ReadMyReport`
- Meta description: under 155 characters, includes the key nutrient
  and a relevant parameter
- Canonical, OG tags, Article + FAQPage JSON-LD

**Page structure:**

**H1:** `[Food name]: what it contains and why it matters`

**Opening (2 sentences):**
> [Food name] is [brief factual description]. This page lists its
> nutritional content from published sources and explains which
> lab parameters it relates to.

**H2: Nutritional content of [food name]**
A table: Nutrient · Per 100g · Source (ICMR-NIN or USDA)
Minimum 8 nutrients. Every figure cited.

**H2: Which lab parameters does [food name] relate to?**
For each relevant parameter:
- What nutrient in this food relates to it
- The factual link (e.g. "Iron is needed to make haemoglobin [WHO]")
- A link to the parameter page
- A link to the relevant hub page

**H2: Vegetarian and dietary notes** (where relevant)

**H2: Frequently asked questions** — minimum 5 pairs

**H2: Sources** — full titles and URLs

---

## ⛔ ABSOLUTE RULES FOR GEMINI-GENERATED CONTENT

**G1. EVERY NUTRITIONAL FIGURE CITED.** Per-100g values from
ICMR-NIN or USDA only. If Gemini cannot provide a citation, the
figure is omitted. Never publish an uncited number.

**G2. NO HEALTH CLAIMS.** Composition and function only.
Permitted: "100g of spinach contains 2.7mg iron [ICMR-NIN]. Iron
is needed to make haemoglobin [WHO]."
Forbidden: "Eat spinach to fix anaemia." "Pomegranate is the best
fruit for haemoglobin."

**G3. NO "WIDELY CONSIDERED".** If a claim cannot be cited, it
does not go on the page.

**G4. NO DIAGNOSIS, NO MEDICATION, NO DOSING.**

**G5. THE VALIDATION SCRIPT MUST CATCH VIOLATIONS.** Build a
validator that checks:
- Every number in the content has a bracketed citation nearby
- None of the banned phrases appear: "widely considered", "eat this
  to fix", "will raise", "will lower", "best fruit for", "cures",
  "treats", "prevents", "diagnose"
- At least 5 FAQ pairs exist
- The page links to at least one parameter page

**G6. IF VALIDATION FAILS, LOG AND SKIP.** Do not publish a
failing page. Log the food name and the failure reason to
`/tmp/generation-failures.log`. Move to the next food.

**G7. THE GEMINI SYSTEM PROMPT must include:**
```
You are writing a nutritional reference page for ReadMyReport.
Follow the template exactly. Every nutritional figure must be
cited to ICMR-NIN (Indian Food Composition Tables 2017) or USDA
FoodData Central. Do not make health claims. Do not use the phrase
'widely considered'. Do not recommend foods for conditions. State
what nutrients are in the food and what those nutrients do — let
the reader connect them. The output must be valid MDX or TSX
matching the existing content type structure.
```

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every
truth rule, the frozen-file rules, S1–S8, Content V2 citation
standard, the design system, decision 187 (the food map), and all
lessons. Then read `FOODS_REPORT.md` — the hub pages already built
are the reference for content type and structure. Then read:
`content/foods/` — the existing hub content type and files,
`scripts/verify-content.ts` — the citation rules enforced at build,
`components/SiteHeader.tsx`, `app/globals.css`,
`locales/en.json`, `e2e/` — to understand the existing spec pattern
before fixing the 103 failing ones.

**Commit after every numbered milestone.**

**Never delete a failing test. Never weaken an assertion. Never
skip a test. Never change an expected value to match wrong output.**

**FROZEN:** `lib/pipeline/pii-strip.ts`, `scrub.ts`, `flagging.ts`.
`verify:pii` stays 22/22 + canary.

**Tailwind v4** — tokens in `app/globals.css`. Never create
`tailwind.config.ts`. **Inter banned.**

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, EXTRACTION commits present. **If a session is running,
STOP.**

---

## 🔄 ROLLBACK

```bash
git tag pre-bigbatch && git push origin pre-bigbatch
```
Revert:
```bash
git reset --hard pre-bigbatch
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

---

## 🧪 TESTING STANDARD

**Visibility-not-presence applies in full.** `toBeVisible()` on
every meaningful assertion. `toHaveCount()` for exact counts.
`.all()` for iterating collections.

**Pageerror and console-error listeners bound from step 1 on every
journey spec.**

### Journey specs — mandatory

**`e2e/bigbatch-nav-journey.spec.ts`** at 390×844 **and** 1280×800 —
pageerror and console-error listener from step 1:
1. Open homepage **by clicking** from a fresh tab
2. Hover Parameters (desktop) / tap hamburger then Parameters (mobile)
3. **Assert "All Parameters" link is `toBeVisible()`**
4. Click "All Parameters" — assert `/parameters` loads
5. Navigate back — **hover Parameters again**
6. Assert submenu stays open while **mouse moves in a straight line
   toward a panel name** (`page.mouse.move()` along the path)
7. Click a panel — assert the panel page loads
8. Navigate back — hover a panel — click a parameter — assert it
   loads
9. `page.reload()` — assert nav renders correctly
10. **Sign in as a free fixture** — assert nav still works
11. **Sign out** — assert nav still works signed-out
12. Zero console errors and **zero pageerrors**

**`e2e/bigbatch-food-journey.spec.ts`** at both viewports —
pageerror and console-error listener from step 1:
1. Navigate to `/foods/spinach` **by clicking** from `/foods`
2. Assert H1 is `toBeVisible()` containing "Spinach"
3. **Assert `toHaveCount()` on table rows ≥ 8**
4. **Iterate all table rows with `.all()`** — assert each has a
   food name, a value, and a citation source `toBeVisible()`
5. Click through to the haemoglobin parameter page
6. Assert the food section is `toBeVisible()` on the parameter page
7. Click the hub link in the food section — assert it navigates
   to `/foods/iron-rich-foods`
8. `page.reload()` on the food page — assert it still renders
9. **Sign in as a free fixture** — assert food pages are accessible
   (they are public, not gated)
10. **Ask Meera (as a Pro fixture): "What foods help with low iron?"**
    — assert the response mentions iron-rich foods and links to
    `/foods/iron-rich-foods` or names specific foods from the hub
11. Zero console errors and **zero pageerrors**

---

# PART A — PHASES 0–5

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
Record exact counts. Known baseline: 4 live-DB failures.

**0.4** Count the failing e2e specs:
```bash
npm run test:e2e 2>&1 | tail -5
```
Paste the count. These are the 103 consent-gate failures — they
span specs that predate the REGRESSIONS consent gate.

**0.5** Tag: `git tag pre-bigbatch && git push origin pre-bigbatch`

Commit: "bigbatch: pre-flight".

---

## PHASE 1 — NAV FIXES

**1.1 Dropdown sensitivity.** The submenu closes when the mouse
moves toward it from the trigger. This is the classic hover-intent
problem.

**The fix:** add a CSS hover bridge — a transparent pseudo-element
that covers the gap between the trigger and the submenu, keeping
the hover state active while the cursor travels across. Alternatively
add a small `delay` before the menu closes on mouse-leave (150ms
is the standard — long enough to prevent accidental closes, short
enough to feel responsive).

Read the current mega menu implementation first. If it uses
CSS `:hover`, a pseudo-element bridge is correct. If it uses
JavaScript `onMouseLeave`, a timeout delay is correct. **State
which and why.**

**1.2 "All Parameters" link.** Add a link at the top of the mega
menu dropdown (before the panel list) that reads:

> **All parameters →** `/parameters`

This gives users who want the full list a direct path, and
parameters → `/parameters` is consistent with every other
"see all" pattern in the nav.

**PHASE 1 TESTS:**

Positive: the "All Parameters" link is `toBeVisible()` in the
mega menu; clicking it navigates to `/parameters`.

Negative — critical: the submenu does not close when the cursor
moves from the trigger toward it in a straight line (assert with
Playwright's `mouse.move()` along the hover path); the delay does
not exceed 300ms (a slow menu is worse than a closing one).

Edge: the "All Parameters" link renders at both viewports; the
link does not appear twice; keyboard navigation still works;
`page.reload()` preserves the nav state correctly.

Gate: 3-part standard + mobile-density. Commit: "fix: nav dropdown
sensitivity and All Parameters link".

---

## PHASE 2 — COPY FIXES

**2.1 Search placeholder.** Change from "Search tests, HB, sugar"
to "Search parameters — try haemoglobin, HbA1c, cholesterol".

**2.2 "Email me reminders" consent label.** Confirm it renders
correctly on the signup consent screen and in Settings. If it
still says "Email me my results" anywhere, fix it.

**2.3 Welcome email copy.** The OVERNIGHT session wired the new
copy. Confirm it is the live template by checking the template
file — not by sending a real email. Paste the subject line and
the opening two lines of the current live template.

**PHASE 2 TESTS:**

Positive: the search placeholder contains "parameters" and an
example; the consent label says "reminders"; the welcome email
template has the correct subject and opening.

Negative: "Search tests" does not appear anywhere; "Email me my
results" does not appear on the signup form or in Settings (assert
by grep on the rendered HTML and on `locales/en.json`); the old
welcome email subject "You're in" does not appear in the template.

Gate: 3-part standard. Commit: "fix: search placeholder, consent
label and welcome email copy confirmed".

---

## PHASE 3 — THE 103 E2E SPEC SWEEP

**3.1 The root cause** (recorded as lesson 95): the REGRESSIONS
session added a middleware consent gate. Every authenticated spec
that was written before it now gets bounced to `/consent` instead
of the dashboard, because the test fixture user has no consent
record.

**The fix:** every spec that authenticates a user must also seed
a consent record for that user before navigating. The consent
record shape is in `user_consents` — read it from a passing spec
(the ones written after REGRESSIONS already do this correctly).

**3.2 Find all failing specs:**
```bash
npm run test:e2e 2>&1 | grep "●" | grep -v "passing\|pending" \
  | head -50
```

**3.3 For each failing spec:**
- Read it
- Find where it authenticates
- Add a consent-seeding step immediately after authentication,
  before any navigation
- Re-run that spec alone to confirm it passes
- Move to the next

**3.4 Do not change any assertion.** The fix is adding consent
seeding — never weakening what the spec checks.

**3.5 If a spec fails for a reason other than the consent gate**,
log it in `PROJECT_CONTEXT.md` as a separate Open Item and move
on. The consent sweep is the target.

**PHASE 3 TESTS:** after the sweep:
```bash
npm run test:e2e 2>&1 | tail -5
```
The failing count should drop from 103 to the 4 documented
live-DB baseline failures. Paste the final count.

Gate: `npm run test:e2e` green (only the 4 documented baseline
failures remaining). Commit per batch of 10 specs fixed:
"test: seed consent in [spec-name] e2e specs".

---

## PHASE 4 — PART A VERIFICATION AND DEPLOY

**4.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**4.2** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**4.3** Live checks:
```bash
for p in / /parameters /pricing /compare; do
  printf "%-16s " "$p"
  curl -o /dev/null -sw "%{http_code}\n" "https://readmyreport.com$p"
done
```

Commit: "bigbatch: Part A complete and deployed".

**Do not start PART B until this deploy succeeds.**

---

# PART B — PHASES 5–9

**Start only after Phase 4 deploys successfully.**

---

## PHASE 5 — THE GEMINI GENERATION SCRIPT

**5.1** Write `scripts/generate-food-pages.ts` — the generation
script. It must:

```typescript
// scripts/generate-food-pages.ts
import { GoogleGenerativeAI } from '@google/generative-ai';

// Try both key names
const apiKey = process.env.GEMINI_API_KEY ||
               process.env.VITE_GEMINI_API_KEY;
if (!apiKey) throw new Error('No Gemini API key found');

const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({
  model: 'gemini-1.5-flash',
  systemInstruction: SYSTEM_PROMPT, // see G7
});
```

**5.2 The food list** — read from PROJECT_CONTEXT decision 187.
Process in the priority order defined above (Tier 1 first).

**5.3 For each food:**
1. Build the prompt with the food name, its nutrient profile,
   and the hub(s) it belongs to
2. Call Gemini with the template
3. Validate the output (G5)
4. If validation passes: write to `content/foods/[slug].ts`
   in the existing content type format
5. If validation fails: log to `/tmp/generation-failures.log`
   and continue

**5.4 Rate limiting.** Add a 2-second delay between calls to
avoid hitting Gemini's rate limit. At 2 seconds per food, 50
foods takes under 2 minutes.

**5.5 Dry run first:**
```bash
DRY_RUN=true npx tsx scripts/generate-food-pages.ts
```
Paste the output showing which foods would be generated and
which hub each maps to. Confirm the mapping is correct before
generating anything.

**5.6 Then generate:**
```bash
npx tsx scripts/generate-food-pages.ts
```

**5.7** After generation, run `verify:content` to catch any
validation-bypassing content:
```bash
npm run verify:content
```
Any failures mean a generated page has a violation. Fix the
generation script or the specific page — do not weaken the
verifier.

Gate: `verify:content` 0/0. Commit: "feat: food generation script
and dry-run output".

---

## PHASE 6 — INDIVIDUAL FOOD PAGES (50 FOODS)

**6.1** Generate all 50 foods in priority order. Run the script
and paste:
- How many succeeded
- How many failed validation (check `/tmp/generation-failures.log`)
- The total API cost estimate (Gemini Flash logs token counts)

**6.2** For each failed food, either:
- Fix the generation script and regenerate it, or
- Write it manually if the failure is content-specific

**6.3** Every food page must:
- Return 200
- Have a unique title and meta description
- Pass `verify:seo` and `verify:content`
- Link to at least one hub and one parameter page
- Appear in the sitemap

**6.4** The `/foods` index page must list all 50 foods, not just
the five hubs. Update it.

**PHASE 6 TESTS** (`tests/food-pages.test.ts`):

Positive: all 50 pages return 200; each has a unique title; each
links to its hub; the `/foods` index lists all 55 pages (5 hubs +
50 foods).

Negative — critical: no page contains a health claim (assert the
banned phrase list against every generated file); no page contains
an uncited figure (assert every number has a bracketed citation
nearby); no page uses "widely considered".

Edge: a food in multiple hubs links to all of them; the `/foods`
index renders at 390px without horizontal scroll; a food page with
no image renders correctly.

Gate: `verify:content` 0/0 + `verify:seo` 100%. Commit per tier:
"content: food pages tier [N] — [list of foods]".

---

## PHASE 7 — FOOD SECTIONS ON PARAMETER PAGES

**7.1** The five parameters matching the hubs already have food
sections (from the FOODS session). The remaining ~145 parameter
pages need them.

**7.2 Use Gemini for this too.** The section is short — three to
five foods with their values and a link to the hub. The script:

```typescript
// scripts/add-food-sections.ts
// For each parameter page without a food section:
// 1. Find which hub(s) relate to it (from the food map in
//    PROJECT_CONTEXT decision 187)
// 2. Generate a 3-5 food summary with citations
// 3. Add it to the parameter's fact file
// 4. Validate — no health claims, every figure cited
```

**7.3 Priority order for parameter pages:**
- Parameters matching the five existing hubs first (iron/haem,
  B12, vitamin D, calcium, magnesium) — check they're complete
- Then by search volume of the parameter — high-traffic parameters
  first
- Parameters with no matching hub get no food section (E3 — do not
  invent a connection)

**7.4 The section must be visually prominent** (from OVERNIGHT —
a bordered card or tinted background using the botanical accent).

**7.5** Not every parameter has a food connection. Uric acid, for
example, has foods to avoid (high-purine foods) rather than foods
to eat. State the food connection honestly:
- "Foods that provide [nutrient]" for deficiency-related parameters
- "Foods to be mindful of" for parameters affected by diet

**PHASE 7 TESTS:**

Positive: every parameter page with a food connection has the
section; the section links to the relevant hub; each figure is
cited.

Negative — critical: no parameter page has an invented food
connection (assert the connection is in the food map before adding
it); no section tells the user what to eat; no health claim.

Edge: a parameter with foods to avoid rather than foods to eat
is handled correctly; the section renders at 390px; a parameter
page with an existing long body still renders within density budget.

Gate: `verify:content` 0/0 + mobile-density. Commit per batch:
"content: food sections on [panel] parameter pages".

---

## PHASE 8 — DOWNSTREAM SWEEP

**8.1** `site-coverage` — all 50 new food pages in the sitemap,
no orphans.

**8.2** `verify:seo` — 100%. Every new page has a unique title
and meta description.

**8.3** The `/foods` hub pages still link correctly — the new food
pages link back to their hubs.

**8.4** The nav Health Library / Explore dropdown — if food pages
are listed there, confirm the list is updated.

**8.5** Mobile density budgets on parameter pages with new food
sections.

**8.6** The generation failures log — paste its contents. Any food
that failed generation needs a decision: manual write or leave for
later.

Gate: full regression + `site-coverage` 0 orphans. Commit:
"bigbatch: downstream sweep".

---

## PHASE 9 — VERIFICATION AND DEPLOY

**9.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**9.2 Regression matrix:**

| Area | Check | Result |
|---|---|---|
| Nav | Dropdown stays open on hover path | |
| Nav | All Parameters link present | |
| E2E | Failing count at 4 (only live-DB baseline) | |
| Copy | Search placeholder says "parameters" | |
| Copy | Consent label says "reminders" | |
| Food pages | 50 pages live, all 200 | |
| Food pages | No health claim on any page | |
| Food pages | No uncited figure | |
| Food pages | All link to hubs | |
| Parameter sections | All cited and visible | |
| Sitemap | 55 food URLs (5 hubs + 50 foods) | |
| verify:content | 0/0 | |
| verify:seo | 100% | |
| verify:pii | 22/22 + canary | |

**9.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**9.4** Update `PROJECT_CONTEXT.md`: the generation script approach
and its validation rules, the Gemini key usage, which foods were
generated and which failed, and new lessons.

**9.5** Write `BIGBATCH_REPORT.md` with the matrix, generation
statistics, failure log contents, and API cost. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not start PART B before PART A deploys
- Must not publish a food page that fails validation
- Must not invent a food-parameter connection not in the map
- Must not make a health claim on any food or parameter page
- Must not use "widely considered" anywhere
- Must not use an uncited nutritional figure
- Must not weaken any e2e assertion during the consent sweep
- Must not change an expected value to match wrong output
- Must not edit any frozen file
- Must not leave the generation failures log unread
- Must not leave Meera unaware of food pages — after food pages
  are built, Meera's context builder must include the food hub
  slug for each parameter so she can link to them
