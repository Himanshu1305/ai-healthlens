# SEO Sprint 1 — Code & Content
# Estimated runtime: 5–6 hours
# Goal: highest-ROI SEO tasks — conversion pages first, then content, then technical

---

## RULES — read before writing a single line

1. Read `AGENTS.md` and `PROJECT_CONTEXT.md` before writing any code.
2. Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code.
3. `scrub.ts`, `flagging.ts`, `pii-strip.ts` are **FROZEN** — never modify them.
4. Never `git add -A`. Stage files individually.
5. After EVERY task: run `npm run verify:content && npm run typecheck`. If either fails, **stop, fix the errors, and do not move to the next task until both pass**. Do not silently skip to the next task.
6. Never use `npx wrangler` — always `./node_modules/.bin/wrangler`.
7. All PRs: **DO NOT MERGE** until visual review.
8. Commit after each completed phase with a descriptive message.

### Architecture quick-ref

| Thing | Location |
|-------|----------|
| Parameter content | `content/parameters/facts/*.json` |
| Blog articles | `content/blog/*.ts` → register in `app/blog/page.tsx` |
| Calculator pages | `app/calculators/[name]/page.tsx` → register in `app/calculators/page.tsx` |
| Learn articles | `content/learn/articles*.ts` → check all files before creating |
| Understand landings | `content/understand/landings.ts` |
| Understand comparisons | `content/understand/comparisons.ts` |
| Foods hubs | `content/foods/data.ts` |
| Pattern pages | `content/patterns/data.ts`, `content/patterns/night6.ts` |
| SEO schema helpers | `lib/seo/jsonld.ts` |
| Canonical URL base | `lib/brand.ts` → `brand.deployedUrl` |
| Plain-language limits | `lib/content/plain-language.ts` → sentences ≤25 words, paragraphs ≤4 sentences |

---

## PHASE A — Free → Paid conversion (do this first)

This is the highest business priority. Every task here has a direct path to paid subscribers.

### Task A.1 — Pricing page FAQ expansion
**File:** `app/(marketing)/pricing/page.tsx`

Read the file. Add or expand the FAQ section with these 6 questions if missing:
1. "What happens after I use my 2 free reports?" — be specific: they can still view old reports but can't process new ones; upgrade unlocks unlimited
2. "What is Meera AI?" — brief description linking to `/meera`
3. "Can I cancel at any time?" — yes, no long-term contract
4. "Can I use ReadMyReport for my family?" — yes, up to 4 family profiles on Pro plan
5. "Is my health data safe?" — originals deleted within seconds, link to privacy policy
6. "What does the doctor visit PDF include?" — brief description of the PDF feature

Update the `FAQPage` JSON-LD schema to include all new questions.

Run `npm run verify:content && npm run typecheck`. Fix all errors before proceeding.

### Task A.2 — Meera page CTA improvements
**File:** `app/(marketing)/meera/page.tsx`

Read the file. Make these improvements:
- Add a **sample conversation** section showing one real exchange (e.g., Q: "Why is my ferritin low even though my haemoglobin is normal?" → A showing what Meera explains). This is a powerful SEO signal for "ask about blood test results" queries.
- Add a **Free vs Pro comparison**: what you can ask with a free account vs Pro (Meera is Pro-only). Use a simple 2-column table or list.
- Add a CTA button above the fold: "Try ReadMyReport free — 2 reports included"
- Add a secondary CTA below the fold: "Upgrade to Pro to unlock Meera AI"

Run `npm run verify:content && npm run typecheck`. Fix all errors.

### Task A.3 — Annual review marketing page (new)
**Target keywords:** "annual blood test review india", "yearly blood test comparison", "track blood test results over time"
**File to create:** `app/(marketing)/annual-review/page.tsx`

Check if this file already exists as a PUBLIC (marketing) route. The app has an authenticated annual review feature at `app/(app)/annual-review/` — we need a separate SEO-facing marketing page.

Create the page with:
- H1: "Your Annual Blood Test Review"
- Body: explains what an annual review does — compares results across multiple reports over 12 months, spots trends
- A simple visual/text example of a trend (e.g., "Report 1 → Report 2 → Report 3: haemoglobin improving from 10.2 → 11.4 → 12.1 g/dL")
- Pro-only badge + CTA: "Upload your first report to start tracking"
- FAQ: "How many reports do I need?" (at least 2), "What trends does it show?", "Is this for diagnosed conditions only?"
- BreadcrumbList + WebPage schema
- Add to sitemap

Run `npm run verify:content && npm run typecheck`. Fix all errors.

Commit: `feat(conversion): pricing FAQ expansion, Meera CTA improvements, annual review marketing page`

---

## PHASE B — New calculators

Calculators attract high-volume "how to calculate X" searches. Each gets its own URL, schema, and CTA.

### Task B.1 — eGFR calculator
**Target keywords:** "egfr calculator", "kidney function calculator", "creatinine egfr calculator india"
**Files to create:**
- `app/calculators/egfr/page.tsx`

The calculator must:
- Use the **CKD-EPI 2021 equation** (race-free, KDIGO 2024 endorsed)
- Inputs: Serum Creatinine (mg/dL or μmol/L — toggle), Age (years), Sex (male/female)
- Output: eGFR in mL/min/1.73m² with CKD stage

**CKD-EPI 2021 formula:**
```
eGFR = 142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^(−1.200) × 0.9938^Age × (1.012 if female)
where κ = 0.7 (female) or 0.9 (male)
      α = −0.241 (female) or −0.302 (male)
```

**CKD staging (KDIGO 2024):**
- G1: ≥90 — Normal or high
- G2: 60–89 — Mildly decreased
- G3a: 45–59 — Mildly to moderately decreased
- G3b: 30–44 — Moderately to severely decreased
- G4: 15–29 — Severely decreased
- G5: <15 — Kidney failure

Disclaimer (required): "This calculator uses the CKD-EPI 2021 formula. It does not diagnose kidney disease. Talk to your doctor about your result."

CTA: "Upload your blood test report to see all your kidney markers together."

Internal links: Creatinine parameter page, Urea/BUN parameter page (check if they exist first).

Schema: MedicalWebPage + MedicalDevice.

Register in `app/calculators/page.tsx`.

Run `npm run verify:content && npm run typecheck`. Fix all errors.

### Task B.2 — Cholesterol ratio calculator
**Target keywords:** "cholesterol ratio calculator", "ldl hdl ratio calculator", "total cholesterol hdl ratio meaning"
**Files to create:** `app/calculators/cholesterol-ratio/page.tsx`

Inputs: Total Cholesterol (mg/dL or mmol/L — toggle), HDL (mg/dL), LDL (mg/dL), Triglycerides (mg/dL, optional)

Outputs:
- TC/HDL ratio — Optimal <3.5, Borderline 3.5–5.0, High >5.0 (NCEP ATP III)
- LDL/HDL ratio — Optimal <2.0, Borderline 2.0–3.0, High >3.0
- Non-HDL cholesterol (if Triglycerides entered): Total − HDL

Disclaimer: "These ratios are reference tools. Your doctor considers your full history alongside any single marker."

CTA: upload a lipid panel report.

Internal links: LDL, HDL, Total Cholesterol parameter pages (check slugs first).

Schema: MedicalWebPage + MedicalDevice.

Register in `app/calculators/page.tsx`.

Run `npm run verify:content && npm run typecheck`. Fix all errors.

Commit: `feat(calculators): eGFR (CKD-EPI 2021) and cholesterol ratio calculators`

---

## PHASE C — New learn articles

**Before creating any article:** check `content/learn/articles.ts`, `content/learn/articles-overnight2.ts`, and any other `articles-*.ts` files for existing slugs. Never duplicate.

If `content/learn/articles-sprint.ts` does not exist, create it. Import and spread it into the main articles array in `content/learn/articles.ts`.

### Task C.1 — Ferritin article
**Target keyword:** "ferritin blood test" / "low ferritin meaning"

Article must cover:
- What ferritin is (iron storage protein, NOT the same as serum iron)
- Normal range (12–300 ng/mL men, 12–150 ng/mL women — note lab variation)
- Low ferritin: earliest sign of iron deficiency, before anaemia develops
- High ferritin: iron overload, infection, inflammation, liver disease (non-specific — context matters)
- Difference from serum iron and TIBC
- FAQ: at least 5 questions
- Internal links: serum iron parameter page, haemoglobin parameter page, iron-rich foods hub page

Run `npm run verify:content`. Fix all errors.

### Task C.2 — D-dimer article
**Target keyword:** "d-dimer blood test" / "d dimer elevated meaning"

Article must cover:
- What D-dimer is (protein fragment from clot breakdown — NOT a clot itself)
- Normal range (<0.5 mg/L FEU — note lab variation)
- High D-dimer: does NOT diagnose a clot. Many causes raise it: surgery, infection, pregnancy, cancer, age
- What happens next if D-dimer is high: further imaging (Doppler ultrasound, CT-PA) is typically ordered
- Calming framing: most high results have a benign explanation when reviewed in context
- FAQ: at least 5 questions
- Internal links: PT/INR and aPTT parameter pages (check slugs first)

Run `npm run verify:content`. Fix all errors.

### Task C.3 — Understand comparison: ALT vs AST
**Target keyword:** "alt vs ast blood test" / "sgpt vs sgot difference"
**File:** `content/understand/comparisons.ts`

Add a new comparison entry following the exact structure of existing entries. Required fields:
- `slug`: `alt-vs-ast`
- `h1`: "ALT vs AST: What's the Difference?"
- `paramA`: ALT (SGPT) slug, `paramB`: AST (SGOT) slug — check actual slugs in parameter facts JSON first
- `rows`: 4 aspect rows (what it measures, normal range, what elevation means, how it's used)
- `whyBoth`: 2–3 sentences explaining why both are ordered together
- `faqs`: 4 questions
- `lastReviewed`: today's date

Run `npm run verify:content && npm run typecheck`. Fix all errors.

Commit: `feat(content): ferritin and d-dimer learn articles, ALT vs AST comparison page`

---

## PHASE D — On-page SEO fixes

### Task D.1 — MPV parameter
**File:** `content/parameters/facts/cbc.json`

- Expand `openingNote` to exactly 4 sentences. Plain language. Cover: what MPV stands for, what it measures, one practical takeaway.
- Ensure `inPlainWords` is ≤20 words, no digits, no parens.
- Improve `answerLede` for MPV high, low, and normal to be specific and calm.

Run `npm run verify:content`.

### Task D.2 — MCV parameter
**File:** `content/parameters/facts/cbc.json`

- Improve `inPlainWords`, `openingNote`, `answerLede` for each flag.
- Must cover: what MCV stands for, high MCV (B12/folate), low MCV (iron), "Worth discussing with your doctor."

Run `npm run verify:content`.

### Task D.3 — MCV blog article
**File:** `content/blog/mcv.ts`

Verify the existing article has: 6+ H2 sections, FAQ with ≥5 questions, 600+ words, internal links to MCV parameter page, B12, folate, iron. If thin, expand it.

Run `npm run verify:content`.

### Task D.4 — TSH blog article (new)
**Target keyword:** "tsh blood test" / "what does tsh mean in blood test"
**Files to create:** `content/blog/tsh.ts` + `app/blog/tsh-blood-test/page.tsx`

Follow the exact pattern of `content/blog/mcv.ts`. Cover:
- What TSH is (Thyroid Stimulating Hormone, produced by pituitary)
- Normal range (0.4–4.0 mIU/L, note lab variation)
- High TSH: hypothyroidism (underactive thyroid)
- Low TSH: hyperthyroidism (overactive thyroid)
- Symptoms for each
- When to see a doctor
- FAQ: ≥5 questions
- Internal links: T3, T4, Free T4 parameter pages (check slugs first)
- Schema: MedicalWebPage + MedicalTest

Register in `app/blog/page.tsx`.

Run `npm run verify:content && npm run typecheck`. Fix all errors.

Commit: `feat(seo): on-page fixes for MPV, MCV; TSH blog article`

---

## PHASE E — Technical SEO

### Task E.1 — Schema audit
Check `lib/seo/jsonld.ts`. Add missing schema types:
- `MedicalWebPage` — all parameter pages
- `MedicalTest` — all parameter pages
- `BreadcrumbList` — all pages
- `FAQPage` — blog articles and calculator pages with FAQ sections
- `MedicalDevice` — calculator pages

For each type, verify: `@context`, `@type`, `name`, `description`, `url` from real data (not hardcoded strings).

### Task E.2 — Sitemap
Check `app/sitemap.ts` or `app/sitemap.xml`. Ensure ALL new pages from this sprint are listed:
- New calculator pages (eGFR, cholesterol ratio)
- New blog article (TSH)
- New marketing page (annual review)
- New understand comparison page (ALT vs AST)

### Task E.3 — Internal linking
Add internal links:
- TSH blog → TSH parameter page → T3/T4 parameter pages
- eGFR calculator → Creatinine parameter page → Urea parameter page
- Cholesterol ratio calculator → LDL, HDL, Total Cholesterol parameter pages
- All new blog articles → `/enter-results` upload CTA

### Task E.4 — LLM.txt
Run `npm run gen:llms` (if the script exists). Verify `public/llms.txt` covers new pages. This helps AI assistants cite readmyreport.com in their answers — free AEO.

Commit: `feat(technical-seo): schema audit, sitemap update, internal linking, llms.txt`

---

## PHASE F — Final verification and report

### Task F.1 — Full verification pass
```bash
npm run verify:content
npm run typecheck
npm run lint
npm run test
npm run build
```
Fix every error. Do not commit if build fails.

### Task F.2 — Write sprint report
Create `SEO_SPRINT_1_REPORT.md` with:
- What was done (by phase)
- What was skipped and why
- Any content guardrail violations found and fixed
- Remaining items for Sprint 2

### Task F.3 — Final commit
```
feat(seo): Sprint 1 — conversion pages, eGFR + cholesterol calculators, ferritin + D-dimer articles, TSH blog, ALT vs AST comparison, schema + sitemap

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XcwzEiEodfZYqb1CHqmeEp
```

Push to `origin/develop`.

---

## EXECUTION ORDER SUMMARY

| Phase | Work | Why first |
|-------|------|-----------|
| A | Free→paid conversion | Direct path to revenue |
| B | Calculators (eGFR, cholesterol ratio) | High-volume keywords, link magnets |
| C | Learn articles + comparison page | Fills content gaps for high-intent searches |
| D | On-page fixes + TSH blog | Quick wins on existing rankings |
| E | Technical SEO | Compounds all above |
| F | Verify + report | Required |
