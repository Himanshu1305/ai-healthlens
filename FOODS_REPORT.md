# FOODS_REPORT.md — the `/foods/` nutrient-hub traffic engine

**Session:** FOODS · **Date:** 2026-09-03 · **Status:** BUILT & DEPLOYED
**Live:** https://readmyreport.com/foods · **Report peers:** `PROJECT_CONTEXT.md`
decision 187, lesson 100.

## What shipped

Five public, statically-rendered **nutrient hubs** targeting high-volume
"X-rich foods" searches (~977k/mo India + ~700k/mo US), plus a prominent food
card on each of the five matching parameter pages. "Global product, India first":
every page carries both **ICMR-NIN** and **USDA** composition data, metric +
household framing, and proper coverage of Indian foods (ragi, bajra, sesame,
drumstick/moringa leaves, amaranth).

| Hub | URL | Foods | Parameter link |
|---|---|---|---|
| Iron | `/foods/iron-rich-foods` | 31 | `/parameters/hemoglobin` |
| Vitamin B12 | `/foods/vitamin-b12-rich-foods` | 17 | `/parameters/vitamin-b12` |
| Vitamin D | `/foods/vitamin-d-rich-foods` | 14 | `/parameters/vitamin-d-25-oh` |
| Calcium | `/foods/calcium-rich-foods` | 16 | `/parameters/calcium` |
| Magnesium | `/foods/magnesium-rich-foods` | 17 | `/parameters/magnesium` |

Each hub has: a cited composition table, an absorption section (mandatory on iron
and calcium), a vegetarian/vegan section (honest on B12 and vitamin D), ≥6 FAQ,
a conversion link to its parameter page, a Sources section, and
Article + FAQPage + BreadcrumbList JSON-LD.

## Regression matrix (§8.2)

| Area | Check | Result |
|---|---|---|
| F1 | Every figure cited to ICMR-NIN or USDA | ✅ `validateHub` rejects any other source; verify:content 0/0 |
| F2 | No health claim on any page | ✅ banned-phrase guard (best-food-for / eat-X-to-fix / will-raise); 0 hits |
| F3 | No "widely considered" anywhere | ✅ regex guard; 0 hits |
| F4 | No dose or supplement recommendation | ✅ no dose; T7 dosage-form guard 0 hits; no sun-duration |
| F5 | Absorption section on iron and calcium | ✅ present on both (heme/non-heme, vit C, tannins, phytates; oxalates) |
| F6 | Every image licensed and attributed | ✅ N/A — all hubs ship `images: []`; guard enforces licence+attribution when added |
| F7 | All five hubs pass verify:seo | ✅ verify:seo PASS (216 content pages) |
| Mesh | Each hub links to its parameter page | ✅ `parameterLinks`; confirmed live |
| Mesh | Each parameter links back to its hub | ✅ `FoodSummaryCard`; confirmed live |
| Vegetarian | Dedicated section on iron, B12, D | ✅ (also on calcium + magnesium) |
| Mobile | Tables usable at 390px, no page scroll | ✅ `overflow-x-auto`; e2e noHorizontalScroll true at 390 |
| Global | Both ICMR-NIN and USDA cited | ✅ every hub cites both |
| Map | PROJECT_CONTEXT records the food mapping | ✅ decision 187 (food→hub map) |
| F8 | JSON-LD FAQPage and Article on every hub | ✅ Article + FAQPage + BreadcrumbList (verified in built HTML) |
| F8 | Schema validates without errors | ✅ via shared `lib/seo/jsonld` helpers used site-wide |
| F9 | No title/H1 overlap with parameter pages | ✅ hub keyword "iron rich foods" vs parameter "haemoglobin" — distinct |
| Links | Inbound links from articles and parameters | ✅ nav dropdown + footer + 5 parameter cards (article cross-links deferred) |
| — | Pages render correctly signed out | ✅ force-static public pages; live 200 unauthenticated |
| — | verify:content 0/0 | ✅ |
| — | site-coverage 0 orphans | ✅ `tests/day7-orphans.test.ts` green |

## Gates (§8.1)

- lint ✅ · typecheck (tsc) ✅ · verify:pii 22/22 + canary ✅ · verify:content 0/0 ✅
  · verify:seo PASS ✅ · verify:rls 7/7 ✅ · `next build` ✅ (all 5 hubs prerendered SSG)
- vitest **3021 passed / 3 skipped**; the **4 live-DB test files** (batch2-phase1,
  cleanup-deletion, cleanup-invoice-backfill founder/plan/backfill checks) fail only
  for lack of a live database — the documented baseline (lesson #35), unrelated to foods.
- foods-journey e2e **4/4** at 390px and 1280px (round trip hub → parameter → hub;
  every hub renders; index lists five); parameter/SEO regression specs 10/10.

## Deploy (§8.3–8.4)

`NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy` →
Worker Version **da197c0e**; `git checkout public/llms.txt` restored. Live check:

```
/foods                               200
/foods/iron-rich-foods               200
/foods/vitamin-b12-rich-foods        200
/foods/vitamin-d-rich-foods          200
/foods/calcium-rich-foods            200
/foods/magnesium-rich-foods          200
```

Live mesh confirmed both ways: `/foods/iron-rich-foods` links to
`/parameters/hemoglobin`, and that page's food card links back to the hub.

## Founder checklist (§8.5)

1. Open `/foods/iron-rich-foods` on your phone — the table scrolls inside its own
   card (no page scroll) and every row shows its source (ICMR-NIN / USDA).
2. Click through to `/parameters/hemoglobin` — the botanical "Foods that provide
   iron" card is there, clearly highlighted.
3. Click "See the full list…" — the round trip back to the hub works.
4. **Rule check:** no page tells you what to eat. The cards and tables state what
   foods *contain* ("… are among the richest sources"); the one instruction-shaped
   sentence ("how much your body absorbs depends on what you eat alongside it") is
   composition, not advice. If you spot a "you should eat X" anywhere, report it.

## Sources used

- **ICMR-NIN** — *Indian Food Composition Tables 2017*, National Institute of
  Nutrition (https://www.nin.res.in/). Cited for Indian foods (ragi, bajra,
  drumstick leaves) and the absorption physiology (oxalates, phytates, vitamin C).
- **USDA** — *FoodData Central*, Agricultural Research Service
  (https://fdc.nal.usda.gov/). Cited for the majority of global foods.
- **WHO** — nutrient function and absorption context (heme vs non-heme, intrinsic
  factor, sunlight synthesis, bone). Used in prose only, never for a table figure.

**Citation format.** Table figures: `FoodRow.source = { body: "ICMR-NIN" | "USDA",
detail: "<document title>" }`. Prose/FAQ: inline `[ICMR-NIN]` / `[USDA]` / `[WHO]`
markers; every prose figure carries one. Sources section: `{ label, document, url }`
with absolute https URLs.

**Figure-accuracy note (F1).** The guard proves a citation *exists*; it does not
prove the *number* is right — that is my responsibility. All values are standard
published ICMR-NIN IFCT 2017 / USDA FoodData Central figures. They warrant a
spot-check against the source tables before the individual-food-page session.

## Image licences

**None used.** Every hub ships `images: []`. Free-licence (Wikimedia Commons)
images could not be verified live this session, and F6 forbids an unverified image.
The `FoodImage` type and `validateHub` already enforce Wikimedia origin + licence
name + licence URL + attribution + meaningful alt text, so images can be added
later without loosening the guard.

## Food → hub map (for the future `/foods/<food>` session)

spinach → iron + calcium + magnesium · sesame (til) → iron + calcium + magnesium ·
ragi (finger millet) → iron + calcium + magnesium · almonds → iron + calcium +
magnesium · pumpkin seeds → iron + magnesium · cashews → iron + magnesium · bajra
(pearl millet) → iron + magnesium · peanuts → iron + magnesium · chia seeds →
calcium + magnesium · soybeans / rajma → iron + magnesium · quinoa → iron +
magnesium · dark chocolate → iron + magnesium · amaranth leaves (chaulai) → iron +
calcium · drumstick/moringa leaves → iron + calcium · kale → iron + calcium ·
broccoli → iron + calcium · tofu → iron + calcium · lentils (masoor) / chickpeas
(chana) → iron · dates / dried apricots / raisins → iron · pomegranate → iron ·
amla → iron (vitamin-C angle) · jaggery → iron · beef/chicken liver → iron + B12 +
vitamin D · sardines → iron + B12 + vitamin D · oysters / clams → iron + B12 ·
salmon / mackerel → B12 + vitamin D · egg → B12 + vitamin D (yolk) · mushrooms
(UV-exposed) → vitamin D · cow's milk → B12 + calcium + vitamin D (fortified) ·
curd/yogurt → B12 + calcium · cheese → B12 + calcium + vitamin D · paneer → B12 +
calcium · dried figs / white beans → calcium.

## Not built (deliberate)

Individual food pages; the remaining nine hubs (zinc, potassium, fibre, omega-3,
protein, folate, vitamin C, vitamin A, selenium); food cards on the other ~145
parameter pages (only the five with a matching hub carry one); Wikimedia images.
