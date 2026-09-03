# ReadMyReport — Nutrient Hub Pages: The Traffic Engine

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–8
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

Keyword research against live Google Keyword Planner data found a
large, uncontested opportunity at the intersection of nutrients and
lab parameters — exactly where ReadMyReport already has authority.

**India (all LOW competition):**

| Query cluster | Monthly searches |
|---|---:|
| iron rich foods | 246,000 |
| vitamin b12 rich foods | 201,000 |
| vitamin d rich foods | 200,000 |
| calcium rich foods | 165,000 |
| magnesium rich foods | 165,000 |

**United States (Medium competition — higher volume, harder):**

| Query | Monthly searches | Competition |
|---|---:|---|
| iron rich foods | 450,000 | Medium |
| magnesium rich foods | 90,500 | Medium |
| calcium rich foods | 74,000 | Medium |
| iron rich foods for anemia | 60,500 | Medium |

**Roughly 977,000 monthly Indian searches and ~700,000 US across
five nutrients.** India is where the low competition is; the same
pages serve both markets.

**The vegetarian angle is a major sub-opportunity.** "vitamin d rich
foods vegetarian" and "protein rich foods vegetarian" each show
40,000+ on their own. In India this is not a niche — it is the
default.

---

## 🌍 GLOBAL PRODUCT, INDIA FIRST

The founder's instruction: *"we are building a global product from
India. It's not an India-specific product. India-first at the start,
but the vision is global."*

**What that means for these pages:**
- **Both data sources on every page** — ICMR-NIN Indian Food
  Composition Tables **and** USDA FoodData Central
- Metric units primary, common household measures alongside
  (per 100g, and "one medium banana")
- Indian foods covered properly — amla, ragi, jaggery, drumstick,
  jamun, methi — because no global site does this well
- **No framing that only makes sense in India.** A reader in London
  or Dubai must find the page useful.

---

## WHAT THIS SESSION BUILDS

**Five nutrient hub pages** at `/foods/`:

```
/foods/iron-rich-foods
/foods/vitamin-b12-rich-foods
/foods/vitamin-d-rich-foods
/foods/calcium-rich-foods
/foods/magnesium-rich-foods
```

**Plus a food section on the five matching parameter pages:**
`/parameters/hemoglobin`, `/parameters/vitamin-b12`,
`/parameters/vitamin-d`, `/parameters/calcium`,
`/parameters/magnesium`

The interlinking only works if both ends exist, which is why they
are in the same session.

**URL structure decided:** `/foods/` for both hubs and (later)
individual foods. The hub URL matches the search query exactly,
which matters more than taxonomic tidiness.

---

## ⛔ ABSOLUTE RULES

**F1. EVERY NUTRITIONAL FIGURE IS CITED.** Per-100g values come from
ICMR-NIN Indian Food Composition Tables or USDA FoodData Central.
**Never estimate. Never round from memory. Never publish a number
you cannot attribute.**

**F2. NO HEALTH CLAIMS — COMPOSITION AND FUNCTION ONLY.**

Permitted: *"100g of spinach contains 2.7mg of iron [ICMR-NIN].
Iron is required to make haemoglobin [WHO]."*

Forbidden: *"Eat spinach to fix low haemoglobin."* *"Pomegranate is
the best fruit for anaemia."* *"This will raise your iron levels."*

**State what is in the food and what the nutrient does. Let the
reader connect them.** That is both more honest and more persuasive.

**F3. NO "WIDELY CONSIDERED".** The founder initially suggested this
hedge for uncited claims. It was rejected in discussion and stays
rejected. A hedge is not a citation and protects nobody. If a claim
cannot be cited, it does not go on the page.

**F4. NO DIAGNOSIS, NO MEDICATION, NO DOSING.** The existing truth
rules apply in full. No page tells anyone they are deficient, and no
page recommends a supplement dose.

**F5. ABSORPTION AND BIOAVAILABILITY MUST BE STATED WHERE CITABLE.**
This is what makes these pages better than a listicle. Non-heme iron
from plants absorbs far less efficiently than heme iron from animal
sources; vitamin C improves non-heme absorption; phytates in whole
grains inhibit it [ICMR-NIN, WHO]. **A page that lists iron content
without explaining absorption is misleading by omission.**

**F6. IMAGES FROM WIKIMEDIA COMMONS ONLY**, CC-licensed, with
attribution rendered on the page. Meaningful `alt` text describing
the food, not "image of spinach". If a suitable free image cannot be
found for a food, **omit the image** rather than using something
unlicensed.

**F7. EVERY PAGE IS A FULL SEO/AEO/GEO ASSET.** All 26 SEO rules:
unique title under 60 characters, meta description under 155, one
H1, logical H2/H3 hierarchy, canonical, OG tags, internal links in
and out, no orphan.

**F8. STRUCTURED DATA IS MANDATORY — THIS IS THE AEO LAYER.**

AI engines cite pages they can parse. Every hub emits JSON-LD:

- **`FAQPage`** — every FAQ pair, marked up. This is what surfaces
  as an AI answer and as a Google rich result.
- **`Article`** with `author` (ReadMyReport), `publisher`,
  `datePublished`, `dateModified`
- **`Table` or `Dataset`** semantics on the composition table where
  it validates — an AI engine that can read the table as structured
  data will cite the numbers directly
- **`BreadcrumbList`** — Home → Foods → Iron-rich foods

**Validate every page against Google's Rich Results Test rules
before publishing.** A malformed schema is worse than none — it can
suppress the rich result entirely. State how validation was done.

**F9. NO KEYWORD CANNIBALISATION.** The hub and its parameter page
must not compete for the same query. The hub targets *"iron rich
foods"*; the parameter page targets *"haemoglobin normal range"* and
*"what does low haemoglobin mean"*. **Check the existing parameter
page's title and H1 before writing the hub** — if they overlap,
adjust the hub, not the parameter page, which is already indexed.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, S1–S8, the Content V2 citation standard,
the design system, and all lessons. Then read `OVERNIGHT_REPORT.md`
and `RANGES_REPORT.md`. Then read:
`content/parameters/types.ts` and `data.ts`,
`content/parameters/facts/` — the structure of an existing fact file,
`content/parameters/panels.ts`, `lib/publish.ts`,
`scripts/verify-content.ts` — **the citation rules are enforced
here**, `scripts/verify-seo.ts`, `app/parameters/[slug]/page.tsx`,
`app/sitemap.ts`, `components/ParameterCard.tsx`, `locales/en.json`,
`app/globals.css`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the real
root cause, fix the cause, rerun that gate. After five genuine
attempts on one failure, log it in `PROJECT_CONTEXT.md` Open items and
continue. Do not abandon before five; do not spend more than five.
**Never delete a failing test. Never weaken an assertion. Never skip a
test.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts`. `verify:pii` stays 22/22 + canary.

**Tailwind v4** — tokens in `app/globals.css`. Never create
`tailwind.config.ts`.

**Design system:** botanical-green `#0F6E56`, paper background, ink
text, Fraunces headings, Source Sans 3 body, **Inter banned**, red
only for critical medical values, mobile-first, 44px touch targets,
no horizontal scroll at 390px.

---

## 📄 THE HUB PAGE TEMPLATE

Every hub follows this structure. **Adapt the content, keep the
shape.**

**H1:** `Iron-rich foods: what they contain and why iron matters`

**Opening (2–3 sentences, no fluff):**
> Iron is needed to make haemoglobin, the protein in red blood cells
> that carries oxygen around your body [WHO]. This page lists foods by
> their iron content, using published composition data — and explains
> why how much iron a food contains is only half the story.

**H2: How much iron is in common foods**

The main table. **Sortable if practical, static if not.** Columns:
Food · Iron per 100g · Type (heme/non-heme) · Source

Cover **at least 25 foods**, mixing Indian and global:
- Indian: spinach, amaranth leaves, drumstick leaves, ragi, jaggery,
  dates, sesame, bajra, poha, rajma, chana, moong, amla, pomegranate
- Global: red meat, liver, oysters, lentils, tofu, quinoa, pumpkin
  seeds, cashews, broccoli, kale, fortified cereals
- **Every figure cited to ICMR-NIN or USDA.**

**H2: Vegetarian and vegan sources** — a dedicated section (this is
40,000+ searches on its own in India). List plant sources, and
**state plainly** that non-heme iron absorbs less efficiently
[ICMR-NIN].

**H2: What affects how much iron your body absorbs** (F5)
- Vitamin C improves non-heme absorption [ICMR-NIN]
- Tea and coffee tannins inhibit it [WHO]
- Phytates in whole grains and legumes inhibit it [ICMR-NIN]
- Calcium competes with iron for absorption [USDA]

**This section is the reason to read this page instead of a
listicle.**

**H2: Iron and your blood test**
> Iron status shows up in several tests — haemoglobin, serum ferritin,
> serum iron and transferrin saturation. If you have a lab report,
> ReadMyReport explains what each of these means for you.
>
> → [Understand your haemoglobin result](/parameters/hemoglobin)
> → [Upload your report](/upload)

**This is the conversion section. Every hub needs one.**

**H2: Frequently asked questions** — minimum 6 pairs, targeting the
real long-tail queries from the research:
- Which foods have the most iron?
- What are the best vegetarian sources of iron?
- Does drinking tea affect iron absorption?
- How much iron does an adult need per day? [ICMR-NIN RDA]
- Can you get too much iron from food?
- Which fruits contain iron?

**H2: Sources** — full document titles and URLs, verified.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence applies in full.**

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

### Journey spec — mandatory

**`e2e/foods-journey.spec.ts`** at 390×844 **and** 1280×800 —
pageerror and console-error listener bound from step 1:

*Part 1 — the mesh works both ways:*
1. Navigate to `/foods/iron-rich-foods` **by clicking** from the
   Health Library or nav — not `goto`
2. **Assert the H1 is `toBeVisible()`** and contains "Iron"
3. **Assert the composition table is `toBeVisible()`** with
   `toHaveCount()` of at least 25 rows
4. **Iterate every table row with `.all()`** — assert each has a food
   name, a value, and a visible source attribution
5. Assert the absorption section is `toBeVisible()` (F5)
6. Assert the vegetarian section is `toBeVisible()`
7. **Click through to `/parameters/hemoglobin`** — assert it loads
8. **Assert the parameter page has a food section** linking back to
   `/foods/iron-rich-foods`
9. **Click back to the hub** — assert the round trip works
10. `page.reload()` — assert the page still renders

*Part 2 — all five hubs:*
11. **Iterate all five hub URLs** and assert each returns 200, has a
    unique H1, a unique title, and a meta description under 155
    characters
12. Assert each hub links to at least one parameter page
13. Assert each parameter page links back to its hub

*Part 3 — images, schema and mobile:*
14. **Iterate every image with `.all()`** — assert each has non-empty
    `alt` text and a visible attribution
15. **Assert the JSON-LD script tag is present** and parses as valid
    JSON, containing `FAQPage` and `Article` types (F8)
16. At 390px, assert **no horizontal scroll** — the composition table
    must scroll within its container or reflow to cards
17. **Assert the page renders identically signed out** — these are
    public marketing pages, nothing is gated
18. Zero console errors and **zero pageerrors**

**Part 3 — verifiers every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7,
full vitest, `site-coverage` 0 orphans, `mobile-density` in budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, RANGES commits present. **If a session is running, STOP.**

---

## 🔄 ROLLBACK

```bash
git tag pre-foods && git push origin pre-foods
```
Revert:
```bash
git reset --hard pre-foods
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** after five genuine attempts: `verify:content`
above 0; any uncited nutritional figure; any health claim; an image
without a verified licence.

---

## PHASE 0 — PRE-FLIGHT AND DATA SOURCING

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read. **Read `scripts/verify-content.ts`
carefully** — it enforces the citation rules these pages must pass.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```

**0.4 Source the composition data before writing anything.**

Locate and verify:
- **ICMR-NIN Indian Food Composition Tables** — the primary source
  for Indian foods
- **USDA FoodData Central** — for global foods and cross-checking

**Paste the exact source you will cite** — document title, edition
or year, and a resolvable URL. **If a figure cannot be traced to one
of these, the food does not go in the table** (F1).

**0.5** Decide the content model. These pages are not parameters —
they need their own type. State whether you are:
- extending `content/parameters/` with a new content type, or
- creating `content/foods/` with its own type and verifier rules

**Recommend one and state why.** `verify:content` must cover the new
type either way.

**0.6** Tag: `git tag pre-foods && git push origin pre-foods`

Commit: "foods: pre-flight and data sourcing".

---

## PHASE 1 — CONTENT MODEL AND ROUTE

**1.1** Build the content type for a nutrient hub. Fields at minimum:
slug, nutrient name, H1, title, meta description, opening, the
composition table (food, value, unit, type, source), the absorption
section, the vegetarian section, the parameter link, FAQ pairs,
sources, images with licence and attribution.

**1.2** Create `app/foods/[slug]/page.tsx` with full SEO treatment
(F7).

**1.3** Add `/foods` as an index page listing all hubs.

**1.4** Add to the sitemap. Add to the nav under Health Library or
Learn — state where and why.

**1.4b Link inward from existing content.** A new page with no
inbound internal links ranks slowly. Find and add contextual links
from:
- The five matching parameter pages (Phase 6)
- Any existing article that mentions the nutrient — run
  `grep -rln "iron\|vitamin d\|calcium\|magnesium\|b12"
  content/articles/` and add a contextual link where it reads
  naturally
- The `/learn` index and the Health Library

**Do not stuff links.** One contextual link per page, placed where a
reader would actually want it.

**1.5** Extend `verify:content` to enforce the new type: every
numeric figure must have a source; no banned health-claim phrase;
minimum 6 FAQ pairs; every image has alt text and attribution.

**PHASE 1 TESTS** (`tests/foods-model.test.ts`):

Positive: the content type validates a complete hub; the route
renders; `/foods` lists all hubs; the sitemap includes them.

Negative — critical: **a hub with an uncited figure fails
`verify:content`** (assert directly — this is the guard that keeps
F1 enforceable); a hub with a banned health-claim phrase fails; a
hub with fewer than 6 FAQs fails; an image without attribution fails.

Edge: a hub with no image renders correctly; a very long food name
does not break the table at 390px.

Gate: 3-part standard. Commit: "feat: nutrient hub content model,
route and verifier rules".

---

## PHASE 2 — IRON (246,000/mo — the largest)

**2.1** Write `/foods/iron-rich-foods` to the template.

**2.2** Minimum 25 foods, mixing Indian and global, every figure
cited (F1).

**2.3** The absorption section is mandatory and substantial (F5) —
heme vs non-heme, vitamin C, tea and coffee, phytates, calcium
competition. All cited.

**2.4** Link to `/parameters/hemoglobin` and, if pages exist, ferritin
and serum iron.

**2.5** Wikimedia images with attribution (F6).

**PHASE 2 TESTS:**

Positive: the page renders; 25+ foods in the table; every figure has
a source; the absorption section is present; it links to the
haemoglobin parameter page.

Negative — critical: no health claim (assert against the banned
phrase list); no uncited figure; no "widely considered" (F3); the
page does not tell anyone they are deficient.

Edge: the table scrolls or reflows at 390px without horizontal page
scroll; a food with no image renders cleanly.

Gate: 3-part standard + `verify:content` 0/0 + `verify:seo` 100%.
Commit: "content: iron-rich foods hub".

---

## PHASE 3 — VITAMIN B12 (201,000/mo)

**3.1** Write `/foods/vitamin-b12-rich-foods`.

**3.2 This page needs an honest vegetarian section.** B12 occurs
naturally almost only in animal foods [ICMR-NIN, USDA]. Fortified
foods and supplements are the main plant-based routes. **State this
plainly** — a page that pretends otherwise is misinforming a large
Indian vegetarian audience.

**Note the boundary:** stating that fortified foods exist is
composition. Recommending a supplement dose is not (F4).

**3.3** Link to `/parameters/vitamin-b12`.

**PHASE 3 TESTS:**

Positive: the page renders; animal and fortified sources listed with
citations; the vegetarian limitation is stated.

Negative — critical: no supplement dose recommended (F4); no claim
that a plant food is a good natural B12 source unless cited; no
health claim.

Edge: the page is useful to a vegetarian reader without being
alarming; renders at 390px.

Gate: 3-part standard + `verify:content` 0/0. Commit: "content:
vitamin B12 rich foods hub".

---

## PHASE 4 — VITAMIN D (200,000/mo)

**4.1** Write `/foods/vitamin-d-rich-foods`.

**4.2** **The vegetarian sub-query is 40,000+/month on its own** —
give it a full section. UV-exposed mushrooms, fortified milk and
cereals, egg yolk [ICMR-NIN, USDA].

**4.3** Sunlight is the main source for most people and this is
citable [WHO, ICMR-NIN]. **State it as fact, not advice** — "the body
makes vitamin D from sunlight exposure" not "get 20 minutes of sun
daily."

**4.4** Link to `/parameters/vitamin-d`.

**PHASE 4 TESTS:**

Positive: food sources listed and cited; the vegetarian section is
substantial; sunlight is explained as a source.

Negative — critical: no sun-exposure recommendation with a duration
(that is advice, not composition); no supplement dose; no health
claim.

Edge: renders at 390px; useful to a reader in a low-sunlight country.

Gate: 3-part standard + `verify:content` 0/0. Commit: "content:
vitamin D rich foods hub".

---

## PHASE 5 — CALCIUM AND MAGNESIUM (165,000/mo each)

**5.1** Write `/foods/calcium-rich-foods` and
`/foods/magnesium-rich-foods`.

**5.2 Calcium** — dairy, ragi, sesame, amaranth leaves, drumstick
leaves, almonds, tofu, fortified foods. **The absorption section
matters here too** — oxalates in spinach bind calcium and reduce
absorption [ICMR-NIN], which is exactly the kind of detail a listicle
misses.

**5.3 Magnesium** — nuts, seeds, whole grains, legumes, dark leafy
greens, dark chocolate.

**5.4** Link to `/parameters/calcium` and `/parameters/magnesium`.

**PHASE 5 TESTS:**

Positive: both pages render with cited tables; the calcium absorption
section is present.

Negative — critical: no health claim on either; no uncited figure;
no dose recommendation.

Edge: both render at 390px; both link correctly to their parameter
pages.

Gate: 3-part standard + `verify:content` 0/0. Commit: "content:
calcium and magnesium hubs".

---

## PHASE 6 — FOOD SECTIONS ON THE FIVE PARAMETER PAGES

**6.1** Add a food section to `/parameters/hemoglobin`,
`/parameters/vitamin-b12`, `/parameters/vitamin-d`,
`/parameters/calcium`, `/parameters/magnesium`.

**6.2 The section is a summary, not a duplicate.** Three to five
foods with their values, then a link to the hub:

> **Foods that provide iron**
> Spinach (2.7mg per 100g), lentils (3.3mg), sesame seeds (14.6mg)
> and jaggery (11mg) are among the richest plant sources [ICMR-NIN].
> How much your body absorbs depends on what you eat alongside them.
>
> → [See the full list and what affects absorption](/foods/iron-rich-foods)

**6.3 The section must be visually prominent.** The founder's note:
*"this section should be clearly highlighted to get the users read
it."* Give it a distinct treatment — a bordered card or tinted
background using the botanical accent.

**6.4 The truth rules apply unchanged.** This section states what
foods contain. It does not tell a reader with low haemoglobin to eat
spinach.

**PHASE 6 TESTS:**

Positive: all five parameter pages show the food section; each links
to its hub; each figure is cited.

Negative — critical: the section does not tell the reader what to
eat (assert against the banned phrase list); no health claim; the
section does not appear on parameters without a matching hub.

Edge: the section renders at 390px; it does not push the page over
its density budget; a parameter page with an existing long body still
renders cleanly.

**PHASE 6 PLAYWRIGHT:** the journey spec Part 1 — the round trip from
hub to parameter and back.

Gate: 3-part standard + mobile-density. Commit: "feat: food sections
on the five matching parameter pages".

---

## PHASE 7 — RECORD THE MAP FOR THE NEXT SESSION

**7.1 This matters more than it looks.** Individual food pages
(`/foods/spinach`, `/foods/pomegranate`) are a later session. That
session must know where each food belongs without re-deriving it.

**Write the mapping into `PROJECT_CONTEXT.md`:**
- Which hubs exist and their URLs
- Which parameter each hub links to
- **The planned food list and which hub(s) each food belongs to** —
  spinach → iron + calcium + magnesium; pomegranate → iron;
  ragi → calcium + iron
- The content type and where the files live
- The citation sources and how they are formatted
- The `verify:content` rules that apply to this type

**7.2** Also record what was deliberately **not** built, so it is not
assumed missing: individual food pages, the remaining nine nutrient
hubs (zinc, potassium, fibre, omega-3, protein, folate, vitamin C,
vitamin A, selenium), and food sections on the other 145 parameter
pages.

Commit: "docs: record the food content map for future sessions".

---

## PHASE 8 — VERIFICATION AND DEPLOY

**8.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**8.2 Regression matrix:**

| Area | Check | Result |
|---|---|---|
| F1 | Every figure cited to ICMR-NIN or USDA | |
| F2 | No health claim on any page | |
| F3 | No "widely considered" anywhere | |
| F4 | No dose or supplement recommendation | |
| F5 | Absorption section on iron and calcium | |
| F6 | Every image licensed and attributed | |
| F7 | All five hubs pass verify:seo | |
| Mesh | Each hub links to its parameter page | |
| Mesh | Each parameter links back to its hub | |
| Vegetarian | Dedicated section on iron, B12, D | |
| Mobile | Tables usable at 390px, no page scroll | |
| Global | Both ICMR-NIN and USDA cited | |
| Map | PROJECT_CONTEXT records the food mapping | |
| F8 | JSON-LD FAQPage and Article on every hub | |
| F8 | Schema validates without errors | |
| F9 | No title/H1 overlap with parameter pages | |
| Links | Inbound links from articles and parameters | |
| — | Pages render correctly signed out | |
| — | verify:content 0/0 | |
| — | site-coverage 0 orphans | |

**8.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**8.4 Live verification:**
```bash
for p in /foods /foods/iron-rich-foods /foods/vitamin-b12-rich-foods \
         /foods/vitamin-d-rich-foods /foods/calcium-rich-foods \
         /foods/magnesium-rich-foods; do
  printf "%-36s " "$p"
  curl -o /dev/null -sw "%{http_code}\n" "https://readmyreport.com$p"
done
```
All 200.

**8.5 Founder checklist:**
1. Open `/foods/iron-rich-foods` — is the table readable on your
   phone, and does every figure show a source?
2. Click through to `/parameters/hemoglobin` — is the food section
   there and clearly visible?
3. Click back to the hub — does the round trip work?
4. Does any page tell you what to eat, rather than what foods
   contain? **If so, that is a rule violation — report it.**

**8.6** Update `PROJECT_CONTEXT.md` with the decisions, the content
model, the citation standard for this type, and new lessons.

**8.7** Write `FOODS_REPORT.md` with the matrix, the sources used,
the image licences, and the food-to-hub map. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not publish a nutritional figure without a citation
- Must not make a health claim — composition and function only
- Must not use "widely considered" or any similar hedge
- Must not recommend a supplement, a dose, or a duration of sun
- Must not use an image without a verified free licence
- Must not claim a plant food is a natural B12 source
- Must not build individual food pages — that is a later session
- Must not add food sections to parameters without a matching hub
- Must not edit any frozen file
- Must not leave the food-to-hub map unrecorded (Phase 7)
- Must not publish a page without valid JSON-LD structured data
- Must not let a hub compete with its parameter page for the same query
- Must not publish a hub with zero inbound internal links
