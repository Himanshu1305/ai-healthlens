# ReadMyReport — Panel Parameter Language Expansion

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any failure, log it in PROJECT_CONTEXT.md and move on.
Do not ask for approval at any point.

---

## CONTEXT

This session fills the language gap for the four most common Indian
medical panels: CBC, LFT, KFT and Lipid Profile.

**Parameters already complete in all 9 languages — SKIP THESE:**
- CBC: hemoglobin, platelet-count
- LFT: sgpt-alt
- KFT: creatinine, urea, uric-acid, calcium
- Lipid: total-cholesterol, lipid-profile

**Parameters to build — 29 slugs × 9 languages = 261 pages:**

CBC (11 slugs):
rbc, wbc, hematocrit-pcv, mcv, mch, mchc, neutrophils,
lymphocytes, monocytes, eosinophils, basophils

LFT (7 slugs):
sgot-ast, alkaline-phosphatase, ggt, bilirubin, albumin,
total-protein, globulin

KFT (6 slugs):
egfr, sodium, potassium, chloride, phosphorus, bicarbonate

Lipid (5 slugs):
ldl-cholesterol, hdl-cholesterol, triglycerides, vldl,
non-hdl-cholesterol

**9 languages:** hi, te, kn, ml, ta, es, pt, bn, ar

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
- `content/i18n/te.ts` — the Telugu file as the structural template
- `content/i18n/data.ts` — the aggregator
- `content/i18n/config.ts` — LANG_CONFIG and LANG_CODES
- `content/i18n/types.ts` — LangParameterPage type
- `content/hi/parameters.ts` — Hindi as the content reference
- `scripts/add-extra-lang-params.ts` — the existing generation
  script; reuse or extend this rather than writing from scratch

**Each language page MUST link to an existing English parameter
page.** Before generating, verify each slug exists as an English
parameter page by checking `publishedParameterPages()`. If a slug
is missing from English, skip it and log it — do not generate a
language page that has no English target.

**FROZEN:** scrub.ts, flagging.ts, pii-strip.ts

---

## THE NATIVE WRITING SYSTEM PROMPT — USE VERBATIM

Pass this to Gemini (gemini-flash-latest) for every page:

```
You are writing a health reference page in {LANGUAGE} for readers
who have just received a blood test report showing a {PANEL} result.

You are NOT translating. Write fresh content for someone who
searches and thinks in {LANGUAGE}.

You will be given: the parameter name, what it measures, its
reference ranges (ICMR-NIN / WHO / ADA / RSSDI / NCEP / KDIGO),
and the cited sources. Use these facts exactly. Do not invent numbers.

RULES:
- Write in natural, conversational {LANGUAGE} in {SCRIPT}.
- Keep medical test names in English (RBC, WBC, MCH, eGFR, GGT,
  ALP, LDL, HDL, VLDL). People search these in English.
- Numbers and units stay in Latin digits (13.5, mg/dL, fL).
  For Arabic: do NOT convert to Arabic-Indic numerals.
- Write FAQ questions the way a person actually types them into
  Google in {LANGUAGE}.
- Every factual claim carries its citation.
- NO health claims. NO diagnosis. NO medication or dose.
- Minimum 5 FAQs per page.
- The page must mention which panel this parameter belongs to:
  CBC, LFT, KFT or Lipid Profile.
```

**Banned phrases per language:**
- Hindi: ठीक करता है, इलाज, दवाई, निदान
- Telugu: రోగాన్ని నయం చేస్తుంది, మందు, రోగ నిర్ధారణ
- Kannada: ರೋಗ ಗುಣಪಡಿಸುತ್ತದೆ, ಔಷಧ, ರೋಗ ನಿರ್ಣಯ
- Malayalam: രോഗം ഭേദമാക്കും, മരുന്ന്, രോഗനിർണ്ണയം
- Tamil: நோயை குணப்படுத்தும், மருந்து, நோய் கண்டறிதல்
- Spanish: cura, trata, medicamento, diagnosticar
- Portuguese: cura, trata, medicamento, diagnosticar
- Bengali: নিরাময় করে, ওষুধ, রোগ নির্ণয়
- Arabic: يشفي, علاج, دواء, تشخيص

---

## REFERENCE RANGES — USE THESE EXACTLY

**CBC:**
- RBC: Men 4.5–5.5 M/µL, Women 4.0–5.0 M/µL [ICMR-NIN, 2020]
- WBC: 4,000–11,000 /µL [ICMR-NIN, 2020]
- Hematocrit/PCV: Men 40–52%, Women 36–48% [ICMR-NIN, 2020]
- MCV: 80–100 fL [WHO, 2011]
- MCH: 27–33 pg [WHO, 2011]
- MCHC: 32–36 g/dL [WHO, 2011]
- Neutrophils: 40–70% of WBC [ICMR-NIN, 2020]
- Lymphocytes: 20–40% of WBC [ICMR-NIN, 2020]
- Monocytes: 2–10% of WBC [ICMR-NIN, 2020]
- Eosinophils: 1–6% of WBC [ICMR-NIN, 2020]
- Basophils: 0–1% of WBC [ICMR-NIN, 2020]

**LFT:**
- SGOT/AST: 10–40 U/L [AASLD, 2023]
- ALP (Alkaline Phosphatase): 44–147 U/L [AASLD, 2023]
- GGT: Men <55 U/L, Women <38 U/L [AASLD, 2023]
- Bilirubin Total: 0.2–1.2 mg/dL [AASLD, 2023]
- Albumin: 3.5–5.0 g/dL [AASLD, 2023]
- Total Protein: 6.0–8.3 g/dL [AASLD, 2023]
- Globulin: 2.0–3.5 g/dL (derived: Total Protein − Albumin)

**KFT:**
- eGFR: ≥60 mL/min/1.73m² [KDIGO, 2024]
- Sodium: 136–145 mEq/L [ICMR-NIN, 2020]
- Potassium: 3.5–5.0 mEq/L [ICMR-NIN, 2020]
- Chloride: 98–107 mEq/L [ICMR-NIN, 2020]
- Phosphorus: 2.5–4.5 mg/dL [ICMR-NIN, 2020]
- Bicarbonate: 22–29 mEq/L [ICMR-NIN, 2020]

**Lipid:**
- LDL Cholesterol: <100 mg/dL optimal [NCEP ATP III / RSSDI 2022]
- HDL Cholesterol: Men >40 mg/dL, Women >50 mg/dL [NCEP ATP III]
- Triglycerides: <150 mg/dL [NCEP ATP III / RSSDI 2022]
- VLDL: 2–30 mg/dL [NCEP ATP III]
- Non-HDL Cholesterol: <130 mg/dL [NCEP ATP III]

---

## GENERATION APPROACH

**Use the existing `scripts/add-extra-lang-params.ts` script** as
the generation infrastructure. Extend it to handle the 29 new
slugs across all 9 languages.

Process panel by panel to keep commits clean and reviewable:

**Panel order:** CBC → LFT → KFT → Lipid
**Language order within each panel:** hi, te, kn, ml, ta, es, pt, bn, ar

For each parameter × language combination:
1. Check if already exists — skip if yes
2. Generate via Gemini with the system prompt above
3. Validate: all required fields, ≥5 FAQs, citation present,
   zero banned phrases, no invented numbers outside the ranges
   listed above
4. Append to the correct language file
5. Log: `[panel] wrote {lang}/{slug}`

Cache all generated content to
`content/understand/_pipeline/lang-panels.json` as a resumable
checkpoint — if the session is interrupted, resume from where
it stopped.

---

## TASK 1 — CBC parameters (11 slugs × 9 languages = 99 pages)

Generate language pages for:
rbc, wbc, hematocrit-pcv, mcv, mch, mchc, neutrophils,
lymphocytes, monocytes, eosinophils, basophils

**Special notes for CBC:**
- MCV, MCH, MCHC are red cell indices — they appear together on
  CBC reports. The FAQ for each should mention the others.
- Neutrophils, lymphocytes, monocytes, eosinophils, basophils are
  differential WBC counts — mention they are part of the WBC
  differential, not standalone tests.
- hematocrit-pcv: the English page uses this slug; the native
  language names may use "Hematocrit" or "PCV" or both —
  keep English test name as-is.

**TESTS for Task 1 (CBC):**

*Positive:* every generated page has a non-empty H1 in the correct
script; every page carries its citation; the panel name (CBC)
is mentioned in the content; the reference range matches the spec
above; ≥5 FAQs per page.

*Negative — critical:* zero banned phrases in any language (run
the grep for all 9 after this task completes, not just at the end);
no invented range outside the values listed above; no Arabic-Indic
numerals in the Arabic pages; no page links to a non-existent
English slug.

*Edge:* a derived parameter (globulin, VLDL, non-HDL) correctly
states it is calculated, not directly measured; HDL correctly states
higher is better; eGFR correctly states it is calculated from
creatinine; a page for a percentage parameter (neutrophils 40-70%)
does not present the range as if it were a concentration.

Commit: `"feat: CBC language pages — 99 pages across 9 languages"`

---

## TASK 2 — LFT parameters (7 slugs × 9 languages = 63 pages)

Generate language pages for:
sgot-ast, alkaline-phosphatase, ggt, bilirubin, albumin,
total-protein, globulin

**Special notes for LFT:**
- sgot-ast: also called SGOT and AST — mention both names in the
  native language page so users who search either find it.
- alkaline-phosphatase: also called ALP — keep "ALP" in English
  in the native text.
- bilirubin: mention that labs often report Total, Direct and
  Indirect — the page covers Total Bilirubin but reference the
  panel context.
- globulin: no direct test — it is derived (Total Protein minus
  Albumin). The page must explain this clearly. No invented range
  — use the derived range listed above.

**TESTS for Task 2 (LFT):**

*Positive:* every generated page has a non-empty H1 in the correct
script; every page carries its citation; the panel name (LFT)
is mentioned in the content; the reference range matches the spec
above; ≥5 FAQs per page.

*Negative — critical:* zero banned phrases in any language (run
the grep for all 9 after this task completes, not just at the end);
no invented range outside the values listed above; no Arabic-Indic
numerals in the Arabic pages; no page links to a non-existent
English slug.

*Edge:* a derived parameter (globulin, VLDL, non-HDL) correctly
states it is calculated, not directly measured; HDL correctly states
higher is better; eGFR correctly states it is calculated from
creatinine; a page for a percentage parameter (neutrophils 40-70%)
does not present the range as if it were a concentration.

Commit: `"feat: LFT language pages — 63 pages across 9 languages"`

---

## TASK 3 — KFT parameters (6 slugs × 9 languages = 54 pages)

Generate language pages for:
egfr, sodium, potassium, chloride, phosphorus, bicarbonate

**Special notes for KFT:**
- eGFR: explain that it is calculated from creatinine, age and
  sex — not directly measured. The KDIGO 2024 staging
  (≥90 normal, 60-89 mildly reduced, etc.) can be mentioned
  as context but not as diagnosis.
- sodium, potassium, chloride, bicarbonate: these are electrolytes
  — mention they are often ordered together as an electrolyte panel.
- phosphorus: also called phosphate on some reports — mention both.

**TESTS for Task 3 (KFT):**

*Positive:* every generated page has a non-empty H1 in the correct
script; every page carries its citation; the panel name (KFT)
is mentioned in the content; the reference range matches the spec
above; ≥5 FAQs per page.

*Negative — critical:* zero banned phrases in any language (run
the grep for all 9 after this task completes, not just at the end);
no invented range outside the values listed above; no Arabic-Indic
numerals in the Arabic pages; no page links to a non-existent
English slug.

*Edge:* a derived parameter (globulin, VLDL, non-HDL) correctly
states it is calculated, not directly measured; HDL correctly states
higher is better; eGFR correctly states it is calculated from
creatinine; a page for a percentage parameter (neutrophils 40-70%)
does not present the range as if it were a concentration.

Commit: `"feat: KFT language pages — 54 pages across 9 languages"`

---

## TASK 4 — Lipid parameters (5 slugs × 9 languages = 45 pages)

Generate language pages for:
ldl-cholesterol, hdl-cholesterol, triglycerides, vldl,
non-hdl-cholesterol

**Special notes for Lipid:**
- ldl-cholesterol: use RSSDI 2022 Indian-specific targets alongside
  NCEP ATP III — Indian guidelines recommend <100 mg/dL for general
  population, <70 mg/dL for high-risk. Mention both.
- hdl-cholesterol: higher is better — make this very clear in the
  native language as it is counterintuitive.
- vldl: explain it is calculated (Triglycerides ÷ 5) not directly
  measured. Range is approximate.
- non-hdl-cholesterol: explain it is derived (Total Cholesterol
  minus HDL) and represents all atherogenic lipoproteins.

**TESTS for Task 4 (Lipid):**

*Positive:* every generated page has a non-empty H1 in the correct
script; every page carries its citation; the panel name (Lipid)
is mentioned in the content; the reference range matches the spec
above; ≥5 FAQs per page.

*Negative — critical:* zero banned phrases in any language (run
the grep for all 9 after this task completes, not just at the end);
no invented range outside the values listed above; no Arabic-Indic
numerals in the Arabic pages; no page links to a non-existent
English slug.

*Edge:* a derived parameter (globulin, VLDL, non-HDL) correctly
states it is calculated, not directly measured; HDL correctly states
higher is better; eGFR correctly states it is calculated from
creatinine; a page for a percentage parameter (neutrophils 40-70%)
does not present the range as if it were a concentration.

Commit: `"feat: Lipid language pages — 45 pages across 9 languages"`

---

## TASK 5 — Validation and quality check

**5.0 — Playwright journey spec (`e2e/panel-pages.spec.ts`)**

pageerror AND console-error listeners bound from step 1.
Run at BOTH 390×844 and 1280×800.

*Part 1 — CBC discovery flow:*
1. Navigate to `/hi/parameters` (Hindi index)
2. Assert the RBC card is `toBeVisible()` — search "rbc"
3. Click the RBC card — assert navigation to `/hi/parameters/rbc`
4. Assert the H1 is `toBeVisible()` in Devanagari script
5. Assert the range fact section mentions "M/µL" `toBeVisible()`
6. Assert the panel name "CBC" appears somewhere on the page
7. Assert the English link `toBeVisible()` and resolves on click
8. `page.goBack()` — assert Hindi index renders with all cards
9. `page.reload()` — assert page renders correctly
10. Zero pageerrors

*Part 2 — LFT in Spanish:*
11. Navigate to `/es/parameters/sgot-ast`
12. Assert H1 `toBeVisible()` in Spanish
13. Assert the range "10–40 U/L" or equivalent appears
14. Assert "SGOT" or "AST" appears in the content (English kept)
15. Assert no banned phrase — grep content for "cura\|trata"
16. `page.reload()` — assert renders

*Part 3 — KFT eGFR (derived, calculated):*
17. Navigate to `/te/parameters/egfr`
18. Assert the Telugu H1 `toBeVisible()`
19. Assert the page explains eGFR is calculated — not directly
    measured (search for "calculated\|calculation\|creatinine"
    in page text)
20. Assert no tofu boxes in Telugu glyphs — screenshot and inspect

*Part 4 — Lipid HDL (counterintuitive — higher is better):*
21. Navigate to `/bn/parameters/hdl-cholesterol`
22. Assert Bengali H1 `toBeVisible()`
23. Assert no tofu boxes in Bengali script — screenshot
24. Assert no Bengali numerals (০১২) in the range display
25. `page.reload()` — assert renders

*Part 5 — Arabic panel page (RTL + Western digits):*
26. Navigate to `/ar/parameters/ldl-cholesterol`
27. Assert `dir="rtl"` on the page or wrapper
28. Assert Arabic H1 `toBeVisible()`
29. Assert Western digits in the range — grep for Arabic-Indic
    characters (range 0x0660–0x0669), assert zero found
30. Assert no horizontal scroll at 390px
31. `page.reload()` — assert renders

*Part 6 — Language index updated:*
32. Navigate to `/hi/parameters`
33. **`toHaveCount(44)`** on parameter cards (was 15, now 44)
34. Search "sgot" — assert SGOT/AST card `toBeVisible()`
35. Search "ldl" — assert LDL card `toBeVisible()`
36. Clear search — assert all 44 cards return

*Part 7 — Signed out:*
37. Sign out
38. Navigate to `/ar/parameters/rbc` directly
39. Assert the page is fully readable, no login wall
40. Zero console errors, zero pageerrors across all steps

**5.1 — Count verification:**
```bash
npx tsx -e "
import { langPagesAll } from './content/i18n/data';
import { HINDI_PARAMETERS } from './content/hi/parameters';
const langs = ['hi','te','kn','ml','ta','es','pt','bn','ar'];
for (const lang of langs) {
  const count = lang === 'hi' ? HINDI_PARAMETERS.length : langPagesAll(lang).length;
  console.log(lang + ': ' + count + ' pages');
}
"
```
Each language should have gone from 15 to 44 pages (15 existing
+ 29 new). State the actual count for each.

**5.2 — Banned phrase scan:**
```bash
grep -i "ठीक करता\|इलाज\|दवाई" content/hi/parameters.ts
grep "రోగాన్ని నయం\|మందు" content/i18n/te.ts
grep "ರೋಗ ಗುಣ\|ಔಷಧ" content/i18n/kn.ts
grep "രോഗം ഭേദ\|മരുന്ന്" content/i18n/ml.ts
grep "குணப்படுத்த\|மருந்து" content/i18n/ta.ts
grep -i "cura\|trata\|medicamento" content/i18n/es.ts
grep -i "cura\|trata\|medicamento" content/i18n/pt.ts
grep "নিরাময়\|ওষুধ" content/i18n/bn.ts
grep "يشفي\|علاج\|دواء" content/i18n/ar.ts
```
Zero hits required across all languages.

**5.3 — Reference range spot-check:**
For one page per panel per language, verify the reference range
matches the values listed above. Paste a table:

| Panel | Slug | Language | Expected range | Generated range | Match |
|---|---|---|---|---|---|
| CBC | rbc | hi | 4.5-5.5 M/µL | | |
| LFT | sgot-ast | es | 10-40 U/L | | |
| KFT | egfr | ar | ≥60 | | |
| Lipid | ldl-cholesterol | bn | <100 mg/dL | | |

**5.4 — Run all verify gates:**
```bash
npm run verify:pii && npm run verify:content && npm run verify:seo
npm run typecheck && npm run lint
npm test 2>&1 | tail -5
```

Commit: `"test: panel language pages — validation sweep"`

---

## TASK 6 — Deploy

```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt public/search-index.json
git push origin develop
```

**Spot-check live pages:**
```bash
for lang in hi te kn ml ta es pt bn ar; do
  echo -n "$lang/rbc: "
  curl -s -o /dev/null -w "%{http_code}" \
    https://readmyreport.com/$lang/parameters/rbc
  echo
  echo -n "$lang/ldl-cholesterol: "
  curl -s -o /dev/null -w "%{http_code}" \
    https://readmyreport.com/$lang/parameters/ldl-cholesterol
  echo
done
```
All must return 200.

**Regression matrix:**

| Check | Result |
|---|---|
| CBC: 99 pages live (11 × 9) | |
| LFT: 63 pages live (7 × 9) | |
| KFT: 54 pages live (6 × 9) | |
| Lipid: 45 pages live (5 × 9) | |
| Each language: count increased from 15 to 44 | |
| Zero banned phrases in any language | |
| Reference ranges match the spec above | |
| verify:pii 22/22 + canary | |
| verify:content 0/0 | |
| verify:seo 100% | |
| No tofu boxes in Bengali or Arabic (screenshot) | |
| Playwright journey passes at 390px | |
| Playwright journey passes at 1280px | |
| Hindi index shows 44 cards after expansion | |
| Search "rbc" finds RBC in Hindi index | |
| Signed-out Arabic page readable | |
| Derived params state they are calculated | |
| HDL states higher is better | |
| Arabic Western digits confirmed | |

Update PROJECT_CONTEXT.md. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not generate a language page for a slug with no English page
- Must not invent reference ranges — use only the values listed above
- Must not translate — write natively in each language
- Must not use Arabic-Indic numerals in Arabic pages
- Must not publish a page with a banned phrase
- Must not skip the reference range spot-check table
- Must not block on one failure — five attempts then log and move on
- Must not deploy without verify:pii passing
- Must not skip the Playwright journey — 5.0 is mandatory
- Must not report a banned phrase grep as clean without pasting output
- Must not present a percentage range as a concentration
- Must not state HDL as "lower is better"
