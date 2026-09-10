# ReadMyReport — Language Expansion: Spanish, Portuguese, Bengali, Arabic

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any failure, log it in PROJECT_CONTEXT.md and move on.
Do not ask for approval at any point.

---

## CONTEXT

ReadMyReport has 15 parameter pages in 5 Indian languages (hi, te,
kn, ml, ta). This session adds 4 more languages, each with 15
parameters, matching the existing languages exactly.

**The 15 parameters to build for each language** (same as Hindi):
hemoglobin, vitamin-d, hba1c, tsh, lipid-profile, uric-acid,
creatinine, vitamin-b12, calcium, platelet-count, esr, crp,
sgpt-alt, urea, thyroid-profile

**Languages to add:**
- Spanish (es) — Latin script, LTR
- Portuguese/Brazilian (pt) — Latin script, LTR
- Bengali (bn) — Bengali script, LTR
- Arabic (ar) — Arabic script, **RTL**

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
- `content/i18n/te.ts` — the Telugu file as the structural template
- `content/i18n/data.ts` — the aggregator
- `content/i18n/config.ts` — LANG_CONFIG and LANG_CODES
- `content/i18n/types.ts` — LangParameterPage type
- `app/te/parameters/[slug]/page.tsx` — the dynamic route template
- `app/languages/page.tsx` — the languages index page
- `content/hi/parameters.ts` — Hindi as the content reference

**FROZEN:** scrub.ts, flagging.ts, pii-strip.ts

**Commit per language:** one commit per language after all 15 pages
for that language are generated, verified and assembled.

---

## THE NATIVE WRITING SYSTEM PROMPT — USE VERBATIM

Pass this to Gemini for every page generation:

```
You are writing a health reference page in {LANGUAGE} for readers
who have just received a blood test report.

You are NOT translating an English page. You are writing a fresh
page for someone who searches and thinks in {LANGUAGE}.

You will be given: the parameter name, what it measures, its
reference ranges (ICMR-NIN / WHO / ADA / RSSDI / NCEP), and the
cited sources. Use these facts exactly. Do not invent numbers.

RULES:
- Write in natural, conversational {LANGUAGE} in {SCRIPT}.
  A reader must not be able to tell this was written by a machine.
- Keep medical test names in English (HbA1c, TSH, ESR, SGPT) —
  people search these in English even when the rest of the query
  is in {LANGUAGE}.
- Numbers and units stay in Latin digits (13.5, mg/dL).
  For Arabic: do NOT convert to Arabic-Indic numerals (٣.٥).
  Always use Western digits (3.5).
- Write FAQ questions the way a person would actually type them
  into Google in {LANGUAGE} — not translations of English FAQs.
- Every factual claim carries its citation.
- NO health claims. NO diagnosis. NO medication or dose.
- Never write the equivalent of "cures", "treats",
  "medicine for", "will fix", or "diagnose".
- Minimum 5 FAQs per page.
```

**Banned phrases per language:**
- Spanish: cura, trata, medicamento, diagnosticar, sanará
- Portuguese: cura, trata, medicamento, diagnosticar, vai curar
- Bengali: নিরাময় করে, ওষুধ, রোগ নির্ণয়, সুস্থ করবে
- Arabic: يشفي, علاج, دواء, تشخيص, سيشفيك

---

## ARCHITECTURE — HOW THE EXISTING LANGUAGES WORK

**Content files:** `content/i18n/[lang].ts` — exports
`[LANG]_PAGES` array and `[LANG]_LABELS` object.

**Routes:** `app/[lang]/parameters/[slug]/page.tsx` — uses
`getLangPage(lang, slug)` from `content/i18n/data.ts`.

**Aggregator:** `content/i18n/data.ts` — imports all language
arrays and labels, exports `langPagesAll`, `publishedLangPages`,
`getLangPage`, `allPublishedLangPages`.

**Config:** `content/i18n/config.ts` — `LANG_CONFIG` and
`LANG_CODES`.

**For each new language you must:**
1. Create `content/i18n/[lang].ts` with 15 pages and labels
2. Create `app/[lang]/parameters/[slug]/page.tsx` — copy from
   `app/te/parameters/[slug]/page.tsx` and change the LANG const
3. Add the language to `content/i18n/data.ts` imports
4. Add the language to `content/i18n/config.ts` LANG_CONFIG
5. Add to the `/languages` page
6. Update `hreflang` on English parameter pages to include the
   new language

---

## ⚠️ ARABIC RTL — CRITICAL

Arabic is right-to-left. Without `dir="rtl"` the text renders but
the layout breaks entirely — headings align wrong, back links sit
on the wrong side, the ValueLine reverses.

**Required for Arabic pages:**
- The `app/ar/parameters/[slug]/page.tsx` must set
  `<html dir="rtl">` or the page wrapper must carry
  `dir="rtl"` as a prop
- The `LangParameterView` component must accept and apply a
  `dir` prop when `lang === "ar"`
- Check whether the existing component supports RTL — if not,
  add a wrapper `<div dir="rtl">` around the Arabic content
- The back link ("Read in English") must still be readable
- The ValueLine (the horizontal range bar) must render correctly
  in RTL — it should still show low→high left to right since
  it is a scientific scale, not prose direction. Assert this.
- Test at 390px and 1280px — Arabic text is wider per character
  than Latin and wraps differently

**Arabic labels** (for the `AR_LABELS` object):
```
normalRange: "النطاق الطبيعي"
whatItMeasures: "ما الذي يقيسه هذا الاختبار"
lowMeans: "ماذا يعني انخفاض النتيجة"
highMeans: "ماذا يعني ارتفاع النتيجة"
foods: "الأطعمة ذات الصلة"
faq: "الأسئلة الشائعة"
source: "المصدر"
labsVary: "قد تختلف النطاقات الطبيعية من مختبر لآخر — اعتمد على النطاق المذكور في تقرير مختبرك."
readInEnglish: "اقرأ بالإنجليزية"
fullInfoEnglish: "المعلومات الكاملة بالإنجليزية"
```

**Bengali labels** (for the `BN_LABELS` object):
```
normalRange: "স্বাভাবিক পরিসীমা"
whatItMeasures: "এই পরীক্ষা কী পরিমাপ করে"
lowMeans: "কম হলে কী বোঝায়"
highMeans: "বেশি হলে কী বোঝায়"
foods: "সংশ্লিষ্ট খাবার"
faq: "সাধারণ প্রশ্নোত্তর"
source: "সূত্র"
labsVary: "বিভিন্ন ল্যাবে স্বাভাবিক পরিসীমা কিছুটা আলাদা হতে পারে — আপনার ল্যাব রিপোর্টে উল্লিখিত পরিসীমাকে সঠিক হিসেবে ধরুন।"
readInEnglish: "ইংরেজিতে পড়ুন"
fullInfoEnglish: "ইংরেজিতে সম্পূর্ণ তথ্য"
```

**Spanish labels:**
```
normalRange: "Rango normal"
whatItMeasures: "Qué mide esta prueba"
lowMeans: "Qué significa un resultado bajo"
highMeans: "Qué significa un resultado alto"
foods: "Alimentos relacionados"
faq: "Preguntas frecuentes"
source: "Fuente"
labsVary: "Los rangos normales pueden variar entre laboratorios — usa siempre el rango indicado en tu informe de laboratorio."
readInEnglish: "Leer en inglés"
fullInfoEnglish: "Información completa en inglés"
```

**Portuguese labels:**
```
normalRange: "Faixa normal"
whatItMeasures: "O que este exame mede"
lowMeans: "O que significa um resultado baixo"
highMeans: "O que significa um resultado alto"
foods: "Alimentos relacionados"
faq: "Perguntas frequentes"
source: "Fonte"
labsVary: "Os valores de referência podem variar entre laboratórios — use sempre o intervalo indicado no seu laudo."
readInEnglish: "Ler em inglês"
fullInfoEnglish: "Informações completas em inglês"
```

---

## TASK 1 — Spanish (es), 15 parameters

Use `scripts/add-extra-lang-params.ts` as the generation
infrastructure if it exists, or write a new script
`scripts/generate-lang-pages.ts` that:
1. Takes a language code, script name, and list of slugs
2. Calls Gemini with the verbatim system prompt above
3. Validates: all required fields, ≥5 FAQs, citation present,
   zero banned phrases, no invented numbers
4. Caches results to `content/understand/_pipeline/lang-es.json`
5. Appends generated pages to `content/i18n/es.ts`

Create `app/es/parameters/[slug]/page.tsx` (copy from te, change
LANG to "es").

Add ES to `content/i18n/data.ts` and `content/i18n/config.ts`.

**publishEnv: "production"** — Spanish goes live immediately.

**TESTS** (`tests/lang-es.test.ts`):

*Positive:* 15 pages exist in `langPagesAll("es")`
- Each has a native H1 in Spanish (Latin script)
- No banned phrases (cura, trata, medicamento, diagnosticar)
- All metas under 155 characters
- hreflang points to English version and back
- verify:content 0/0, verify:seo 100%

Commit: `"feat: Spanish parameter pages — 15 parameters"`

---

## TASK 2 — Portuguese/Brazilian (pt), 15 parameters

Same approach as Task 1. `app/pt/parameters/[slug]/page.tsx`.

Target Brazilian Portuguese specifically — the FAQ questions should
reflect how Brazilians search (e.g. "hemoglobina baixa o que
significa" not European Portuguese phrasing).

**publishEnv: "production"**

Banned: cura, trata, medicamento, diagnosticar, vai curar

Commit: `"feat: Portuguese (Brazilian) parameter pages — 15 parameters"`

---

## TASK 3 — Bengali (bn), 15 parameters

Same approach. `app/bn/parameters/[slug]/page.tsx`.

Bengali script (বাংলা). LTR layout — no special direction handling
needed. Keep medical test names in English. Numbers in Western
digits.

**publishEnv: "production"** — Bengali goes live immediately for
review. The founder will get it reviewed by a Bengali speaker after
deploy.

Banned: নিরাময় করে, ওষুধ, রোগ নির্ণয়, সুস্থ করবে

Commit: `"feat: Bengali parameter pages — 15 parameters"`

---

## TASK 4 — Arabic (ar), 15 parameters

Same approach with the RTL requirements above.
`app/ar/parameters/[slug]/page.tsx`.

**Critical checks before commit:**
- `dir="rtl"` applied correctly — screenshot at 390px and inspect
- No Arabic-Indic numerals — all numbers in Western digits (0-9)
- ValueLine renders correctly — the range bar shows low→high
  left to right regardless of text direction
- Back link to English is visible and correctly positioned
- No layout overflow at 390px

**publishEnv: "production"**

Banned: يشفي, علاج, دواء, تشخيص, سيشفيك

Commit: `"feat: Arabic parameter pages — 15 parameters (RTL)"`

---

## TASK 5 — Fix /languages cards to link correctly

Currently `/languages` cards link to `/[lang]/parameters/hemoglobin`
directly. They should link to `/[lang]/parameters` — the parameter
index for that language.

**But `/[lang]/parameters` does not exist yet.** Until the index
page is built, the correct interim target is the language hub for
hemoglobin: `/parameters/hemoglobin/languages`.

Actually — the right fix now is simpler: link each language card
to the first (most popular) parameter for that language, which is
hemoglobin. This is already what it does. **What needs fixing is
that the card should make this clear** — add a subtitle like
"15 parameters available" so the user understands clicking opens
one parameter page, not a full list.

Update the card to show the parameter count clearly. The full
index page (`/[lang]/parameters`) will be built in a future session
once all languages have their full parameter sets.

Also add the 4 new languages (es, pt, bn, ar) to the `/languages`
page with correct parameter counts and Live status.

Commit: `"feat: add es/pt/bn/ar to /languages index page"`

---

## TASK 6 — Update hreflang on English parameter pages

The English parameter pages currently emit hreflang for hi, te, kn,
ml, ta. Add es, pt, bn, ar to the hreflang loop so Google knows
about all language versions.

This should be data-driven from LANG_CODES — if it already is,
adding the new languages to LANG_CONFIG is sufficient and no code
change is needed. Verify this and state whether a code change was
required.

Commit: `"feat: hreflang includes es/pt/bn/ar"` (or note it was
automatic)

---

## TASK 7 — Human tester pass

**7.0 — Playwright journey spec (`e2e/lang-expand.spec.ts`)**

pageerror AND console-error listeners bound from step 1.
Run at BOTH 390×844 and 1280×800.

*Part 1 — Spanish (es):*
1. Navigate to `/es/parameters/hemoglobin` directly
2. Assert the H1 is `toBeVisible()` and contains Spanish text
   (Latin script, not English)
3. Assert the range fact section is `toBeVisible()` with a number
4. Assert the "Read in English" link is `toBeVisible()`
5. Click the English link — assert navigation to
   `/parameters/hemoglobin` — assert 200
6. `page.goBack()` — assert the Spanish page renders correctly
7. `page.reload()` — assert the page still renders
8. Assert zero console errors and zero pageerrors

*Part 2 — Portuguese (pt):*
9. Navigate to `/pt/parameters/hemoglobin`
10. Assert H1 `toBeVisible()` — Brazilian Portuguese phrasing
11. Assert range fact `toBeVisible()`
12. Assert "Ler em inglês" link `toBeVisible()`
13. `page.reload()` — assert renders correctly
14. Zero pageerrors

*Part 3 — Bengali (bn):*
15. Navigate to `/bn/parameters/hemoglobin`
16. Assert H1 `toBeVisible()` — must contain Bengali script
    characters (Unicode range 0x0980–0x09FF)
17. Assert **no tofu boxes** — take a screenshot and inspect;
    flag any □ character in the rendered text
18. Assert the range fact renders with Western digits, not
    Bengali numerals (০১২ range 0x09E6–0x09EF must be absent)
19. Assert the English link `toBeVisible()` and resolves
20. `page.reload()` — assert renders
21. Zero pageerrors

*Part 4 — Arabic (ar):*
22. Navigate to `/ar/parameters/hemoglobin`
23. Assert `dir="rtl"` is present on the page or a wrapper element
24. Assert H1 `toBeVisible()` — Arabic script
25. Assert **no Arabic-Indic numerals** — scan the page text for
    characters in range 0x0660–0x0669; assert zero found
26. Assert the ValueLine is `toBeVisible()` — take a screenshot
    and confirm the range bar renders correctly (low value on the
    left, high on the right, regardless of RTL text direction)
27. Assert no horizontal scroll at 390px
28. Assert the English link `toBeVisible()` and resolves on click
29. `page.reload()` — assert renders
30. Zero console errors, zero pageerrors

*Part 5 — /languages index:*
31. Navigate to `/languages`
32. **`toHaveCount()`** on Live language cards — assert 9
    (en, hi, te, kn, ml, ta, es, pt, bn, ar) wait — assert the
    correct count of whatever is actually live
33. **Iterate all Live cards with `.all()`** — assert each is an
    `<a>` tag with a non-empty href
34. Assert Spanish, Portuguese, Bengali and Arabic cards are
    `toBeVisible()` with "Live" badge
35. Click the Arabic card — assert navigation works
36. `page.goBack()` — assert `/languages` renders
37. Sign out — assert `/languages` is fully readable with no
    login wall
38. Zero pageerrors

**7.1 — Value-by-value spot check (paste in full).**

For one page per language, paste this table — every row must match:

| Language | Field | Source value | Rendered value | Match |
|---|---|---|---|---|
| es | H1 | native Spanish | | |
| es | rangeFact | ICMR/WHO value | | |
| es | unit | mg/dL | | |
| es | citation | source name | | |
| pt | H1 | native Portuguese | | |
| pt | rangeFact | | | |
| bn | H1 | Bengali script | | |
| bn | rangeFact | Western digits only | | |
| ar | H1 | Arabic script | | |
| ar | rangeFact | Western digits only | | |
| ar | dir attribute | rtl | | |

**A single mismatch is a failure — fix it before deploying.**

**7.2 — Nothing dropped, nothing invented.**

For each language, count the parameters in the source file and
the parameters rendered. **State both numbers.** If the source
has 15 and the page shows 13, name the two that vanished.

**7.3 — Banned phrase scan.**

Run verify:content and paste the result. Also run the language-
specific banned phrase grep for each new language:

```bash
grep -i "cura\|trata\|medicamento\|diagnosticar" content/i18n/es.ts
grep -i "cura\|trata\|medicamento\|diagnosticar\|vai curar" content/i18n/pt.ts
grep "নিরাময়\|ওষুধ\|রোগ নির্ণয়\|সুস্থ করবে" content/i18n/bn.ts
grep "يشفي\|علاج\|دواء\|تشخيص\|سيشفيك" content/i18n/ar.ts
```

Zero hits required. Any hit must be fixed before deploy.

**7.4 — Reciprocal hreflang check.**

For `/es/parameters/hemoglobin`:
- Must carry hreflang pointing to `/parameters/hemoglobin` as `en`
- Must carry `x-default` pointing to the hub

For `/parameters/hemoglobin` (English):
- Must carry hreflang for `es`, `pt`, `bn`, `ar`
- If hreflang is data-driven from LANG_CODES, adding to config
  is sufficient — verify by inspecting the live page source

State whether each is reciprocal. A broken hreflang cluster
causes Google to ignore all of them.

**7.5 — Arabic RTL deep check.**

- Screenshot at 390px — inspect: no overflow, text wraps, back
  link on correct side
- Screenshot at 1280px — inspect: layout is mirror of LTR pages
- Paste the `dir` attribute value found in the rendered HTML
- Confirm Western digits throughout (grep for Arabic-Indic range)
- Confirm ValueLine renders — the range bar must be visible

Gate: all checks pass, screenshots inspected, tables pasted.
Commit: `"test: language expansion human-tester pass"`

---

## TASK 8 — Final validation and deploy

```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run build
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt public/search-index.json
git push origin develop
```

**Regression matrix:**

| Check | Result |
|---|---|
| es: 15 pages, native H1, no banned phrases | |
| pt: 15 pages, native H1, no banned phrases | |
| bn: 15 pages, Bengali script, no banned phrases | |
| ar: 15 pages, Arabic script, RTL, Western digits | |
| ValueLine correct in Arabic RTL | |
| No tofu boxes in Bengali or Arabic | |
| /languages shows all 9 languages | |
| hreflang includes all 9 languages | |
| verify:pii 22/22 + canary | |
| verify:content 0/0 | |
| verify:seo 100% | |
| All new pages return 200 live | |
| Playwright journey passes at 390px | |
| Playwright journey passes at 1280px | |
| Value-by-value table pasted, all match | |
| Parameter count matches source for all 4 | |
| Banned phrase grep returns zero hits | |
| hreflang reciprocal for es/pt/bn/ar | |
| Arabic dir=rtl confirmed in HTML | |
| Arabic Western digits confirmed | |
| Bengali no tofu boxes | |

Curl spot-check:
```bash
curl -s -o /dev/null -w "%{http_code}" https://readmyreport.com/es/parameters/hemoglobin
curl -s -o /dev/null -w "%{http_code}" https://readmyreport.com/pt/parameters/hemoglobin
curl -s -o /dev/null -w "%{http_code}" https://readmyreport.com/bn/parameters/hemoglobin
curl -s -o /dev/null -w "%{http_code}" https://readmyreport.com/ar/parameters/hemoglobin
```

Update PROJECT_CONTEXT.md. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not translate — write natively in each language
- Must not use Arabic-Indic numerals in Arabic pages
- Must not skip RTL handling for Arabic
- Must not publish a page with a banned phrase
- Must not give a qualitative finding a flag or ValueLine
- Must not invent reference ranges — use only ICMR/WHO/ADA/RSSDI
- Must not block on one failure — five attempts then log and move on
- Must not skip the human-tester pass
- Must not deploy without running verify:pii
- Must not skip the Playwright journey — 7.0 is mandatory
- Must not deploy with any banned phrase in any language
- Must not use Arabic-Indic numerals in Arabic pages
- Must not report a table row as matching without checking it
- Must not skip the hreflang reciprocal check
