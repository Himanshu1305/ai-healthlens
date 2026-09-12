# NIGHT 2+3 — CBC + FALLBACK + ONCOLOGY + RULES + HOMEPAGE + SCHEMA

**Project:** ReadMyReport (ai-healthlens)
**Created:** 13 September 2026
**Branch:** create `night23-combined` from `develop` (after Night 1B is merged)
**Scope:** 7 groups, 35 tasks

---

## HOW TO RUN

```bash
cd ~/Development/ai-healthlens
git checkout develop
git pull
git checkout -b night23-combined
caffeinate -is claude --dangerously-skip-permissions
```

Then:

```
Read prompts/NIGHT23_COMBINED.md and execute it completely.
All 35 tasks. Do not stop early or hand back a subset.
Emit the [N/35 DONE] progress line after each task.
```

---

## READ THIS FIRST — SESSION EXPECTATIONS

This is a **single session covering all 35 tasks below**. It is not a multi-session scope. Comparable sessions on this repo have delivered 70+ tests and 9 full architectural tasks in one run. The majority of tasks here are content creation following an established template — not new architectural surfaces.

**You must complete all 35 tasks.** Do not stop early. Do not declare partial completion. Do not decide the scope is too large — that judgment is already made.

The only permitted stopping conditions are:

1. A single task fails after **five genuine, distinct** fix attempts — log it in PROJECT_CONTEXT.md with the full error and what was tried, then **move to the next task immediately**
2. All 35 tasks are complete and final verification has run

**You are not being asked to assess whether this scope is achievable.** Do not spend a turn reasoning about session length. Start Task 1 and work through to Task 35.

**Do not ask whether to continue.** There is no approval gate between tasks.

### Progress reporting — required

After each task completes, emit exactly one line:

```
[N/35 DONE] Task <number> — <name> — <tests added> tests — commit <sha>
```

Thirty-five of these lines must appear. Write tests as you build each piece — do not batch at the end.

---

## BEFORE YOU START

Run and record the baseline:

```bash
npm test
npx playwright test
node scripts/verify-pii.ts
node scripts/verify-content.ts
node scripts/verify-seo.ts
```

Write counts to `BASELINE_NIGHT23.md` and commit it. If anything is already failing, log it and continue.

### Manual DDL — execute first in Supabase Studio

Three SQL files are pending. Run all three in Supabase Studio (dash.supabase.com → project ayoqespnnkoqkxdahihv → SQL Editor) before starting any task:

- `NOTES_MISSING_PARAMETERS.sql`
- `NOTES_METHOD_COLUMN.sql`
- `NOTES_FALLBACK_CACHE.sql` (created in Task 5 — if it doesn't exist yet, create it first)

Confirm all executed without error before proceeding.

---

## STANDING RULES

- `scrub.ts`, `flagging.ts`, `pii-strip.ts` are FROZEN — never modify
- **T2 line:** never state a diagnosis, never predict an outcome. Every new user-facing string passes `diagnosticInferenceViolations()` and `predictionViolations()` from `lib/content/synthesis-safety.ts`
- Never `git add -A`
- Run `git checkout public/llms.txt public/search-index.json` after any `cf:build`
- Never `npx wrangler` — always `./node_modules/.bin/wrangler`
- DDL to a NOTES file for manual Supabase Studio execution — never run migrations
- Before changing behaviour, grep and paste current behaviour into the commit message
- Every new parameter page must be wired into the 13-system taxonomy (`primarySystem` + `secondarySystems`)

---

## SCHEMA RULES — apply to every new page

These are non-negotiable. Every new parameter page ships with all five schema types.

### 1. MedicalWebPage (already in template — verify it's present)

### 2. FAQPage JSON-LD

Wrap the existing FAQ section in FAQPage JSON-LD. This is the single highest-value missing AEO signal — Google extracts FAQPage for People Also Ask boxes and AI Overviews.

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What is [Parameter]?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "..."
      }
    }
  ]
}
```

### 3. Speakable JSON-LD

Point at the answer-first block — the first paragraph below the H1. This is used by voice search and AI answer engines to identify the most answer-ready content.

```json
{
  "@context": "https://schema.org",
  "@type": "WebPage",
  "speakable": {
    "@type": "SpeakableSpecification",
    "cssSelector": [".answer-first-block", ".parameter-summary"]
  }
}
```

### 4. MedicalCondition entity links

Where the parameter is associated with named conditions (anaemia for Haemoglobin, diabetes for HbA1c, etc.), add `MedicalCondition` entities to the page's `about` array in the MedicalWebPage schema.

### 5. reviewedBy — organisation entity now, named clinician later

```json
"reviewedBy": {
  "@type": "Organization",
  "name": "USD Vision AI",
  "url": "https://readmyreport.com/about/methodology"
}
```

Swap to a named clinician when confirmed. The field is wired now.

### Tumour marker pages additionally need MedicalTest schema

```json
{
  "@context": "https://schema.org",
  "@type": "MedicalTest",
  "name": "[Marker name]",
  "alternateName": ["..."],
  "usedToDiagnose": {
    "@type": "MedicalCondition",
    "name": "..."
  },
  "normalRange": "See lab report reference range — varies by laboratory and method",
  "relevantSpecialty": {
    "@type": "MedicalSpecialty",
    "name": "Oncology"
  }
}
```

### System hub pages need

```json
{
  "@type": "MedicalWebPage",
  "about": [array of MedicalEntity for parameters and conditions in this system]
}
```

### Schema verification — required per task

After creating any page, run it through the Google Rich Results Test or schema.org validator. Report pass/fail per page type in the task's commit message.

### Fix existing pages too (Task 1 covers this)

The 151 existing parameter pages are missing FAQPage and speakable schema. Task 1 retrofits them all.

---

## TEST PROTOCOL

Execute alongside the work, not as a separate phase.

**Unit tests** — labelled POSITIVE / NEGATIVE / EDGE:
```
describe('Task N — <name>')
  it('POSITIVE: ...')
  it('NEGATIVE: ...')
  it('EDGE: ...')
```

**Playwright journeys** — mimic a real person end to end. Land cold, scroll the full page, click every interactive element the task touched, assert rendered values, navigate away and back, use browser back button, reload mid-flow. Every journey: `pageerror` listener from step 1; `toBeVisible()` not DOM presence; both viewports 390×844 and 1280×800; both free and Pro. At least one journey per task starts from a real report upload and ends at the doctor PDF.

**Screenshots** — every changed surface, both viewports, saved to `screenshots/`. Look at them. Check for overlapping text, clipped content, empty containers, broken layout, missing values, untranslated strings.

**Cross-surface** — after any results-data or content change, verify results page, doctor PDF (`scripts/verify-print.mjs`), Ask Meera, and parameter pages all agree.

**Multilingual** — any content or layout change checked across all 9 languages. Indic script renders, Arabic RTL intact, no overflow, no English leaking into translated pages.

**T2 gate** — every new user-facing string checked. Report count checked and passed. If a string fails, rewrite it — never weaken the checker.

**Fix-retest loop** — on failure: diagnose with pasted evidence, fix, re-run the entire task's test set, repeat. Five genuine attempts then log and move on. Never mark done with a known-failing test. Never weaken a test to make it pass.

---

## GROUP A — SCHEMA RETROFIT + CBC AUDIT

### TASK 1 — Retrofit FAQPage and speakable schema to all 151 existing pages

The live Hemoglobin page audit confirmed: FAQ sections exist as HTML but without FAQPage JSON-LD. This is the single highest-value missing AEO signal across the entire site.

- Add FAQPage JSON-LD to every existing parameter page, wrapping the existing FAQ section content
- Add speakable JSON-LD pointing at the answer-first block CSS selector
- Add MedicalCondition entity links to MedicalWebPage `about` array where the parameter has a clearly associated condition (e.g. Haemoglobin → Anaemia, HbA1c → Diabetes, TSH → Hypothyroidism)
- Fix the Twitter card title — currently says "ReadMyReport" on every page instead of inheriting the page title
- Do NOT change any page content or URLs

Run schema.org validator on a sample of 10 pages after the change. Report results.

**Tests** — POSITIVE: FAQPage JSON-LD present and valid on 10 sampled pages. NEGATIVE: no existing page URL changed; no existing content changed. EDGE: a page with no FAQ section (confirm it is skipped gracefully). MANUAL: Google Rich Results Test on `/parameters/hemoglobin` — confirm FAQPage eligible.

---

### TASK 2 — CBC parameter audit

Grep `content/parameters/data.ts` and `lib/parameters/aliases.ts` for the following and classify each as EXISTS, ALIAS ONLY, ALIAS MISSING, or CONTENT MISSING:

| Indian lab name | Likely canonical |
|---|---|
| Total Leukocyte Count (TLC) | WBC / White Blood Cell Count |
| Packed Cell Volume (PCV) | Haematocrit / HCT |
| Differential Leukocyte Count (DLC) | WBC Differential |
| Absolute Neutrophil Count (ANC) | Neutrophils (Absolute) |
| Absolute Lymphocyte Count (ALC) | Lymphocytes (Absolute) |
| Absolute Monocyte Count (AMC) | Monocytes (Absolute) |
| Absolute Eosinophil Count (AEC) | Eosinophils (Absolute) |
| Absolute Basophil Count (ABC) | Basophils (Absolute) |
| MCV, MCH, MCHC, RDW, PDW, MPV | Check each individually |
| ESR | ESR |
| Reticulocyte Count | Reticulocytes |

Produce a classification table. This feeds Tasks 3 and 4.

**Tests** — write a test that reads `aliases.ts` and confirms no alias maps to a non-existent canonical slug.

---

### TASK 3 — Add missing CBC aliases

For every parameter classified ALIAS MISSING in Task 2, add to `lib/parameters/aliases.ts`:
- TLC, PCV, DLC, ANC, ALC, AMC, AEC, ABC abbreviations in all-caps, mixed case, with trailing period
- Common Indian lab prefixes: "S.", "Serum ", "Total " where applicable

**Tests** — POSITIVE: every new alias resolves correctly. NEGATIVE: TLC does not resolve to anything other than WBC; no circular references. EDGE: all-caps, mixed case, trailing period, with space.

---

### TASK 4 — CBC content pages for genuinely missing parameters

For every parameter classified CONTENT MISSING in Task 2, create a full English parameter page at the same quality bar as the existing 151 — answer-first block, MedicalWebPage + FAQPage + speakable schema, food hub links, lifestyle notes, medication notes, time context, family context, cannotTellYou, borderline context, related parameters.

Wire into taxonomy: `primarySystem: blood-haemoglobin`. ESR and ANC get secondary: `[inflammation-immunity]`.

**Expected gaps** based on the audit: TLC/WBC, PCV/Haematocrit, and absolute differential counts are most likely missing. Confirm via Task 2 before writing.

**Tests** — POSITIVE: all new pages render. NEGATIVE: no diagnosis stated, no duplicate slugs. T2 GATE: mandatory. MANUAL: upload a CBC report containing TLC and PCV — confirm both now show content rather than the dead-end message.

---

## GROUP B — TIER 2 FALLBACK FOR UNKNOWN PARAMETERS

### TASK 5 — Gemini one-liner generator

Create `lib/parameters/generate-fallback.ts`.

**What it does:** given a canonical parameter name (after canonicalization), calls Gemini Flash to generate exactly one sentence describing what the parameter measures.

**The fixed template:**
```
[Parameter name] is a measure of [what it measures], used by labs to assess [what system or function].
```

**Correct examples:**
- "Total Leukocyte Count (TLC) is a measure of white blood cells in your blood, used by labs to assess immune system activity and infection response."
- "Packed Cell Volume (PCV) is a measure of the proportion of red blood cells in your blood, used by labs to assess for anaemia and hydration status."

**What it must never do:** reference the patient's value; use "indicates," "suggests," "means," "diagnoses," "predicts"; mention a condition in a way that implies the patient has it; return more than one sentence.

**Implementation:**
```typescript
export async function generateParameterFallback(
  parameterName: string
): Promise<string | null>
```

- Prompt Gemini with the template and three examples (few-shot)
- Run through `diagnosticInferenceViolations()` and `predictionViolations()`
- If either check fails: return null
- If Gemini returns multiple sentences: take only the first
- Hard timeout: 3 seconds → return null

Create `NOTES_FALLBACK_CACHE.sql`:
```sql
CREATE TABLE parameter_fallbacks (
  name TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  generated_at TIMESTAMPTZ DEFAULT now(),
  t2_passed BOOLEAN NOT NULL DEFAULT true
);
```

Create `lib/parameters/fallback-cache.ts`:
```typescript
export async function getCachedFallback(name: string): Promise<string | null>
export async function setCachedFallback(name: string, description: string): Promise<void>
```

Both functions must handle table-not-yet-created gracefully — catch error, return null / do nothing. Dormant-safe until DDL is applied.

**Tests** — POSITIVE: returns one sentence matching the template for a known name. NEGATIVE: returns null for nonsense input; returns null if sentence contains "indicates" or "diagnoses"; never returns a sentence referencing a value. EDGE: very long parameter name, Indic script name, parenthetical in name, Gemini timeout simulated.

---

### TASK 6 — Wire fallback into the results card

Three-tier display:

| Tier | Condition | Display |
|---|---|---|
| 1 | Content page exists | Full parameter page link + answer-first block |
| 2 | No page, Gemini succeeded | One-liner description |
| 3 | No page, Gemini failed | Rewritten dead-end message |

**Async handling:** results page renders immediately with Tier 3 as placeholder. Gemini runs async. When complete, update the card in place. The flagged value and range must be visible immediately — never block on Gemini.

**Tier 3 rewritten string** (replaces the current dead-end message):
> **[Parameter name]** — we don't recognise this test in our library yet. Make a note to ask your doctor what it measures and whether your value is in the expected range for you.

**Tests** — POSITIVE: TLC and PCV from the screenshots (2.04 thou/mm3 and 32.9%) must both render a Tier 2 description after this task — use these as the named real-world test cases. NEGATIVE: Tier 2 description never shows the patient's value; Tier 3 never shows the old string. EDGE: all parameters unknown; mix of Tier 1/2/3; Gemini timeout mid-render. CROSS-SURFACE: doctor PDF shows Tier 2 description when present. MANUAL: upload the report from the screenshots, screenshot both viewports confirming descriptions appear.

---

### TASK 7 — Rewrite cannot-tell-us summary section

- Parameters with a Tier 2 description are removed from the cannot-tell-us section
- Parameters in Tier 3 remain, with the rewritten message from Task 6
- The collapsible teaser count updates to reflect only Tier 3 count

**Tests** — POSITIVE: a Tier 2 parameter is absent from cannot-tell-us. NEGATIVE: count in teaser matches actual Tier 3 count, not Tier 2+3. EDGE: all parameters have Tier 2 (section hidden); all Tier 3 (section shows all).

---

## GROUP C — ONCOLOGY SUPPORTIVE MARKERS (indexed)

All pages in this group: full English template + all 5 schema types + 9-language versions + system taxonomy wiring. Write the 9-language versions in each language's native script — do not machine-translate from English.

### TASK 8 — WBC differential absolute counts (5 pages)

If created in Task 4 already, skip those. Otherwise create:
- Neutrophils (Absolute) — ANC
- Lymphocytes (Absolute) — ALC
- Monocytes (Absolute) — AMC
- Eosinophils (Absolute) — AEC
- Basophils (Absolute) — ABC

primarySystem: `blood-haemoglobin`. secondarySystems: `[inflammation-immunity]`.

**Framing:** both percentage and absolute count appear on most reports — explain the difference (percentage = proportion; absolute = actual cells available). Normal daily variation is significant. For Neutrophils specifically: add a `cannotTellYou` that this parameter is commonly monitored during chemotherapy but a single reading without the treating team's clinical context is hard to interpret. Do NOT use "safe," "dangerous," or "critical level" in relation to any specific number.

**Tests** — POSITIVE: all 5 render. NEGATIVE: no page uses "dangerous," "safe," "critical level." T2 GATE: mandatory. MANUAL: CBC report upload → doctor PDF.
- **9-language versions required:** write each language version in that language's native script — do not machine-translate. Benign-causes-first structure must be preserved in every language version.

---

### TASK 9 — ESR

primarySystem: `inflammation-immunity`. secondarySystems: `[blood-haemoglobin]`.

Note: ESR is non-specific — rises in infections, autoimmune diseases, anaemia, malignancy, and pregnancy. Raised ESR alone does not point to any specific cause. Note whether the Westergren or Wintrobe method was used — they give different reference ranges.

---


**Tests** — POSITIVE: page renders with full template and all schema types.
- **9-language versions required:** write each language version in that language's native script — do not machine-translate. Benign-causes-first structure must be preserved in every language version.

### TASK 10 — LDH (Lactate Dehydrogenase)

primarySystem: `liver`. secondarySystems: `[inflammation-immunity, cancer-markers]`.

**Structure — benign causes first, oncology clearly separated:**

Open with: LDH is a non-specific tissue-turnover enzyme found in almost every cell. It rises whenever cells are damaged, regardless of the cause.

**Benign causes section (before any oncology content):**
- Infection, especially viral (including COVID-19)
- Haemolysis
- Muscle injury or strenuous exercise
- Liver disease
- Heavy alcohol intake — cite: in a germ-cell tumour surveillance study, 7 of 26 raised LDH cases normalised within a week after abstaining from alcohol
- Familial persistent elevation

**Oncology context section (clearly labelled, after benign):**
- LDH is an established marker of tissue burden in certain cancers, particularly lymphoma and leukaemia
- A single LDH reading without clinical context is not interpretable

**cannotTellYou:** a raised LDH tells you cells somewhere are being damaged — it cannot tell you which cells, where, or why without further investigation.

---


**Tests** — POSITIVE: page renders with full template and all schema types.
- **9-language versions required:** write each language version in that language's native script — do not machine-translate. Benign-causes-first structure must be preserved in every language version.

### TASK 11 — Iron panel (3 pages)

- Serum Iron
- TIBC (Total Iron-Binding Capacity)
- Transferrin Saturation

primarySystem: `blood-haemoglobin`. secondarySystems: `[vitamins-minerals]`.

Link all three as a cluster. Note on each: these three are interpreted as a pattern, not individually. Transferrin saturation is calculated from serum iron and TIBC — if either input is off, the ratio moves too. Confirm Ferritin (already in the 151) is linked to this cluster as a related parameter. If not, add the link.

---


**Tests** — POSITIVE: page renders with full template and all schema types.
- **9-language versions required:** write each language version in that language's native script — do not machine-translate. Benign-causes-first structure must be preserved in every language version.

### TASK 12 — Folate

primarySystem: `vitamins-minerals`. secondarySystems: `[blood-haemoglobin]`.

Link to Vitamin B12 (already in the 151) as related parameter. `cannotTellYou`: a low folate reading in isolation cannot be fully interpreted without the B12 result — the two deficiencies produce identical anaemia appearance.

---


**Tests** — POSITIVE: page renders with full template and all schema types.
- **9-language versions required:** write each language version in that language's native script — do not machine-translate. Benign-causes-first structure must be preserved in every language version.

### TASK 13 — Coagulation panel (4 pages)

- PT (Prothrombin Time)
- INR (International Normalised Ratio)
- aPTT (Activated Partial Thromboplastin Time)
- D-dimer

primarySystem: `blood-haemoglobin`.

PT and INR: link as a cluster. INR is a standardised calculation from PT designed for cross-lab comparability. **CRITICAL:** the reference range on the report is for people NOT on anticoagulants. For patients on warfarin, the target INR is set by their treating team and is different. Add this as a `cannotTellYou` note. Do NOT state what the target INR should be for any condition.

D-dimer: highly sensitive, not specific. Rises in surgery, infection, cancer, pregnancy, and normal ageing. A normal D-dimer is more informative than a raised one. `cannotTellYou`: a raised D-dimer cannot tell you what is causing it without further investigation.

**Tests** — POSITIVE: all 4 render. NEGATIVE: INR page does not state a therapeutic target for any named condition. T2 GATE: D-dimer framing specifically — the cannot-tell-you framing must pass both checkers.
- **9-language versions required:** write each language version in that language's native script — do not machine-translate. Benign-causes-first structure must be preserved in every language version.

---

## GROUP D — TUMOUR MARKERS (noindex ON)

### CRITICAL RULES FOR ALL GROUP D PAGES — NON-NEGOTIABLE

Apply to every page. Verify explicitly per page.

**Rule 1 — Non-specificity first.** Answer-first block opens with non-specificity, not with cancer associations. First paragraph: this marker is tumour-associated, not tumour-specific. Raised does not mean cancer. Normal does not rule it out.

**Rule 2 — Benign causes before malignant associations.** Always.

**Rule 3 — Lab-comparability standing block.** Every tumour marker page contains this exact block:

> Results for this marker are not directly comparable between different laboratories. No international reference standard materials exist for [marker name], meaning a result from one lab and a result from another lab using a different method cannot be treated as equivalent — even if the numbers look similar. If your results are being tracked over time, use the same laboratory throughout where possible. If you change labs, tell your doctor so the comparison can be interpreted correctly.

**Rule 4 — Trend over single reading.** Every page states that clinicians use serial readings over time, not a single value.

**Rule 5 — T2 gate is mandatory and stricter here.** Run every sentence through both checkers. Report exact count checked and passed per page individually.

**Rule 6 — All 8 pages ship with `reviewPending: true`.** Confirmed noindex. Pages are live and linkable but not indexed.

**Rule 7 — MedicalTest schema required** in addition to MedicalWebPage + FAQPage + speakable. `normalRange` field must say "See lab report reference range — varies by laboratory and method" — never a bare number.

**Tests for every Group D page:**
- POSITIVE: page renders with full template; non-specificity is the first substantive paragraph; benign causes appear before cancer associations; lab-comparability block present; `reviewPending: true` confirmed in metadata
- NEGATIVE: no sentence states or implies the patient has cancer; no sentence predicts outcome
- T2 GATE: report exact count of sentences checked and passed for this page specifically
- MANUAL: navigate to the page, screenshot both viewports, confirm noindex meta tag in rendered HTML head

---

### TASK 14 — CEA (Carcinoembryonic Antigen)

Benign causes: smoking (smokers have higher baseline CEA), liver disease, inflammatory bowel disease, pancreatitis, chronic lung disease, benign breast disease, pregnancy.

Cancer associations: colorectal cancer is the primary use; also monitored in breast, lung, gastric, and pancreatic cancers. Used for monitoring treatment response and detecting recurrence — not for screening or diagnosis in the general population.

Note: CEA is not used as a standalone screening test — its sensitivity and specificity are insufficient. A raised CEA prompts further investigation; it is not itself a finding.

---


**Tests** — POSITIVE: page renders with full template; non-specificity is the first substantive paragraph; benign causes appear before cancer associations; lab-comparability block present; `reviewPending: true` confirmed in rendered HTML head meta tag. NEGATIVE: no sentence states or implies the patient has cancer; no sentence predicts outcome; no sentence uses "indicates cancer" or equivalent. **T2 GATE: mandatory for this page — run every sentence through both checkers and report the exact count checked and passed for this page specifically.** MANUAL: screenshot both viewports; confirm noindex in the HTML head.

### TASK 15 — CA-125

Benign causes: endometriosis, uterine fibroids, pelvic inflammatory disease, liver disease, pregnancy, normal menstruation, recent surgery, pleuritis, peritonitis. Concrete citation: in interstitial lung disease patients vs matched controls, abnormal CA-125 rates were 36.4% vs 2.0%.

Cancer associations: ovarian cancer is the primary use. Also monitored in endometrial, fallopian tube, and peritoneal cancers.

Note: used to monitor treatment response in women already diagnosed — not for population screening.

---


**Tests** — POSITIVE: page renders with full template; non-specificity is the first substantive paragraph; benign causes appear before cancer associations; lab-comparability block present; `reviewPending: true` confirmed in rendered HTML head meta tag. NEGATIVE: no sentence states or implies the patient has cancer; no sentence predicts outcome; no sentence uses "indicates cancer" or equivalent. **T2 GATE: mandatory for this page — run every sentence through both checkers and report the exact count checked and passed for this page specifically.** MANUAL: screenshot both viewports; confirm noindex in the HTML head.

### TASK 16 — CA 19-9

Benign causes: biliary obstruction (even benign causes like gallstones raise it significantly), pancreatitis, liver disease, inflammatory bowel disease. Cite: abnormal CA 19-9 rates were 27.9% vs 4.0% in interstitial lung disease patients vs controls.

Cancer associations: pancreatic cancer is the primary use; also biliary tract and gastric cancer monitoring.

Note: approximately 5–10% of the population does not express the Lewis antigen required to produce CA 19-9 — these individuals will always have undetectable levels regardless of health status. State this clearly.

---


**Tests** — POSITIVE: page renders with full template; non-specificity is the first substantive paragraph; benign causes appear before cancer associations; lab-comparability block present; `reviewPending: true` confirmed in rendered HTML head meta tag. NEGATIVE: no sentence states or implies the patient has cancer; no sentence predicts outcome; no sentence uses "indicates cancer" or equivalent. **T2 GATE: mandatory for this page — run every sentence through both checkers and report the exact count checked and passed for this page specifically.** MANUAL: screenshot both viewports; confirm noindex in the HTML head.

### TASK 17 — CA 15-3

Benign causes: benign breast disease, liver disease, pregnancy, lactation.

Cancer associations: breast cancer monitoring — treatment response and recurrence detection. Not for screening or diagnosis.

Note: CA 15-3 and CA 27-29 measure similar antigens — if a patient switches between markers, values are not directly comparable.

---


**Tests** — POSITIVE: page renders with full template; non-specificity is the first substantive paragraph; benign causes appear before cancer associations; lab-comparability block present; `reviewPending: true` confirmed in rendered HTML head meta tag. NEGATIVE: no sentence states or implies the patient has cancer; no sentence predicts outcome; no sentence uses "indicates cancer" or equivalent. **T2 GATE: mandatory for this page — run every sentence through both checkers and report the exact count checked and passed for this page specifically.** MANUAL: screenshot both viewports; confirm noindex in the HTML head.

### TASK 18 — PSA (Total, Free, % Free — one page, three sub-values)

Benign causes: benign prostatic hyperplasia (BPH) is the most common cause of raised PSA; prostatitis; recent ejaculation within 48 hours; vigorous cycling; digital rectal examination; prostate biopsy. Age alone raises PSA — reference ranges increase with age.

Cancer associations: prostate cancer monitoring. PSA-based screening is controversial — major guidelines differ.

The free:total PSA ratio is more informative than total PSA alone for distinguishing BPH from prostate cancer — a lower % free PSA is associated with higher probability of cancer, but as a population-level association, not an individual predictor.

Note: finasteride and dutasteride halve PSA values — always note current medications.

---


**Tests** — POSITIVE: page renders with full template; non-specificity is the first substantive paragraph; benign causes appear before cancer associations; lab-comparability block present; `reviewPending: true` confirmed in rendered HTML head meta tag. NEGATIVE: no sentence states or implies the patient has cancer; no sentence predicts outcome; no sentence uses "indicates cancer" or equivalent. **T2 GATE: mandatory for this page — run every sentence through both checkers and report the exact count checked and passed for this page specifically.** MANUAL: screenshot both viewports; confirm noindex in the HTML head.

### TASK 19 — AFP (Alpha-Fetoprotein)

Benign causes: pregnancy (AFP rises substantially during normal pregnancy), liver regeneration after injury, hepatitis, cirrhosis.

Cancer associations: hepatocellular carcinoma (HCC) and germ-cell tumours (testicular, ovarian). Used for monitoring in patients with known HCC or germ-cell tumours.

Note: AFP is elevated in normal pregnancy — should not be interpreted without knowing pregnancy status. Very high AFP in non-pregnant adults warrants investigation but does not confirm malignancy.

---


**Tests** — POSITIVE: page renders with full template; non-specificity is the first substantive paragraph; benign causes appear before cancer associations; lab-comparability block present; `reviewPending: true` confirmed in rendered HTML head meta tag. NEGATIVE: no sentence states or implies the patient has cancer; no sentence predicts outcome; no sentence uses "indicates cancer" or equivalent. **T2 GATE: mandatory for this page — run every sentence through both checkers and report the exact count checked and passed for this page specifically.** MANUAL: screenshot both viewports; confirm noindex in the HTML head.

### TASK 20 — Beta-hCG

Benign causes: pregnancy (the primary physiological source), recent pregnancy or miscarriage, pituitary production in perimenopausal women.

Cancer associations: germ-cell tumours (testicular, ovarian, extragonadal), gestational trophoblastic disease.

Note: beta-hCG is the pregnancy hormone. A raised result in a woman of reproductive age requires a pregnancy test before any other interpretation. In men, raised beta-hCG always warrants investigation.

---


**Tests** — POSITIVE: page renders with full template; non-specificity is the first substantive paragraph; benign causes appear before cancer associations; lab-comparability block present; `reviewPending: true` confirmed in rendered HTML head meta tag. NEGATIVE: no sentence states or implies the patient has cancer; no sentence predicts outcome; no sentence uses "indicates cancer" or equivalent. **T2 GATE: mandatory for this page — run every sentence through both checkers and report the exact count checked and passed for this page specifically.** MANUAL: screenshot both viewports; confirm noindex in the HTML head.

### TASK 21 — CA 72-4

Benign causes: pancreatitis, liver cirrhosis, rheumatoid arthritis, ovarian cysts, benign lung disease.

Cancer associations: gastric cancer is the primary use; also colorectal, ovarian, and pancreatic cancer monitoring. Lower clinical adoption than CEA, CA-125, CA 19-9.

Note: CA 72-4 is often ordered as part of a panel rather than alone because its standalone sensitivity and specificity are variable.

---


**Tests** — POSITIVE: page renders with full template; non-specificity is the first substantive paragraph; benign causes appear before cancer associations; lab-comparability block present; `reviewPending: true` confirmed in rendered HTML head meta tag. NEGATIVE: no sentence states or implies the patient has cancer; no sentence predicts outcome; no sentence uses "indicates cancer" or equivalent. **T2 GATE: mandatory for this page — run every sentence through both checkers and report the exact count checked and passed for this page specifically.** MANUAL: screenshot both viewports; confirm noindex in the HTML head.

## GROUP E — COMBINATION RULES (28 → 60)

### TASK 22 — Anaemia subtype rules (10 rules, 28 → 38)

Add the following 10 rules. Each links to the relevant pattern page and passes T2 checks. Cite the published anaemia MCV classification system (Wintrobe/WHO).

1. Low Haemoglobin + low MCV + low Ferritin → iron deficiency anaemia pattern (cite WHO)
2. Low Haemoglobin + low MCV + normal/high Ferritin → consider thalassaemia trait or anaemia of chronic disease, not iron deficiency
3. Low Haemoglobin + high MCV + low B12 → B12 deficiency megaloblastic pattern
4. Low Haemoglobin + high MCV + low Folate → folate deficiency megaloblastic pattern
5. Low Haemoglobin + high MCV + low B12 + low Folate → combined deficiency — both need addressing
6. Low Haemoglobin + normal MCV + high RDW → mixed deficiency masking MCV (combined iron + B12/folate)
7. Low Haemoglobin + normal MCV + normal iron studies + normal B12/Folate → normocytic context note, reticulocyte count may be needed
8. Low Ferritin + normal Haemoglobin → pre-anaemia iron depletion, stored iron low before blood count drops
9. Low iron + high TIBC + low Ferritin + low Transferrin Saturation → iron deficiency confirmed cluster
10. Low iron + low TIBC + high/normal Ferritin → anaemia of chronic disease pattern, not iron deficiency

**Tests** — POSITIVE: each rule fires on a matching report. NEGATIVE: none fire on an all-normal report; each requires ALL conditions, not just one. T2 GATE: mandatory — no rule implies a diagnosis.

---

### TASK 23 — PCOS panel rules (5 rules, 38 → 43)

These rules are context-note only. No rule implies a diagnosis. PCOS requires clinical criteria (Rotterdam criteria: two of three — irregular ovulation, elevated androgens, polycystic ovaries on ultrasound) that a blood test alone cannot confirm. Every rule's Part B copy must include this context.

11. LH:FSH ratio > 2 + elevated Testosterone + elevated DHEA-S → androgen excess pattern, context note only
12. Elevated Fasting Insulin + elevated HOMA IR + elevated LH:FSH → insulin resistance + hormonal pattern
13. Low SHBG + elevated Free Androgen Index + elevated Testosterone → bioavailable androgen excess pattern
14. Elevated Testosterone + normal LH/FSH → context note: adrenal source should be considered alongside ovarian — not diagnostic of PCOS
15. Elevated AMH + LH:FSH > 2 → ovarian reserve context note

**Tests** — POSITIVE: each fires on matching values. NEGATIVE: no rule fires when only one condition is met; every rule's copy passes T2 checks. T2 GATE: strict — these sit closest to clinical inference.

---

### TASK 24 — Thyroid antibody combination rules (5 rules, 43 → 48)

16. High TSH + normal FT4 + positive TPO antibody → subclinical hypothyroidism with autoimmune pattern
17. High TSH + normal FT4 + negative TPO antibody → subclinical hypothyroidism without autoimmune component — different clinical trajectory
18. Normal TSH + normal FT4 + positive TPO antibody → euthyroid autoimmune thyroiditis — function currently normal, antibodies present
19. High TSH + low FT4 + positive TPO antibody → overt hypothyroidism with autoimmune component, context note
20. High TSH + elevated hsCRP → note: inflammation can occur alongside subclinical hypothyroidism — causal direction cannot be determined from these values alone

---

### TASK 25 — Metabolic syndrome cluster rules (5 rules, 48 → 53)

21. High Triglycerides + low HDL + high Fasting Glucose + high HOMA IR → metabolic syndrome marker cluster (cite IDF/WHO criteria; context note only — not a diagnosis)
22. High Triglycerides + low HDL + elevated hsCRP → atherogenic + inflammatory combination
23. High LDL + high Non-HDL + low HDL + high Fasting Glucose → combined cardiovascular risk marker pattern (cite LAI 2024)
24. High HbA1c + high Fasting Insulin + high HOMA IR + high Fasting Glucose → insulin resistance + glycaemic picture
25. High Uric Acid + high Triglycerides + high Fasting Glucose → metabolic triad, common in Indian males

---

### TASK 26 — Liver-kidney-cardiac cross-system rules (5 rules, 53 → 58)

26. High ALT + high GGT + high Triglycerides + high Fasting Glucose → metabolic fatty liver pattern (MASLD/NAFLD context, cite StatPearls)
27. Low Albumin + high Bilirubin + De Ritis ratio (AST/ALT) > 2 → significant liver dysfunction pattern — all three together suggest more than isolated enzyme elevation
28. High Creatinine + low eGFR + high Uric Acid → kidney function + gout risk cluster
29. High hsCRP + high LDL + low HDL → inflammatory + atherogenic combination
30. Low eGFR + high BUN/Creatinine ratio → context note: impaired kidney function affects metabolite clearance — note for doctor discussion

---

### TASK 27 — Oncology supportive rules (2 rules written, noindex, reviewer-gated, 58 → 60)

Write these two rules, wire them, but ship with `reviewPending: true` on the rule's linked content. These are the two lowest-risk oncology rules — they involve only non-specific markers.

31. Low ANC + ESR elevated → context note: low neutrophils with raised inflammation marker — bring both values to your treating team's attention at your next appointment. Do NOT use the phrase "febrile neutropenia" or name any condition. T2 gate is mandatory.
32. LDH elevated + Haemoglobin low + ESR elevated → context note: this combination of markers can arise in many conditions. Your treating team will interpret them together with your clinical picture.

**Tests** — T2 GATE: these two rules specifically must be reviewed line by line. Report every sentence. MANUAL: confirm `reviewPending` is set and noindex is in the rendered HTML.

---

## GROUP F — LANGUAGE DEEPENING

### TASK 28 — 9-language versions for all new derived parameter pages

The 12 derived pages from Night 1B (Chol:HDL, LDL:HDL, VLDL, A/G, Globulin, De Ritis, Bilirubin-Indirect, BUN/Cr, eGFR, eAG, %B, %S) plus the 2 HOMA IR pages need 9-language versions.

Write each language version in that language's native script — do not machine-translate from English. Follow the existing 44-parameter multilingual template for structure. The answer-first block, FAQ section, and cannotTellYou field are the mandatory fields. Other fields (lifestyle, medication, food hub) where translation is available.

Each new language page also gets FAQPage and speakable schema.

**Tests** — POSITIVE: all 14 × 9 = 126 pages render. NEGATIVE: no English string leaks into a non-English page; Indic script renders (no boxes); Arabic RTL layout intact. MANUAL: screenshot 5 randomly sampled language pages at 390×844.

---

### TASK 29 — 9-language versions for all new CBC/oncology-supportive pages

New pages from Tasks 4, 8, 9, 10, 11, 12, 13 — write 9-language versions in native script for each. Follow the same multilingual template.

**Note on oncology supportive:** LDH and the coagulation panel are higher-stakes than CBC. The benign-causes-first structure must be preserved in every language version. Do not write a language version that leads with cancer associations even in a language where that might feel more natural.

**Note on tumour marker pages (Tasks 14–21):** these have `reviewPending: true` — do NOT write language versions yet. Language versions of tumour marker pages are a post-reviewer task.

---

### TASK 30 — Spanish and Portuguese pattern pages (top 10 each)

For each language, write 10 pattern pages in that language's native form — Spanish and Portuguese respectively. Follow the existing Hindi pattern page structure: comfortNote → commonCauses (benign first) → food hub → lifestyle → cannotDetermine → FAQs.

Top 10 by traffic relevance (use the existing English pattern pages as the source set — pick the 10 with the most internal links):
1. Low Haemoglobin + Low MCV (microcytic pattern)
2. Low Haemoglobin + High MCV (macrocytic pattern)
3. High LDL + High Non-HDL (lipid pattern)
4. High HbA1c + High Fasting Glucose (glycaemic pattern)
5. High ALT + High GGT (liver pattern)
6. Low Vitamin D + Low Calcium (bone pattern)
7. High TSH + Normal FT4 (subclinical thyroid pattern)
8. High Fasting Insulin + High HOMA IR (insulin resistance pattern)
9. Low Ferritin + Normal Haemoglobin (early iron depletion)
10. High Triglycerides + Low HDL (atherogenic dyslipidaemia)

Each page gets FAQPage + speakable schema. Wire into the system taxonomy.

---

## GROUP G — TRUST INFRASTRUCTURE + HOMEPAGE

### TASK 31 — Editorial policy and grievance redressal pages

Create two new pages:

**`/about/editorial-policy`:**
- How content is written (answer-first structure, T2 safety line, what we never state)
- What sources are used (ICMR-NIN, WHO, ADA, LAI, KDIGO, NCEP ATP III, AHA/CDC)
- How content is reviewed (currently organisation-level; will be updated when named clinicians are onboarded)
- How often content is reviewed (lastReviewed date on every page)
- How to report an error

**`/about/grievance-redressal`:**
- Contact address for grievances (use usdvisionai@gmail.com)
- Expected response time (5 business days)
- Escalation path
- This is expected in India and signals seriousness

Both pages get MedicalWebPage schema and appear in the footer nav (already has a Legal section — add an "About" grouping if not present).

---

### TASK 32 — Point-of-claim citations across all parameter pages

Currently citations exist in a Sources section at the bottom of every page. Move them to be adjacent to the specific claim they support.

Pattern:
- eGFR band table: `[KDIGO 2024]` appears next to the table, not only in Sources
- Cholesterol ratio targets: `[LAI 2024]` appears next to the target values
- Haemoglobin bands: `[WHO 2011]` appears next to each band

This is already done for some parameters (the Hemoglobin page shows `[WHO, 2011]` inline). Audit which pages are missing inline citations and add them. Priority: any page where a specific number or threshold is stated.

Keep the Sources section at the bottom — both inline and footer citations should be present.

---

### TASK 33 — Privacy posture as a marketed feature

Currently privacy is a footer link. Make it a homepage-visible feature.

Add a trust strip below the hero or above the "How it works" section:

```
🔒 Your file is never stored or sold
🚫 Not used to train AI
🇮🇳 DPDP Act 2023 compliant
```

Also update `/security` (already exists per the footer) with explicit DPDP and GDPR statements.

No new pages needed — this is a homepage component addition and a security page update.

---

### TASK 34 — Homepage: "How it works" explainer + persona entry points

**Part A — "How it works" numbered explainer (4 steps):**

```
01  Upload your report
    PDF or photo from any lab — TATA 1mg, Apollo, SRL, Dr Lal,
    or any Indian lab. Your file is never stored or used to train AI.

02  We extract every parameter
    All values, units, and reference ranges pulled from the page —
    even handwritten results and scanned PDFs.

03  Plain-language explanations
    What each test measures, why it's included, and what your value
    means — across 9 languages. Out-of-range values explained first,
    calmly and without alarm.

04  Walk into your appointment prepared
    A ready-made question list, a doctor-ready PDF summary, and a
    guide on what to bring, say, and ask.
```

Steps must be above the fold on mobile (390px). Show at least two steps before the first scroll. Use a numbered visual layout consistent with the existing design system.

**Part B — 5 situation entry tiles:**

```
"Got my annual health checkup results"
→ subtitle: I want to understand what these numbers mean

"A specific test came back abnormal"
→ subtitle: I need to know what to watch for and what to ask my doctor

"Managing diabetes / thyroid / heart health"
→ subtitle: I get tested regularly and want to track changes over time

"Understanding a family member's report"
→ subtitle: I'm helping someone else make sense of their results

"Cancer monitoring or treatment"
→ subtitle: My reports have tumour markers or complex panels
```

Each tile sets a soft context flag (stored in session, not persisted) that personalises the opening summary framing. The context flag does NOT restrict access to any content.

Context flag behaviour:
- Annual checkup → reassurance-first framing ("N parameters within healthy range")
- Abnormal result → flagged values expanded first
- Chronic condition → trend/longitudinal features highlighted
- Family member → maintains "understanding a family member's report" framing through the session
- Cancer monitoring → links to pattern pages and cannot-tell-us section highlighted

The flag expires at session end. No PII is stored. `verify:pii` must pass after this task.

**Tests** — POSITIVE: all 5 tiles render; context flag sets correctly; framing changes on results page per flag. NEGATIVE: no flag restricts access to any content; flag never persists beyond session; `verify:pii` passes. EDGE: user sets one flag then uploads a report with a different type of content — context flag adjusts gracefully. MANUAL: click each tile, upload a report, confirm framing matches the tile at both viewports.

---

### TASK 35 — "Lab-agnostic" and "no test selling" positioning

Add two explicit positioning statements to the homepage and the `/why-readmyreport` page:

**Lab-agnostic:**
> ReadMyReport works with reports from any Indian lab — TATA 1mg, Apollo Diagnostics, SRL, Dr Lal Pathlabs, Metropolis, Thyrocare, Healthians, and any other lab. You don't need to book through us or switch providers.

**No commercial pull:**
> We don't sell lab tests, medicines, or health packages. Every explanation you see is written to help you understand your result — not to sell you something. There are no ads in ReadMyReport.

Place both on the homepage (below the trust strip from Task 33) and on `/why-readmyreport`.

---

## FINAL VERIFICATION

1. Full unit suite. Report counts and compare against `BASELINE_NIGHT23.md`. Any regression — fix it, do not log and move on.
2. `verify:pii`, `verify:content`, `verify:seo` — report all three with numbers. Report the new total page count.
3. Full E2E regression: `e2e/full-regression.spec.ts`, both viewports.
4. Schema validation:
   - Run Google Rich Results Test on `/parameters/hemoglobin` (existing), one new CBC page, one oncology supportive page, and one tumour marker page
   - FAQPage must be eligible on all parameter pages
   - MedicalTest must be valid on all tumour marker pages
   - Report pass/fail per page type
5. Write `e2e/night23-regression.spec.ts` covering:
   - Upload CBC report with TLC and PCV → Tier 2 descriptions render for both
   - Upload report with unknown parameter → Tier 3 rewritten message appears
   - Navigate to `/parameters/cea` → noindex in HTML head, non-specificity first, lab-comparability block present
   - Navigate to `/systems/blood-haemoglobin` → hub renders with correct parameter list
   - Homepage → click "Annual health checkup" tile → upload report → confirm reassurance-first framing
   - Homepage → click "Family member" tile → confirm framing persists to results page
   - Both viewports, free and Pro
6. Run everything once more from clean. Report final numbers.
7. Update PROJECT_CONTEXT.md: dated entry covering all 35 tasks, schema retrofit, three-tier fallback, 60 combination rules, homepage changes, trust infrastructure, anything logged after five failed attempts, and baseline-vs-final test comparison.
8. Open a PR to `develop`. Report PR URL, CI status, and test delta. **DO NOT MERGE.**

---

## RISK POINTS — REVIEW BEFORE MERGING

- **All 8 tumour marker pages (Tasks 14–21):** read every sentence. Rule 1 (non-specificity first) and Rule 2 (benign causes before malignant) must hold on every page. T2 gate is stricter here than anywhere else.
- **Task 6 async fallback:** confirm the results page renders immediately without waiting for Gemini. Flagged value must be visible before the description loads.
- **INR page (Task 13):** confirm it does not state a therapeutic target for any condition.
- **Task 27 oncology rules:** these two rules must be reviewed sentence by sentence before the PR merges. They sit closest to the T2 line of anything in this session.
- **Task 34 context flags:** confirm `verify:pii` passes — context flags must never be persisted or tied to user identity.
- **Screenshots:** Arabic RTL and 390px shots for every new page type need a human eyeball pass.
