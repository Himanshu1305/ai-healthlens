# SEO Sprint — ReadMyReport (ai-healthlens repo)
# Estimated runtime: 6–8 hours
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
