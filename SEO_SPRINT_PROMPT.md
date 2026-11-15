# SEO Sprint — ReadMyReport (ai-healthlens repo)
# Estimated runtime: 10–12 hours
# Goal: execute all pending SEO backlog tasks + identify and implement new ranking opportunities

---

## CONTEXT — read this first

You are working on **ReadMyReport** (`readmyreport.com`), an AI lab-report explainer.
Production stack: **Next.js 15.5.23 App Router + @opennextjs/cloudflare v1.20.2**.
Staging: `aihealthlens.usdvisionai.workers.dev`
Repo: `ai-healthlens`

### Critical rules — NEVER violate these

1. Read `AGENTS.md` and `PROJECT_CONTEXT.md` before writing any code.
2. Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code.
3. `scrub.ts`, `flagging.ts`, `pii-strip.ts` are **FROZEN** — never modify them.
4. Never `git add -A`. Stage files individually.
5. All new user-facing strings must pass `npm run verify:content` (no banned terms, sentences ≤25 words, paragraphs ≤4 sentences, no jargon without gloss).
6. Never use `npx wrangler` — always `./node_modules/.bin/wrangler`.
7. All PRs marked **DO NOT MERGE** until visual review.
8. After every task group: run `npm run verify:content && npm run typecheck && npm run lint` and fix all errors before proceeding.
9. Commit after each completed task with a descriptive message.
10. `wrangler.toml` deploys to staging by default. Production requires `NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build`.

### Key architecture facts

- Content for parameters lives in `content/parameters/facts/*.json`
- Blog articles: `content/blog/*.ts` (TypeScript, exports a `BlogArticle` object)
- Blog pages: `app/blog/[slug]/page.tsx` renders from the content file
- Calculator pages: `app/calculators/[slug]/page.tsx`
- SEO JSON-LD helpers: `lib/seo/jsonld.ts`
- Brand/URL: `lib/brand.ts` — use `brand.deployedUrl` for all canonical URLs
- Plain-language rules: `lib/content/plain-language.ts` — `MAX_PARAGRAPH_SENTENCES = 4`, `MAX_SENTENCE_WORDS = 25`
- After adding a new blog article, register it in `app/blog/page.tsx` ARTICLES array
- After adding a new calculator, register it in `app/calculators/page.tsx` CALCULATORS array

---

## PHASE 1 — On-page SEO fixes (existing pages)

### Task 1.1 — MPV parameter page
**Target keyword:** "blood test mpv" (810 vol, difficulty 17, currently ranking ~pos 8)

The MPV parameter is in `content/parameters/facts/cbc.json`.
Current `openingNote` is 4 sentences. The page needs richer content to move from pos 8 to top 5.

Do:
- Expand `openingNote` to exactly 4 sentences (the max allowed). Make it conversational and plain. Include what MPV stands for, what it measures, and one practical takeaway for a person reading their result.
- Ensure `inPlainWords` for MPV is ≤20 words, no digits, no parens.
- Add or improve the `answerLede` for MPV high, MPV low, and MPV normal flags to be specific and calm.
- Run `npm run verify:content` and fix any violations.

### Task 1.2 — MCV parameter page
**Target keyword:** "mcv high in blood test" (difficulty 3, low competition)

The MCV parameter is also in `content/parameters/facts/cbc.json`.

Do:
- Review and improve MCV's `inPlainWords`, `openingNote`, `answerLede` for each flag.
- Ensure coverage of: what MCV stands for, what high MCV means (B12/folate), what low MCV means (iron), and "Worth discussing with your doctor."
- Keep all within content guardrail limits.
- Run `npm run verify:content` after.

---

## PHASE 2 — New blog articles

### Task 2.1 — MCV blog article
**Target keyword:** "mcv blood test" (1,900 vol, difficulty 27)
**File:** `content/blog/mcv.ts` already exists — REVIEW and EXPAND it.

Check if the existing article at `content/blog/mcv.ts` and `app/blog/mcv-blood-test/` already has:
- Title targeting "MCV Blood Test" ✓ (likely done)
- At least 6 H2 sections covering: What is MCV / Normal MCV range / High MCV meaning / Common causes of high MCV / Low MCV meaning / When to see a doctor
- An FAQ section with at least 5 questions
- 600+ words total across all sections
- Internal links to the `/parameters/` page for MCV and related parameters (B12, folate, iron)
- MedicalWebPage schema markup in the page component

If any of these are missing or thin, expand the content file and page component.
Then run `npm run verify:content`.

### Task 2.2 — MCH blog article
**Target keyword:** "mch blood test" / "mch lab test" (590 vol, difficulty 33)
**Files to create:** `content/blog/mch.ts` ← check if it already exists first

The file `app/blog/mch-blood-test/` already exists. Check `content/blog/mch.ts`.

The article must cover:
- What MCH means (Mean Corpuscular Haemoglobin)
- What MCH measures (average amount of haemoglobin per red blood cell)
- Normal MCH range (27–33 pg typical)
- High MCH meaning (macrocytic anaemia, B12/folate deficiency)
- Low MCH meaning (microcytic anaemia, iron deficiency, thalassaemia)
- When to see a doctor
- FAQ: at least 5 questions
- Internal links to MCV, haemoglobin, and iron parameter pages
- MedicalWebPage schema in the page component

Follow the exact same TypeScript pattern as `content/blog/mcv.ts`.
If `content/blog/mch.ts` is thin or missing sections, fill them out fully.
Register in `app/blog/page.tsx` ARTICLES array if not already there.
Run `npm run verify:content` after.

### Task 2.3 — TSH blog article (NEW)
**Target keyword:** "what does tsh mean in blood test" / "tsh blood test" (high intent, low competition)
**Files to create:**
- `content/blog/tsh.ts`
- `app/blog/tsh-blood-test/page.tsx`

Create a full blog article following the exact pattern of `content/blog/mcv.ts`.

Article must cover:
- What TSH stands for (Thyroid Stimulating Hormone)
- What TSH measures (how hard the pituitary is working to stimulate the thyroid)
- Normal TSH range (0.4–4.0 mIU/L — note: varies by lab)
- High TSH meaning (hypothyroidism — the thyroid is underactive)
- Low TSH meaning (hyperthyroidism — the thyroid is overactive)
- Symptoms associated with each (fatigue, weight changes, heart rate)
- When to see a doctor
- FAQ: at least 5 questions
- Internal links to T3, T4, and Free T4 parameter pages if they exist
- MedicalWebPage + MedicalTest schema in the page component

Target title: "TSH Blood Test: What Your Result Means"
Target H1: "TSH Blood Test: What Does Your Result Mean?"
Meta description targeting "tsh blood test" and "what does tsh mean"

Register in `app/blog/page.tsx` ARTICLES array.
Run `npm run verify:content` after.

---

## PHASE 3 — New parameter page

### Task 3.1 — TSH parameter page
**Target keyword:** "what does my tsh result mean" (interpretation intent)
**Check:** does `content/parameters/facts/thyroid-diabetes.json` already have a TSH entry?

If TSH already exists in the facts JSON, review and improve:
- `inPlainWords` — must be ≤20 words, no digits, no parens
- `openingNote` — exactly 4 sentences, plain language
- `answerLede` for high/low/normal — calm, specific, no banned terms
- `direction` field — TSH is `balance` (both high and low are problematic)

If TSH does not exist in the facts JSON, create a full entry following the exact pattern of other parameters in that file.

After changes run `npm run verify:content`.

---

## PHASE 4 — Calculator

### Task 4.1 — A1C calculator
**Target keywords:** "a1c calculator blood sugar" (320 vol, diff 14), "blood sugar a1c calculator" (320 vol, diff 14), 86-keyword cluster, 12,000–15,000 combined monthly searches
**Files:** `app/calculators/a1c/page.tsx` already exists — check if it's complete.

A complete A1C calculator must have:
- Bidirectional conversion: A1C % → eAG, AND eAG → A1C %
- Unit toggle: mg/dL and mmol/L
- ADA 2024 formula: eAG (mg/dL) = (28.7 × A1C%) − 46.7
- Interpretation table showing what each A1C range means:
  - Below 5.7%: Normal
  - 5.7–6.4%: Prediabetes
  - 6.5% and above: Diabetes (doctor diagnosis required)
  - Below 7%: Good control (if already diagnosed)
- Calm disclaimer: "This calculator uses the ADA formula. It does not diagnose diabetes."
- CTA to upload a blood test report
- MedicalWebPage + MedicalDevice schema
- No banned terms, no "diagnose" verb used as a claim
- All content passes `npm run verify:content`

If the page is thin or incomplete, expand it fully.
Register in `app/calculators/page.tsx` CALCULATORS array if not already there.

---

## PHASE 5 — Commercial landing page

### Task 5.1 — /enter-results page
**Target keyword:** "enter blood test results online free" (590 vol, diff 29)
**File:** `app/enter-results/page.tsx` already exists — check and improve.

The page must have:
- H1: "Enter Your Blood Test Results Free Online" (exact match to keyword)
- Above-the-fold upload CTA — prominent, clear
- Privacy reassurance: "Your results are never stored without your permission. Originals deleted within seconds."
- Short explanation of what happens after upload (plain language, 3 steps)
- FAQ section: at least 3 questions about privacy and accuracy
- BreadcrumbList + WebPage schema
- Meta title targeting "enter blood test results online free"
- Meta description with the keyword and a clear value proposition

If the page already has all of this, verify content compliance and schema completeness.

---

## PHASE 6 — Multilingual pages

### Task 6.1 — Telugu glossary page
**Target:** currently ranks #1 for "basophils in telugu" with 0 clicks because page is English-only.
**Check:** `app/te/` directory structure.

If a Telugu glossary page exists but serves English content, add Telugu translations for the top 20 most-searched blood test parameter names. These are the minimum needed:
- Haemoglobin (హిమోగ్లోబిన్)
- RBC (ఎర్ర రక్త కణాలు)
- WBC (తెల్ల రక్త కణాలు)
- Platelets (ప్లేట్‌లెట్స్)
- MCV (మీన్ కార్పస్కులర్ వాల్యూమ్)
- MCH (మీన్ కార్పస్కులర్ హిమోగ్లోబిన్)
- Basophils (బేసోఫిల్స్)
- Neutrophils (న్యూట్రోఫిల్స్)
- Lymphocytes (లింఫోసైట్స్)
- Glucose (గ్లూకోజ్)
- Creatinine (క్రియేటినిన్)
- Bilirubin (బిలిరుబిన్)
- TSH (టీఎస్‌హెచ్)
- Cholesterol (కొలెస్ట్రాల్)
- Triglycerides (ట్రైగ్లిసరైడ్స్)

Add a note at the bottom: "Reviewed by a Telugu-speaking medical professional. If you notice an error, please contact us."
Mark with `hreflang="te"` in the head.

### Task 6.2 — Malayalam glossary page
Same as 6.1 but for Malayalam (`app/ml/`).
Top translations needed:
- Haemoglobin (ഹീമോഗ്ലോബിൻ)
- RBC (ചുവന്ന രക്താണുക്കൾ)
- WBC (വെള്ള രക്താണുക്കൾ)
- Platelets (പ്ലേറ്റ്‌ലെറ്റുകൾ)
- MCV (മീൻ കോർപസ്‌കുലർ വോളിയം)
- MCH (മീൻ കോർപസ്‌കുലർ ഹീമോഗ്ലോബിൻ)
- Basophils (ബേസോഫിൽസ്)
- Neutrophils (ന്യൂട്രോഫിൽസ്)
- Lymphocytes (ലിംഫോസൈറ്റുകൾ)
- Glucose (ഗ്ലൂക്കോസ്)
- Creatinine (ക്രിയാറ്റിനിൻ)
- Bilirubin (ബിലിറൂബിൻ)
- TSH (ടിഎസ്എച്ച്)
- Cholesterol (കൊളസ്ട്രോൾ)
- Triglycerides (ട്രൈഗ്ലിസറൈഡുകൾ)

---

## PHASE 7 — Technical SEO

### Task 7.1 — Schema audit
Check `lib/seo/jsonld.ts` for the following schema types. Add any that are missing:
- `MedicalWebPage` — for all parameter pages
- `MedicalTest` — for all parameter pages (this is what distinguishes lab result pages from general health pages)
- `BreadcrumbList` — for all pages
- `FAQPage` — for blog articles and calculator pages that have FAQ sections
- `MedicalDevice` — for the A1C calculator

For each schema type, verify that the actual rendered output includes:
- `@context: "https://schema.org"`
- `@type` correctly set
- `name`, `description`, `url` populated from real data (not hardcoded)
- For MedicalTest: `usesDevice`, `normalRange` where available

### Task 7.2 — Sitemap and index pages
Check if `app/blog/page.tsx` and `app/calculators/page.tsx` are reachable and indexed.
Check `app/sitemap.ts` or `app/sitemap.xml` — ensure blog and calculator pages are listed.
If the sitemap generator doesn't include blog slugs, add them.

### Task 7.3 — Internal linking
Add internal links between related pages:
- MCV blog article → MCV parameter page → MCH parameter page
- MCH blog article → MCH parameter page → MCV parameter page
- TSH blog article → TSH parameter page → T4/T3 parameter pages (if they exist)
- A1C calculator → Glucose parameter page → HbA1c parameter page (if it exists)
- All blog articles should link to the main upload CTA at `/enter-results`

---

## PHASE 8 — New opportunities (research + implement)

### Task 8.1 — Identify 3 more blog article targets
Using the pattern of the existing blog articles, identify and create content for 3 more high-opportunity keywords.

Research criteria:
- Search volume 500–5,000 (not too competitive)
- Difficulty under 35
- Interpretation intent (what does X mean, X blood test, X levels)
- Not already covered by existing parameter or blog pages

Suggested candidates to investigate (create the ones with best evidence):
1. "eGFR blood test" — kidney function, very high intent
2. "ferritin blood test" — iron stores, commonly ordered
3. "neutrophil count" — WBC differential, frequently confused
4. "platelet count low" — high intent, worried audience
5. "bilirubin blood test" — liver function, commonly ordered

For each article created:
- Follow the same TypeScript pattern as `content/blog/mcv.ts`
- Create the page component following `app/blog/mcv-blood-test/page.tsx`
- Register in `app/blog/page.tsx`
- Run `npm run verify:content`

### Task 8.2 — People Also Ask (FAQ) enrichment
Google's People Also Ask boxes are a free ranking opportunity. For each existing and new page, ensure the FAQ section answers the most common PAA questions for that parameter.

Common PAA patterns for lab result pages:
- "What does [high/low] X mean?"
- "What causes [high/low] X?"
- "Is [high/low] X dangerous?"
- "What should I do if my X is [high/low]?"
- "What is a normal X level?"

Verify that every FAQ answer:
- Is ≤4 sentences (paragraph limit)
- Has no sentence >25 words
- Uses no banned jargon without gloss
- Passes `npm run verify:content`

### Task 8.3 — LLM.txt and AI visibility
Check if `public/llms.txt` exists. If not, the `npm run gen:llms` script should generate it.
Run `npm run gen:llms` and verify the output covers:
- Site purpose and scope
- Key parameter pages
- Blog articles
- Calculators
- Privacy and disclaimer language

LLM.txt helps AI assistants (ChatGPT, Perplexity, Gemini) cite readmyreport.com when answering questions about lab results — this is free AEO (Answer Engine Optimization).

---

## PHASE 9 — Final verification and commit

### Task 9.1 — Full verification pass
Run all verifiers and fix every error:
```bash
npm run verify:content
npm run typecheck
npm run lint
npm run test
```

Fix any failures before proceeding.

### Task 9.2 — Staging build test
```bash
npm run build
```
Fix any build errors.

### Task 9.3 — Final commit
Commit all changes with a summary message covering what was done.
Format:
```
feat(seo): SEO sprint — blog articles, calculators, schema, multilingual

- Expanded MPV and MCV parameter content
- Added/expanded MCH, MCV, TSH blog articles
- Created TSH parameter page content
- Completed A1C calculator
- Improved /enter-results landing page
- Added Telugu and Malayalam glossary translations
- Enriched schema markup across parameter and blog pages
- Added TSH, eGFR, ferritin blog articles
- FAQ enrichment for PAA targeting
- Sitemap and internal linking improvements

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
```

---

## WORK ORDER SUMMARY

Execute phases in order. Do not skip a phase due to uncertainty — read the existing files first, then act.

| Phase | Tasks | Priority |
|-------|-------|----------|
| 1 | On-page fixes: MPV, MCV | Immediate |
| 2 | Blog: MCV expand, MCH expand, TSH new | High |
| 3 | Parameter: TSH | High |
| 4 | Calculator: A1C | High |
| 5 | Landing: /enter-results | Medium |
| 6 | Multilingual: Telugu, Malayalam | Medium |
| 7 | Technical: Schema, sitemap, internal links | Medium |
| 8 | New opportunities: 3 blog articles, FAQ, LLM.txt | High |
| 9 | Verify + build + commit | Required |

After completing all phases, write a report to `SEO_SPRINT_REPORT.md` summarising:
- What was done
- What was skipped and why
- Any content guardrail violations found and fixed
- Remaining items for the next sprint

---

## PHASE 10 — Multilingual blog articles

The site already has parameter pages in 9 languages (hi, te, ml, kn, ta, ar, bn, es, pt) but blog articles are **English-only**. Multilingual blog articles capture high-volume searches like "mcv blood test in hindi", "ferritin test kya hota hai", "थायराइड टेस्ट" that parameter pages can't rank for because they're not article-format content.

### Task 10.1 — Hindi blog index + article stubs
**Target keywords:** "blood test in hindi" (high vol), "mcv test in hindi", "hemoglobin test hindi", "tsh test meaning in hindi"

Check if `app/hi/blog/` directory exists. If not, create the directory and an index page.

For each of the following, create a Hindi-language blog content file and page:
1. **`content/blog/hi-mcv.ts`** + **`app/hi/blog/mcv-blood-test/page.tsx`**
   - Target keyword: "mcv blood test in hindi" / "mcv kya hota hai"
   - Article: full Hindi translation/adaptation of the MCV article
   - Add `hreflang` tags linking to the English version at `/blog/mcv-blood-test/`
   - Add `lang="hi"` on the `<html>` element
   - MedicalWebPage schema with `inLanguage: "hi"`

2. **`content/blog/hi-tsh.ts`** + **`app/hi/blog/tsh-blood-test/page.tsx`**
   - Target keyword: "tsh test in hindi" / "थायराइड स्टिमुलेटिंग हार्मोन"
   - Full Hindi adaptation of the TSH article
   - hreflang to `/blog/tsh-blood-test/`

3. **`content/blog/hi-hemoglobin.ts`** + **`app/hi/blog/hemoglobin-blood-test/page.tsx`**
   - Target keyword: "hemoglobin kya hota hai" / "हीमोग्लोबिन की कमी"
   - New article (no English equivalent exists yet) targeting low-haemoglobin questions in Hindi

For each article, the content file must:
- Export a `BlogArticle` object (same type as `content/blog/mcv.ts`)
- Have all section strings in Hindi (Devanagari script)
- Have English values for `slug`, `publishedAt`, `author`, `tags` fields
- Have Hindi values for `title`, `metaDescription`, all section `heading` and `body` fields
- Pass `npm run verify:content` — content guardrails apply to ALL languages

**Hindi content quality requirements:**
- Use plain, non-medical Hindi (avoid heavy Sanskrit terms without explanation)
- Never use "diagnose" in any form without a disclaimer
- Keep sentences under 25 words (rule applies cross-language by word count)
- Include a note: "यह जानकारी डॉक्टर की सलाह का विकल्प नहीं है" (This information is not a substitute for a doctor's advice)

Register all three articles in `app/hi/blog/page.tsx` ARTICLES array (create that file if it doesn't exist, following the pattern of `app/blog/page.tsx`).

Run `npm run verify:content` after.

### Task 10.2 — Telugu blog index + article stubs
**Target keywords:** "blood test telugu", "mcv meaning in telugu", "hemoglobin test telugu lo"

Same structure as 10.1 but for Telugu (`app/te/blog/`):
1. **`content/blog/te-mcv.ts`** + **`app/te/blog/mcv-blood-test/page.tsx`**
   - Target keyword: "mcv blood test telugu" / "mcv అంటే ఏమిటి"
   - `hreflang` to `/blog/mcv-blood-test/`

2. **`content/blog/te-hemoglobin.ts`** + **`app/te/blog/hemoglobin-blood-test/page.tsx`**
   - Target keyword: "హీమోగ్లోబిన్ తక్కువగా ఉంది" / "hemoglobin low in telugu"
   - hreflang to English equivalent (create a stub `/blog/hemoglobin-blood-test/` if needed)

Telugu content requirements: same guardrails as 10.1, but in Telugu script. Include a note: "ఈ సమాచారం డాక్టర్ సలహాకు ప్రత్యామ్నాయం కాదు" (This information is not a substitute for a doctor's advice).

Register in `app/te/blog/page.tsx`.

### Task 10.3 — Add hreflang to existing multilingual parameter pages
The existing multilingual parameter pages in `/hi/parameters/`, `/te/parameters/` etc. must have `hreflang` alternate links pointing to the English canonical.

Check `app/hi/parameters/[slug]/page.tsx` — does its `<head>` include `<link rel="alternate" hreflang="hi" href="...">` and `<link rel="alternate" hreflang="x-default" href="...">` tags?

If not, add them. The canonical URL pattern is:
- English: `https://readmyreport.com/parameters/[slug]`
- Hindi: `https://readmyreport.com/hi/parameters/[slug]`
- Telugu: `https://readmyreport.com/te/parameters/[slug]`
- Malayalam: `https://readmyreport.com/ml/parameters/[slug]`

Apply the fix to all 9 language variants: hi, te, ml, kn, ta, ar, bn, es, pt.

This is a technical SEO fix that Google requires for multilingual pages to consolidate properly.

Run `npm run typecheck` after.

---

## PHASE 11 — New calculators

Calculators attract high-volume "how to calculate X" searches and anchor text backlinks. Each calculator gets its own dedicated URL, schema markup, and CTA.

### Task 11.1 — eGFR calculator
**Target keywords:** "egfr calculator" (very high vol), "kidney function calculator", "creatinine egfr calculator india"
**Files to create:**
- `content/calculators/egfr.ts` (content/data)
- `app/calculators/egfr/page.tsx`

The eGFR (estimated Glomerular Filtration Rate) calculator must:
- Use the **CKD-EPI 2021 equation** (race-free version, endorsed by KDIGO 2024)
- Inputs: Serum Creatinine (mg/dL or μmol/L — toggle), Age (years), Sex (male/female)
- Output: eGFR in mL/min/1.73m²
- CKD staging table (KDIGO 2024):
  - G1: ≥90 (Normal or high)
  - G2: 60–89 (Mildly decreased)
  - G3a: 45–59 (Mildly to moderately decreased)
  - G3b: 30–44 (Moderately to severely decreased)
  - G4: 15–29 (Severely decreased)
  - G5: <15 (Kidney failure)
- Calm disclaimer: "This calculator uses the CKD-EPI 2021 formula. It is not a diagnosis. Talk to your doctor about your result."
- CTA: "Upload your blood test report to see all your kidney markers together."
- Internal links to the Creatinine and urea parameter pages
- MedicalWebPage + MedicalDevice schema
- All content passes `npm run verify:content`

**CKD-EPI 2021 formula (race-free):**
```
eGFR = 142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^(−1.200) × 0.9938^Age × (1.012 if female)
where κ = 0.7 (female) or 0.9 (male), α = −0.241 (female) or −0.302 (male)
```

Register in `app/calculators/page.tsx` CALCULATORS array.
Run `npm run verify:content` after.

### Task 11.2 — Vitamin D dose context page (not a prescription calculator)
**Target keywords:** "vitamin d deficiency levels india" (high vol), "vitamin d test result meaning", "vitamin d insufficient range"
**Files to create:**
- `content/calculators/vitamin-d-levels.ts`
- `app/calculators/vitamin-d-levels/page.tsx`

This is NOT a dosing calculator (we cannot recommend doses). Instead, build a **Vitamin D Levels Explainer** that:
- Shows an interactive range visualiser: enter a Vitamin D result (ng/mL or nmol/L — toggle)
- Outputs where the result falls on the ICMR-NIN / Endocrine Society scale:
  - Severe deficiency: <12 ng/mL (<30 nmol/L)
  - Deficiency: 12–19 ng/mL (30–49 nmol/L)
  - Insufficiency: 20–29 ng/mL (50–74 nmol/L)
  - Sufficiency: 30–100 ng/mL (75–250 nmol/L)
  - Possible toxicity: >100 ng/mL (>250 nmol/L)
- Calm plain-language explanation of what each category means
- Note: "ICMR-NIN and Endocrine Society thresholds used. Optimal range may differ by lab and clinical context."
- Explicit: "This page does not recommend doses. Only your doctor can prescribe supplementation."
- CTA to upload report
- Internal links to Vitamin D parameter page and Vitamin D learn article
- MedicalWebPage schema

Register in `app/calculators/page.tsx`.
Run `npm run verify:content` after.

### Task 11.3 — Cholesterol ratio calculator
**Target keywords:** "cholesterol ratio calculator", "ldl hdl ratio calculator", "total cholesterol hdl ratio meaning"
**Files to create:**
- `content/calculators/cholesterol-ratio.ts`
- `app/calculators/cholesterol-ratio/page.tsx`

The calculator must:
- Inputs: Total Cholesterol (mg/dL or mmol/L — toggle), HDL (mg/dL), LDL (mg/dL), Triglycerides (mg/dL, optional)
- Outputs:
  - TC/HDL ratio with interpretation: Optimal <3.5, Borderline 3.5–5.0, High >5.0 (NCEP ATP III)
  - LDL/HDL ratio with interpretation: Optimal <2.0, Borderline 2.0–3.0, High >3.0
  - Non-HDL cholesterol if Triglycerides entered: Total − HDL
- Calm disclaimer: "These ratios are reference tools. Your doctor considers your full history alongside any single marker."
- CTA to upload a lipid panel report
- Internal links to LDL, HDL, Total Cholesterol parameter pages
- MedicalWebPage + MedicalDevice schema

Register in `app/calculators/page.tsx`.
Run `npm run verify:content` after.

---

## PHASE 12 — New learn articles (gap fill)

The learn section has 20+ articles but many high-traffic parameter keywords have no article. These are **conversion-funnel articles** — people searching "ferritin blood test meaning" are ready to upload a report. Each article should end with a CTA.

Check `content/learn/articles.ts`, `content/learn/articles-overnight2.ts`, and `content/learn/articles-seasonal.ts` for existing slugs before creating. Never duplicate.

### Task 12.1 — Ferritin article
**Target keyword:** "ferritin blood test" (high vol, interpretation intent)
**File:** Check if `content/learn/articles*.ts` already has a ferritin article. If not:
- **`content/learn/articles-sprint.ts`** (new file, same pattern as `articles-overnight2.ts`)
- Add a ferritin article to this new file

Article must cover:
- What ferritin is (iron storage protein, NOT iron itself)
- Normal ferritin range (12–300 ng/mL men, 12–150 ng/mL women — note lab variation)
- Low ferritin meaning: iron deficiency — the earliest sign, before anaemia develops
- High ferritin meaning: iron overload, infection, inflammation, liver disease (non-specific marker)
- Why ferritin is different from serum iron and TIBC
- When a doctor orders ferritin
- FAQ: at least 5 questions
- Internal links to serum iron, haemoglobin, and the iron-rich foods page

Export the new file and import it into `content/learn/articles.ts` (spread into the main array).
Register in `app/learn/[category]/[slug]/` — check the routing pattern first.
Run `npm run verify:content` after.

### Task 12.2 — D-dimer article
**Target keyword:** "d-dimer blood test" / "d dimer elevated meaning" (high concern, high intent)
**Add to `content/learn/articles-sprint.ts`**

Article must cover:
- What D-dimer is (protein fragment from blood clot breakdown)
- Normal D-dimer range (<0.5 mg/L FEU — note lab variation)
- High D-dimer meaning: does NOT diagnose a clot — many causes raise it
- Common non-clot causes: recent surgery, infection, pregnancy, cancer, age
- When a doctor orders D-dimer (clinical context matters)
- What happens if D-dimer is high: further imaging (Doppler, CT-PA) is typically needed
- Calming framing: most high D-dimer results have a benign explanation when reviewed in context
- FAQ: at least 5 questions
- Internal links to PT/INR and aPTT parameter pages (coagulation cluster)

Run `npm run verify:content` after.

### Task 12.3 — Cortisol blood test article
**Target keyword:** "cortisol blood test" / "cortisol levels meaning" (high intent)
**Add to `content/learn/articles-sprint.ts`**

Article must cover:
- What cortisol is (stress hormone, produced by adrenal glands)
- Normal cortisol range (morning: 138–690 nmol/L — the standard time for the test)
- Why morning timing matters for the cortisol test
- High cortisol meaning: Cushing's syndrome, stress, illness — interpretation depends on clinical context
- Low cortisol meaning: adrenal insufficiency — requires further workup
- FAQ: at least 5 questions
- Internal links to ACTH (if parameter page exists) and the hormones parameter cluster

Run `npm run verify:content` after.

### Task 12.4 — Testosterone blood test article
**Target keyword:** "testosterone blood test" / "low testosterone levels in blood test" (male health, high vol)
**Add to `content/learn/articles-sprint.ts`**

Article must cover:
- What a testosterone blood test measures (total testosterone, free testosterone)
- Normal ranges (men: 10.4–34.7 nmol/L; women: 0.3–1.7 nmol/L — note lab variation)
- Why low testosterone levels are ordered (fatigue, low libido, muscle loss)
- High testosterone in women: PCOS screening context
- FAQ: at least 5 questions
- Internal links to LH, FSH, and SHBG parameter pages (if they exist)

Run `npm run verify:content` after.

### Task 12.5 — Understand comparisons: add missing pairs
**Check:** `content/understand/comparisons.ts` has LDL vs HDL, TSH vs T4, HbA1c vs Fasting Glucose. What's missing?

Add these comparison pages (following the exact structure of existing comparisons):
1. **ALT vs AST** (`understand/alt-vs-ast`) — frequently confused liver enzymes
   - Keyword: "alt vs ast blood test" / "sgpt vs sgot difference"
   - paramA: `alt` (ALT/SGPT), paramB: `ast` (AST/SGOT)

2. **eGFR vs Creatinine** (`understand/egfr-vs-creatinine`) — kidney function pair
   - Keyword: "egfr vs creatinine difference"
   - paramA: `creatinine`, paramB: `egfr`

3. **T3 vs T4** (`understand/t3-vs-t4`) — thyroid pair that complements TSH vs T4
   - Keyword: "t3 vs t4 blood test difference"
   - paramA: `total-t3`, paramB: `total-t4`

For each comparison, follow the exact TypeScript structure in `content/understand/comparisons.ts`. The `rows` array must have 4 aspect rows. The `faqs` array must have 4 questions. All content passes `npm run verify:content`.

---

## PHASE 13 — Free → Paid conversion optimisation

Acquiring paid users is the stated business priority. These tasks improve the funnel from free users who have used their 2 free reports.

### Task 13.1 — Pricing page FAQ expansion
**File:** `app/(marketing)/pricing/page.tsx`

Read the current pricing page. Add or expand the FAQ section to include:
1. "What happens after I use my 2 free reports?" — be specific: they can still view old reports but can't process new ones; upgrade unlocks unlimited
2. "Can I cancel at any time?" — reassurance question (yes, no long-term contract)
3. "What is Meera AI?" — brief description linking to `/meera` page
4. "Can I use ReadMyReport for my family?" — yes, up to 4 family profiles on Pro plan
5. "Is my health data safe?" — point to the privacy policy, mention originals deleted within seconds
6. "What does the doctor visit PDF include?" — brief description of the PDF feature

FAQPage schema must be updated to include the new questions.
Run `npm run verify:content` after. Run `npm run typecheck` after.

### Task 13.2 — Meera page CTA improvements
**File:** `app/(marketing)/meera/page.tsx`

Read the current Meera page. The goal is to convert visitors who land here from "AI health assistant" searches into Pro subscribers.

Improvements to make:
- Add a **sample conversation** section showing what Meera can answer (e.g., "Why is my ferritin low even though my haemoglobin is normal?") — this is a powerful SEO signal for "ask about blood test results" queries
- Add a **comparison table**: what you can ask with Free vs what you can ask with Pro (Meera is Pro-only)
- Add a **CTA button** above the fold: "Try ReadMyReport free — 2 reports included"
- Add a secondary CTA below the fold: "Upgrade to Pro to unlock Meera AI"
- Add `SoftwareApplication` or `WebApplication` schema for Meera AI feature

All copy must pass `npm run verify:content`.

### Task 13.3 — Annual review marketing page
**Target keyword:** "annual blood test review india" (low competition), "yearly blood test comparison"
**File:** Check if `app/annual-review/` exists as a PUBLIC (marketing) route separate from `app/(app)/annual-review/` (the authenticated route)

The app has an annual review feature for Pro users. It likely has no public-facing marketing/SEO page.

Create:
- `app/(marketing)/annual-review/page.tsx` — a public marketing page for this feature

The page must:
- H1: "Your Annual Blood Test Review" (or similar compelling title)
- Explain what an annual review does: compares results across multiple reports over 12 months, spots trends
- Target: "how to track blood test results over time", "blood test comparison year on year"
- Show a mock/example of a trend (e.g., haemoglobin improving over 3 reports)
- Pro-only feature badge + CTA: "Upload your first report to start tracking"
- FAQ section: "How many reports do I need?" (at least 2), "What trends does it show?", "Is this for diagnosed conditions?"
- BreadcrumbList + WebPage schema
- Run `npm run verify:content`

### Task 13.4 — After-free-report upsell page
**Target keyword:** "read my blood test report online" (commercial intent), "blood test report explainer online"
**Check:** When a free user exhausts their 2 free reports, where are they redirected? Find the route.

Likely in `app/(app)/dashboard/page.tsx` or `app/results/[id]/page.tsx` — find the "upgrade" prompt.

Improve the upsell messaging:
- Current message is probably generic. Replace with specific benefit statements:
  - "You've unlocked what your last report means. Now see how it compares to your previous one."
  - "Ask Meera why your ferritin is low even though your haemoglobin is normal."
  - "Get a 1-page PDF to share with your doctor at your next appointment."
- Each benefit should be a concrete, specific sentence (no vague "unlimited access" language)
- Include a "What you get with Pro" summary (3–4 bullet points max)
- CTA: "Upgrade to Pro — ₹X/month"

Run `npm run verify:content` after.

---

## PHASE 14 — Trust and E-E-A-T (Expertise, Experience, Authority, Trust)

Google's E-E-A-T guidelines require health sites to demonstrate medical expertise. These tasks improve trust signals.

### Task 14.1 — About/editorial policy page audit
**File:** `app/about/editorial-policy/page.tsx`

Read the current editorial policy page. It must have:
- Clear statement that content is reviewed by a qualified medical professional
- Description of the review process (what gets reviewed, how often)
- Last-reviewed dates (the existing parameter pages already have `lastReviewed` fields — confirm the editorial policy page references this)
- Contact email for factual corrections
- MedicalOrganization or WebPage + BreadcrumbList schema

If any of these are missing, add them.

### Task 14.2 — Medical safety page audit
**File:** `app/about/medical-safety/page.tsx`

Read the current page. It should address:
- What ReadMyReport does NOT do (diagnose, prescribe, replace a doctor)
- How the site handles uncertain or borderline results (calmly, with "discuss with your doctor")
- Emergency guidance: "If you have symptoms that concern you, seek medical attention immediately"
- Link to editorial policy and methodology pages

If thin, expand it. Add `MedicalOrganization` schema with `medicalSpecialty` omitted (it's not a specialty practice) and `description` explaining the platform.

### Task 14.3 — Methodology page audit
**File:** `app/about/methodology/page.tsx`

Read the current methodology page. It should explain:
- Where reference ranges come from (ICMR-NIN, WHO, ADA, BSH — the same sources used in parameter data files)
- How the site handles lab-specific range variation
- How the AI interpretation works at a high level (without revealing proprietary details)
- The "last reviewed" process for content updates

If thin, expand with specifics. The methodology page is a strong E-E-A-T signal — it's often cited in ranking decisions for health content.

### Task 14.4 — About page — add team/reviewer section
**Check:** Does `app/about/page.tsx` exist? If yes, read it.

Add (or improve if already exists):
- A "Medical Review" section: "Our content is reviewed by qualified medical professionals. We follow ICMR-NIN, WHO, ADA, and British Society for Haematology guidelines."
- Link to the editorial policy page
- Brief origin story (1–2 sentences): "ReadMyReport was built by people who wanted to understand their own lab reports. We believe health information should be clear, honest, and always tell you to talk to your doctor."

This is a human story that improves trust and can get cited by bloggers and journalists.

---

## PHASE 15 — Backlink acquisition prep

Backlinks are the #1 off-page ranking factor. These tasks create ready-to-use assets for earning them organically.

### Task 15.1 — Show HN draft (Hacker News)
**File to create:** `SEO_BACKLINK_ASSETS/show-hn-draft.md`

Write a Show HN post targeting the HN audience (technical, skeptical, appreciate honesty).

The post must:
- Title: "Show HN: I built a blood test report explainer — it tells you what your results mean in plain English" (≤80 chars)
- Opening paragraph (3–4 sentences): what the product does, who it's for, what makes it different from ChatGPT/Gemini (the site has a dedicated comparison page at `/why-readmyreport` — reference it)
- Honest technical details: Next.js + Cloudflare Workers, plain-language guardrails, content verified against ICMR-NIN/WHO/ADA guidelines
- Honest limitations: what it doesn't do (diagnose, replace a doctor)
- Call to try it: upload a sample blood test report
- Link: `https://readmyreport.com`

Tone: honest, direct, no marketing speak. HN audience hates marketing. Lead with the problem you solved for yourself.

### Task 15.2 — Product Hunt listing copy
**File to create:** `SEO_BACKLINK_ASSETS/product-hunt-listing.md`

Write a Product Hunt listing for ReadMyReport:
- Tagline (60 chars max): clear, benefit-first, no "AI-powered" buzzwords
- Description (260 chars): what it does, for whom, key differentiator
- Topics: Health, Productivity, Healthcare
- Maker comment (500 words): tell the origin story, explain the technology, be honest about what it won't do, invite questions about the approach

Product Hunt links back to the product — a frontpage feature drives thousands of signups.

### Task 15.3 — Reddit answer templates
**File to create:** `SEO_BACKLINK_ASSETS/reddit-templates.md`

Write 5 genuine, helpful Reddit answer templates for common questions in:
- r/bloodwork
- r/IndiaHealth
- r/HealthyIndia
- r/diabetes
- r/PCOS

Questions to answer:
1. "My haemoglobin is 10.5 — should I be worried?"
   - Answer template: calm, explain what haemoglobin measures, common causes of mild anaemia in India (iron, B12), when to see a doctor, link to readmyreport.com naturally ("there's a site that explains lab results in plain English...")

2. "What does high creatinine in blood test mean?"
   - Answer template: explain creatinine and eGFR, when elevated is concerning vs benign, natural mention of the site

3. "TSH is 6.8 — is that bad?"
   - Answer template: explain TSH scale, 6.8 is above normal but not extreme, needs repeat + clinical context, mention readmyreport.com for understanding what other thyroid markers mean

4. "My PCOS blood test came back — LH:FSH ratio is 3:1 — what does this mean?"
   - Answer template: explain LH:FSH ratio in PCOS context, it's one piece of the picture, link to the site

5. "I got a blood test done in India and all the abbreviations are different — help!"
   - Answer template: explain CBP vs CBC, SGPT vs ALT, etc., link to readmyreport.com as the tool for Indian lab reports

Each template must:
- Be genuine and helpful even if the user doesn't visit the site
- Mention readmyreport.com naturally, once, not spammily
- Be under 300 words
- Include a note: "Disclose that you're affiliated with readmyreport.com per Reddit rules"

### Task 15.4 — Quora answer templates
**File to create:** `SEO_BACKLINK_ASSETS/quora-templates.md`

Write 3 Quora answer templates for high-traffic health questions:
1. "What does it mean when your doctor says your blood report is abnormal?"
2. "How do I read my CBC blood test results?"
3. "What is a normal HbA1c level for an Indian adult?"

Each answer must be 400–600 words, structured as:
- Direct answer first (no preamble)
- Explanation with specific numbers and context
- When to follow up with a doctor
- Natural mention of readmyreport.com once: "If you want to understand your specific results, [readmyreport.com] explains blood test results in plain language and cross-references Indian lab reference ranges."

Quora ranks well in Google for health questions — a good answer can drive consistent referral traffic.

### Task 15.5 — Medical directory / citation opportunities
**File to create:** `SEO_BACKLINK_ASSETS/citation-targets.md`

Research and list 10 high-DA directories and health information sites that accept submissions from health tools:
- Look for Indian health portals, medical education sites, and consumer health directories
- For each, note: site name, DA (estimate), submission type (free/paid), URL to submission page
- Prioritise free submissions with high authority

Include a note on each: "Submit ReadMyReport as a health education tool that helps patients understand lab results."

---

## PHASE 16 — Foods hub expansion

The foods section has hubs for iron, B12, vitamin D, calcium, magnesium, and overnight2 nutrients (zinc, potassium, etc.). These pages rank for "foods rich in X" searches and can feed paid conversion.

### Task 16.1 — Foods hub for folate
**Target keyword:** "folate rich foods india" / "folic acid foods vegetarian"
**Check:** Does `content/foods/hubs-overnight2.ts` include folate? If yes, review and improve it. If not, create it.

A folate foods hub must:
- Follow the exact structure of `content/foods/iron.ts` (NutrientHub type)
- Top folate sources for Indian diets: green leafy vegetables, lentils, chickpeas, peanuts, amaranth, drumstick leaves, citrus
- All per-100g figures cited to ICMR-NIN or USDA
- Link to the folate/folic acid parameter page (check the slug in `content/parameters/facts/vitamins-minerals.json`)
- `paramSlug`: the folate parameter slug
- `parameterSummary.picks`: top 5 folate foods with cited figures

Register in `content/foods/data.ts` FOOD_HUBS array.
Run `npm run verify:content` after.

### Task 16.2 — Add foods hub cross-links to parameter pages
The parameter pages for vitamins and minerals should show a "Foods rich in X" section when a foods hub exists for that nutrient.

Check `app/parameters/[slug]/page.tsx` — does it already render a FoodSummaryCard for all hubs, or only for the original 5 (iron, B12, D, calcium, magnesium)?

If the overnight2 hubs (zinc, potassium, etc.) don't get a card, fix the routing. The `SUMMARY_CARD_HUBS` set in `content/foods/data.ts` controls which parameters get the card — expand it if needed.

---

## PHASE 17 — Patterns and understand content expansion

### Task 17.1 — Identify missing pattern pages
**Check:** `content/patterns/data.ts` has ~20 patterns. `content/patterns/night6.ts` adds ~17 more. That's ~37 patterns total.

What high-traffic pattern combinations are missing? Candidates based on common search queries:
1. "high crp low vitamin d" — common combination in Indian adults
2. "high tsh normal t4" — subclinical hypothyroidism, very common search
3. "low potassium low magnesium" — electrolyte pattern
4. "high bilirubin normal alt" — Gilbert's syndrome pattern

For each missing pattern that has a logical clinical grouping, create a pattern entry following the exact structure in `content/patterns/data.ts`.

Each pattern must have:
- `slug`: kebab-case
- `patternName`: plain-language name
- `params`: array of parameter slugs included in the pattern
- `comfortNote`: reassuring opening
- `commonCauses`: benign causes first, clinical causes second
- `cannotDetermine`: what cannot be concluded from this combination alone
- `faqs`: at least 3 questions

Add to either `data.ts` or a new `content/patterns/sprint.ts` file (import and spread into PATTERN_PAGES).

Run `npm run verify:content` after.

### Task 17.2 — Understand landings: add missing parameters
**Check:** `content/understand/landings.ts` has understand landing pages for major parameters. What's missing?

Common searches that may not have an understand landing yet:
- "understanding ferritin results"
- "understanding d-dimer results"
- "understanding cortisol test results"
- "understanding free t3 results"
- "understanding PSA results"

For each missing landing, add an `UnderstandLanding` entry to `content/understand/landings.ts` following the existing pattern. The `intro`, `affects`, and `extraFaqs` fields must be in plain language and pass content guardrails.

Run `npm run verify:content` after.

---

## UPDATED PHASE 9 — Final verification and commit

### Task 9.1 — Full verification pass
Run all verifiers and fix every error:
```bash
npm run verify:content
npm run typecheck
npm run lint
npm run test
```

Fix any failures before proceeding.

### Task 9.2 — Sitemap update
Check `app/sitemap.ts` — ensure ALL new pages are listed:
- New Hindi and Telugu blog pages
- New calculator pages (eGFR, vitamin D levels, cholesterol ratio)
- New learn articles (ferritin, d-dimer, cortisol, testosterone)
- New annual review marketing page
- New understand comparison pages (ALT vs AST, eGFR vs creatinine, T3 vs T4)

### Task 9.3 — Staging build test
```bash
npm run build
```
Fix any build errors.

### Task 9.4 — Final commit
Commit all changes with a summary message covering what was done:
```
feat(seo): extended SEO sprint — multilingual blog, calculators, learn articles, conversion

- Added Hindi blog index + 3 Hindi blog articles (MCV, TSH, haemoglobin)
- Added Telugu blog index + 2 Telugu blog articles (MCV, haemoglobin)
- Added hreflang tags to all multilingual parameter pages (9 languages)
- Created eGFR calculator (CKD-EPI 2021, with CKD staging)
- Created Vitamin D levels explainer calculator
- Created Cholesterol ratio calculator (TC/HDL, LDL/HDL)
- Added 4 new learn articles: ferritin, D-dimer, cortisol, testosterone
- Added 3 understand comparison pages: ALT vs AST, eGFR vs creatinine, T3 vs T4
- Expanded pricing page FAQ (6 new questions) with updated FAQPage schema
- Improved Meera page with sample conversation and comparison table
- Created annual review marketing page
- Improved upsell messaging for free→paid flow
- Audited and improved editorial policy, medical safety, methodology pages
- Added about page team/reviewer section
- Created backlink acquisition assets: Show HN draft, Product Hunt listing, Reddit templates, Quora templates
- Checked and expanded foods hub cross-links to parameter pages
- Added missing pattern pages for high-traffic combinations
- Added missing understand landing pages for ferritin, D-dimer, cortisol, PSA

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XcwzEiEodfZYqb1CHqmeEp
```

---

## UPDATED WORK ORDER SUMMARY

Execute phases in order. Do not skip a phase due to uncertainty — read the existing files first, then act.

| Phase | Tasks | Est. Time | Priority |
|-------|-------|-----------|----------|
| 1 | On-page fixes: MPV, MCV | 20 min | Immediate |
| 2 | Blog: MCV expand, MCH expand, TSH new | 45 min | High |
| 3 | Parameter: TSH | 15 min | High |
| 4 | Calculator: A1C | 20 min | High |
| 5 | Landing: /enter-results | 20 min | Medium |
| 6 | Multilingual glossary: Telugu, Malayalam | 30 min | Medium |
| 7 | Technical: Schema, sitemap, internal links | 30 min | Medium |
| 8 | New opportunities: 3 blog articles, FAQ, LLM.txt | 60 min | High |
| 9 | Verify + build + commit (first pass) | 20 min | Required |
| 10 | Multilingual blog articles: Hindi, Telugu | 90 min | High |
| 11 | New calculators: eGFR, Vitamin D, Cholesterol ratio | 90 min | High |
| 12 | Learn articles: ferritin, D-dimer, cortisol, testosterone + understand comparisons | 60 min | High |
| 13 | Free→paid conversion: pricing FAQ, Meera page, annual review page, upsell | 60 min | High |
| 14 | Trust/E-E-A-T: editorial policy, medical safety, methodology, about page | 30 min | Medium |
| 15 | Backlink assets: Show HN, Product Hunt, Reddit, Quora, citation targets | 60 min | Medium |
| 16 | Foods hub: folate, cross-links fix | 30 min | Low |
| 17 | Patterns + understand: missing pages | 45 min | Low |
| 9 (final) | Full verify + build + final commit | 20 min | Required |

**Total estimated time: 10–12 hours**

After completing all phases, write a report to `SEO_SPRINT_REPORT.md` summarising:
- What was done
- What was skipped and why
- Any content guardrail violations found and fixed
- Remaining items for the next sprint
