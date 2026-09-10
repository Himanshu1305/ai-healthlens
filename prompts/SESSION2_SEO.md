# ReadMyReport — Session 2: SEO/AEO/GEO Improvements

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any failure, log it in PROJECT_CONTEXT.md and move on.
Do not ask for approval at any point.

---

## CONTEXT

This session implements the SEO/AEO/GEO improvements identified by
ChatGPT, Gemini and Perplexity analyses. The goal: make ReadMyReport
the most extractable, citable health content on blood tests in
India and globally.

**Key research findings:**
- 44.2% of ChatGPT citations come from the first 30% of page text
- Answer-first formatting is the single highest-leverage change
- Pattern pages (/patterns/low-hb-low-mcv) are the biggest gap
- Romanised Indian search language is a major untapped opportunity
- MedicalWebPage schema with reviewedBy/lastReviewed is the
  critical schema signal for YMYL health content
- llms.txt needs a clear editorial and authority section

**What already exists (do not rebuild):**
- 151 English parameter pages with FAQs and citations
- JSON-LD structured data on parameter pages
- hreflang across 9 languages
- sitemap with 333+ URLs
- `cannotTellYou` field on parameter types
- Combination rules with `patternName` and `nextTests`
- `/understand/` cluster (28 landings + 12 conditions)
- `/parameters/[slug]/languages` hub pages

**FROZEN:** scrub.ts, flagging.ts, pii-strip.ts

---

## TASK 1 — Answer-first blocks on all 151 parameter pages

**The gap:** parameter pages currently open with "What is X?" prose.
AI systems cite the first 30% of page text. A direct answer block
at the top dramatically increases citation likelihood.

**The format for every parameter page:**

```
[Parameter name] ([also called: X, Y]) is a blood test that 
measures [what it measures in one plain sentence]. 

In most Indian laboratories, the reference range for [Parameter] 
in adults is [range] [unit] [source]. Results above or below this 
range are usually discussed with your doctor alongside your other 
results and symptoms.

[1 sentence on what being outside range may prompt a doctor to 
check — no diagnosis, no condition naming unless in a cannotTellYou 
context.]
```

This block is:
- 60-90 words
- Answer-first (the most common question answered immediately)
- Cited (the range carries its source inline)
- Safe (no diagnostic inference, no T2 violation)
- Distinct from the existing `inPlainWords`, `whatItIs`, `answerLede`
  (the page-duplication rule — check ≤3 shared consecutive words)

**Implementation:** add an `answerBlock` field to
`ParameterPageContent` and generate it deterministically from
existing cited data (name, aliases, rangeFact, citation). No
Gemini call needed — this is assembled from existing fields.

**Render** at the very top of the parameter page, before the H1
context section, in a distinct block with a subtle border or
background. It must be the first meaningful text on the page.

**TESTS:**
*Positive:* the answer block is the first text element on the
haemoglobin page; it contains the ICMR-NIN range; it is under 90
words.
*Negative:* no T2 violation; no condition named diagnostically;
passes verify:content 0/0; no page-duplication rule violation
(≤3 shared consecutive words with answerLede/whatItIs).
*Edge:* a parameter with no published Indian range uses the WHO/ADA
range with a note; a parameter with a direction (HDL higher is
better) states direction correctly.

Commit: `"task-1: answer-first blocks on all 151 parameter pages"`

---

## TASK 2 — Pattern pages cluster

**The gap:** users search "low hemoglobin low MCV" and find generic
articles. ReadMyReport should have the authoritative page on every
major blood test pattern.

**Build `/patterns/[slug]` pages** — 20 patterns to start:

**CBC patterns:**
1. `low-hemoglobin-low-mcv` — microcytic pattern
2. `low-hemoglobin-high-mcv` — macrocytic pattern
3. `low-hemoglobin-high-rdw` — anisocytosis pattern
4. `low-hemoglobin-normal-mcv` — normocytic pattern
5. `high-wbc-high-neutrophils` — neutrophilia pattern

**Thyroid patterns:**
6. `high-tsh-normal-ft4` — subclinical hypothyroid
7. `high-tsh-low-ft4` — overt hypothyroid
8. `low-tsh-high-ft4` — hyperthyroid
9. `high-tsh-high-anti-tpo` — autoimmune thyroid

**Diabetes/metabolic:**
10. `high-hba1c-normal-fasting-glucose`
11. `high-hba1c-high-triglycerides-low-hdl` — metabolic triad
12. `high-fasting-glucose-normal-hba1c`

**Liver:**
13. `high-alt-high-ggt` — alcohol/fatty liver
14. `high-alt-high-ast-high-bilirubin` — hepatocellular
15. `high-alp-high-ggt` — cholestatic

**Kidney:**
16. `normal-creatinine-low-egfr`
17. `high-creatinine-low-egfr`

**Iron:**
18. `low-ferritin-low-serum-iron-high-tibc`
19. `low-ferritin-normal-hemoglobin`

**Lipid:**
20. `high-ldl-high-triglycerides-low-hdl`

**Each pattern page must contain:**

- H1: "[Pattern description] — what it means when your [param1]
  is [direction] and [param2] is [direction]"
- Answer block (40-60 words): what this combination is and why
  doctors read them together — cited
- "What doctors look at" section: the named tests, with links to
  each parameter page
- "What this pattern cannot determine": explicitly what cannot be
  concluded — no diagnosis
- "Next tests a doctor may consider": the `nextTests` from the
  combination rule
- FAQs (minimum 4): real patient questions about this combination
- Links to each parameter page involved
- Links to the relevant panel page and condition page

**Content generation:** use Gemini for the FAQs and explanation
prose, grounded in the combination rules' existing cited data.
The `patternName` and `nextTests` from `COMBINATION_RULES` are the
factual anchors. No numbers invented. No diagnosis stated.

**URL:** `/patterns/[slug]`

**Add to sitemap and verify:seo.**

**TESTS:**
*Positive:* each pattern page returns 200; H1 describes the
combination; answer block under 60 words; links to parameter pages
resolve; appears in sitemap.
*Negative:* no T2 violation; no condition diagnosed; no medication;
verify:content 0/0 on all 20 pages.
*Edge:* a pattern with 3 parameters renders correctly at 390px;
internal links all resolve.

Commit: `"task-2: 20 pattern pages — CBC, thyroid, diabetes, liver, kidney, lipid"`

---

## TASK 3 — Condition → tests pages

**The gap:** users search "blood tests for diabetes" or "thyroid
test kya hota hai" and find generic listicles. A dedicated page
for each condition explaining which tests are commonly ordered and
why is a high-authority content type.

**Build `/conditions/[slug]` pages** for these 8 conditions:
- `diabetes` — HbA1c, fasting glucose, post-prandial glucose,
  C-peptide, urine albumin-creatinine ratio
- `thyroid-disorders` — TSH, free T4, free T3, anti-TPO
- `anaemia` — CBC, ferritin, serum iron, TIBC, B12, folate
- `pcos` — LH, FSH, testosterone, prolactin, insulin, HbA1c
- `fatty-liver` — ALT, AST, GGT, ALP, bilirubin, albumin
- `kidney-disease` — creatinine, eGFR, urea, urine ACR, electrolytes
- `heart-health` — lipid profile, hs-CRP, glucose, HbA1c
- `vitamin-deficiency` — vitamin D, vitamin B12, folate, iron

**Each condition page must contain:**
- H1: "Blood tests commonly used when evaluating [condition]"
- Answer block: what these tests help doctors understand — cited
- "Tests commonly ordered" — linked list to each parameter page
- "What these tests cannot determine alone" — explicit limitation
- "How these tests relate" — reference to the relevant pattern pages
- FAQs (minimum 5): real patient questions
- **NO diagnosis language** — "tests commonly used when evaluating"
  not "tests that diagnose"

**These pages already partially exist as `/understand/` pages.**
Check whether they exist before building new ones — extend the
existing ones rather than creating duplicates.

**TESTS:**
*Positive:* each condition page returns 200; all parameter links
resolve; appears in sitemap; linked from relevant parameter pages.
*Negative:* no diagnosis language; no T2 violation; verify:content
0/0.
*Edge:* PCOS page handles sensitivity correctly — no "you have PCOS"
language under any circumstance.

Commit: `"task-3: condition → tests pages"`

---

## TASK 4 — MedicalWebPage schema upgrade

**The gap:** parameter pages have Article and FAQPage schema but
not `MedicalWebPage` with `reviewedBy` and `lastReviewed` — the
specific signals AI engines check for YMYL health content.

**Update JSON-LD on every parameter page:**

```json
{
  "@context": "https://schema.org",
  "@type": "MedicalWebPage",
  "name": "[Parameter name] — Normal Range and Results Explained",
  "description": "[meta description]",
  "url": "[canonical URL]",
  "datePublished": "[lastReviewed date from facts]",
  "dateModified": "[lastReviewed date]",
  "lastReviewed": "[lastReviewed date]",
  "reviewedBy": {
    "@type": "Organization",
    "name": "ReadMyReport Medical Content Team",
    "url": "https://readmyreport.com/about"
  },
  "medicalAudience": {
    "@type": "MedicalAudience",
    "audienceType": "Patient"
  },
  "about": {
    "@type": "MedicalTest",
    "name": "[Parameter name]",
    "usedToDiagnose": []
  },
  "citation": [
    "[citations from the facts file]"
  ],
  "inLanguage": "en"
}
```

**Also add to pattern pages and condition pages.**

**Add `MedicalOrganization` to the homepage:**
```json
{
  "@type": "MedicalOrganization",
  "name": "ReadMyReport",
  "url": "https://readmyreport.com",
  "description": "Patient education platform for blood test results",
  "medicalSpecialty": "Laboratory Medicine"
}
```

**TESTS:**
*Positive:* JSON-LD on haemoglobin page contains MedicalWebPage
type; lastReviewed date is present; reviewedBy is present.
*Negative:* no invalid schema (validate with schema.org validator
output); usedToDiagnose is always empty (we never diagnose).
*Edge:* language pages carry `inLanguage` matching their language
code; Arabic page carries `dir: "rtl"` in the HTML.

Commit: `"task-4: MedicalWebPage schema on parameter, pattern, condition pages"`

---

## TASK 5 — Romanised Indian search phrases on Hindi pages

**The gap:** Indian users search in Roman Hindi constantly. "TSH
test kya hota hai", "hemoglobin kam kyu hota hai", "HbA1c kitna
hona chahiye" — these are enormous query volumes. The Hindi pages
don't naturally include these phrases.

**For each of the 15 Hindi parameter pages, add:**

A section in the FAQ naturally incorporating the most common
Romanized search query for that parameter. Do not stuff keywords —
write FAQ questions the way people actually search:

Examples:
- "TSH test kya hota hai aur normal range kya hai?"
- "Hemoglobin kam hone ka matlab kya hai?"
- "HbA1c kitna hona chahiye?"
- "Vitamin D ki kami se kya hota hai?"
- "Uric acid badhne par kya karna chahiye?"

**Implementation:** add one FAQ entry per Hindi page with the
Romanized question (in Latin script) as the question, and the
answer in Devanagari as the answer. This is natural — Indian users
often search in Roman script but read in Devanagari.

The question must be:
- A real search query, not a translated English FAQ
- Under 15 words
- Not a health claim question

**TESTS:**
*Positive:* each Hindi parameter page has at least one FAQ with a
Romanized question; the Devanagari answer is natural.
*Negative:* no banned Hindi phrase; no health claim; verify:content
0/0.
*Edge:* the Romanized question renders correctly in the FAQ schema.

Commit: `"task-5: Romanised search phrases on Hindi parameter pages"`

---

## TASK 6 — Editorial methodology and medical safety pages

**The gap:** high-trust health sites have explicit editorial
methodology pages. AI engines and users both check these. Without
them, ReadMyReport looks like a generic health content site.

**Build `/about/methodology` page:**

Sections:
- How we select sources (hierarchy: ICMR-NIN → WHO → ADA/RSSDI →
  peer-reviewed literature)
- How reference ranges are chosen (lab-specific vs guideline)
- What our AI does and does not do
- Where human oversight applies
- How we handle conflicting guidelines
- How pages are updated (lastReviewed dates)
- How to report an error (contact link)
- The T2 line — what we never say

**Build `/about/medical-safety` page:**

Sections:
- What ReadMyReport does (explain, educate, surface questions)
- What ReadMyReport does not do (diagnose, prescribe, replace a
  clinician)
- When to seek immediate care (a brief, carefully worded list of
  genuinely critical situations — not triggered by AI, medically
  reviewed thresholds)
- Privacy and data handling (summary with link to full policy)

**Add both pages to the footer and sitemap.**

**TESTS:**
*Positive:* both pages return 200; appear in sitemap; linked from
footer.
*Negative:* no T2 violation; no diagnostic claim; verify:content
0/0.
*Edge:* methodology page renders cleanly at 390px.

Commit: `"task-6: editorial methodology and medical safety pages"`

---

## TASK 7 — Extended llms.txt

**The gap:** `public/llms.txt` exists but is minimal. AI crawlers
use this to understand what the site is and what it covers.

**Rewrite `public/llms.txt`** with this structure:

```markdown
# ReadMyReport

> Patient education platform for blood test results. Explains what
> laboratory values mean, how tests relate to each other, and what
> questions to bring to a doctor. Educational only — not diagnosis,
> not medical advice, not a substitute for a clinician.

## Editorial standards
- All reference ranges cited to ICMR-NIN, WHO, ADA, RSSDI, KDIGO,
  AASLD, NCEP ATP III, or peer-reviewed literature
- No diagnostic inference — we explain what values are, not what
  conditions a person has
- Content reviewed on a rolling basis; lastReviewed dates on pages
- Sources: [methodology URL]

## Core guides
- [How to read a blood test report](URL)
- [Understanding reference ranges](URL)
- [Questions to ask your doctor](URL)

## Test panels
- [CBC — Complete Blood Count](URL)
- [LFT — Liver Function Test](URL)
- [KFT — Kidney Function Test](URL)
- [Lipid Profile](URL)
- [Thyroid Panel](URL)

## Parameter reference (top 20 by search volume)
- [Haemoglobin](URL): oxygen-carrying protein; range and patterns
- [HbA1c](URL): 3-month blood sugar average; ADA/RSSDI ranges
- [TSH](URL): thyroid-stimulating hormone; ATA ranges
- [LDL Cholesterol](URL): cardiovascular risk marker; NCEP ranges
- [Creatinine](URL): kidney filtration marker; KDIGO ranges
- [Vitamin D](URL): bone and immune health; ICMR ranges
- [Vitamin B12](URL): nerve function; BSH ranges
- [Ferritin](URL): iron stores; BSH ranges
- [ALT/SGPT](URL): liver enzyme; AASLD ranges
- [eGFR](URL): kidney function estimate; KDIGO staging
[... remaining top parameters ...]

## Pattern pages (multi-parameter combinations)
- [Low haemoglobin + low MCV](URL)
- [High TSH + normal free T4](URL)
- [High HbA1c + high triglycerides + low HDL](URL)
[... remaining patterns ...]

## Languages
- Hindi (हिंदी): 44 parameters — [index](URL)
- Telugu (తెలుగు): 44 parameters — [index](URL)
- Spanish (Español): 44 parameters — [index](URL)
- [all languages](URL)

## What this site does not do
- Does not diagnose medical conditions
- Does not recommend medications or treatments
- Does not replace clinical judgment
- Does not store reports beyond the user's session (unless opted in)
```

**TESTS:**
*Positive:* llms.txt accessible at readmyreport.com/llms.txt;
all URLs resolve; no marketing claims.
*Negative:* no diagnostic language; no invented authority claims.

Commit: `"task-7: extended llms.txt with editorial standards and content taxonomy"`

---

## TASK 8 — Internal linking audit and upgrade

**The gap:** ChatGPT identified that parameter pages need denser
internal linking to form a knowledge graph. Currently pages link
to the panel and food hub but not to pattern pages, condition pages,
or strongly related parameters.

**For the top 20 parameter pages, add:**

1. **"Read together with"** section — 3-5 related parameters with
   links (derived from the combination rules)
2. **"Relevant patterns"** section — links to pattern pages where
   this parameter appears
3. **"Relevant condition pages"** — links to condition pages where
   this parameter is commonly ordered

This creates the semantic network that makes the site behave like a
knowledge graph rather than a collection of articles.

**Add a "Related parameters" component** that renders these links
cleanly below the FAQ section.

**TESTS:**
*Positive:* haemoglobin page links to ferritin, MCV, vitamin B12;
links to the low-hemoglobin-low-mcv pattern page; links to the
anaemia condition page.
*Negative:* no broken links; all hrefs resolve 200.
*Edge:* a parameter with no pattern pages shows no pattern section;
renders cleanly at 390px.

Commit: `"task-8: internal linking — related parameters, patterns, conditions"`

---

## TASK 8B — Playwright journey and visual checks

**`e2e/session2.spec.ts`** — pageerror AND console-error listeners
from step 1, both viewports (390×844 and 1280×800).

*Part 1 — Answer-first blocks:*
1. Navigate to `/parameters/hemoglobin`
2. Assert the answer block is the FIRST text element `toBeVisible()`
3. Assert it contains a number (the reference range)
4. Assert it contains a citation source name
5. Assert the block is under 90 words (count words in element text)
6. `page.reload()` — assert it still renders

*Part 2 — Pattern pages:*
7. Navigate to `/patterns/low-hemoglobin-low-mcv`
8. Assert H1 `toBeVisible()` — describes the combination
9. Assert "cannot determine" section `toBeVisible()`
10. Assert links to haemoglobin and MCV parameter pages resolve 200
11. Assert the page appears in the sitemap
12. Navigate to `/patterns/high-tsh-normal-ft4`
13. Assert H1 and cannot-determine section `toBeVisible()`
14. Zero pageerrors on both pattern pages

*Part 3 — Condition pages:*
15. Navigate to `/conditions/diabetes` or `/understand/diabetes-tests`
16. Assert H1 contains "evaluating" not "diagnosing"
17. Assert links to HbA1c, fasting glucose pages resolve 200
18. Navigate to `/conditions/pcos` — assert no "you have PCOS" text
19. `page.reload()` — assert renders

*Part 4 — Schema validation:*
20. Fetch the haemoglobin page HTML
21. Extract the JSON-LD — assert `@type` includes `MedicalWebPage`
22. Assert `lastReviewed` is present and non-empty
23. Assert `reviewedBy` is present
24. Assert `inLanguage` is "en"

*Part 5 — Hindi pages and Romanised phrases:*
25. Navigate to `/hi/parameters/hemoglobin`
26. Assert at least one FAQ question contains Latin script (Romanised
    Hindi) `toBeVisible()`
27. Assert the Devanagari answer is `toBeVisible()`
28. `page.reload()` — assert renders

*Part 6 — Internal linking:*
29. Navigate to `/parameters/hemoglobin`
30. Assert "Related parameters" section `toBeVisible()`
31. Click the ferritin link — assert navigates to ferritin page
32. Assert a pattern page link is `toBeVisible()` on the page

*Part 7 — Editorial pages signed out:*
33. Sign out completely
34. Navigate to `/about/methodology` — assert fully readable
35. Navigate to `/about/medical-safety` — assert fully readable
36. Navigate to `/llms.txt` — assert accessible and contains
    "ReadMyReport" in the first line
37. Zero console errors, zero pageerrors across all steps

**Duplicate content check:**
For each new pattern page and condition page, assert the H1 and
meta description are unique — no two pages share the same title.
Run:
```bash
npx tsx -e "
import { publishedParameterPages } from './content/parameters/data';
const pages = publishedParameterPages();
const titles = pages.map(p => p.metaTitle);
const dupes = titles.filter((t,i) => titles.indexOf(t) !== i);
console.log('Duplicate titles:', dupes.length);
"
```
Assert 0 duplicates.

Gate: all 37 steps pass at both viewports. Commit:
`"test: session2 Playwright journey and visual checks"`

---

## TASK 9 — Final validation and deploy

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
| Answer blocks on all 151 parameter pages | |
| 20 pattern pages live, all 200 | |
| 8 condition pages live, all 200 | |
| MedicalWebPage schema on parameter pages | |
| Romanised FAQ on all 15 Hindi pages | |
| Methodology and medical safety pages live | |
| llms.txt updated and accessible | |
| Internal linking on top 20 pages | |
| verify:pii 22/22 + canary | |
| verify:content 0/0 | |
| verify:seo 100% | |
| No T2 violations anywhere | |
| Zero duplicate titles across new pages | |
| Playwright journey passes at 390px | |
| Playwright journey passes at 1280px | |
| Signed-out methodology and safety pages readable | |
| Schema validated: MedicalWebPage + lastReviewed present | |
| Sitemap includes all new pages | |

Update PROJECT_CONTEXT.md. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not cross the T2 line on any page
- Must not diagnose on condition pages ("tests commonly used when
  evaluating" not "tests that diagnose")
- Must not create duplicate pages where /understand/ pages exist
- Must not skip internal linking on pattern and condition pages
- Must not invent schema properties not in schema.org
- Must not block on one failure — five attempts then log and move on
- Must not skip the Playwright journey (Task 8B)
- Must not publish duplicate titles or meta descriptions
- Must not create condition pages that say "tests that diagnose"
- Must not add schema properties without visible on-page content
  to support them
