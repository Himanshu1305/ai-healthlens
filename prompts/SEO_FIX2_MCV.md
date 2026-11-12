# SEO Fix 2 — MCV Page: target "high MCV blood test" and "what does high MCV mean"

## Goal
The MCV page currently has a generic title "MCV — What It Means in Your Blood Test". The keyword "mcv high in blood test" (difficulty 3 — extremely low) and "what does high mcv mean in a blood test" have almost no competition. This fix renames the title/H1 to target high-MCV intent, adds structured H2 sections to reach 600+ words, adds a range table, and adds an FAQ.

## Why this keyword wins
Difficulty 3 means the competing pages are extremely weak. The current MCV page already ranks because of CBC panel authority. With an on-page title match and 600+ words of structured content, this page can reach position 1–3 for "high mcv blood test meaning" within 4–6 weeks of indexing.

## Constraints (read before writing any copy)
- All new strings MUST pass `diagnosticInferenceViolations()` and `predictionViolations()` from `lib/content/synthesis-safety.ts`
- T2 rule: never write an inference phrase (suggests, indicates, consistent with, points to, may indicate, signs of, etc.) followed within 6 words by a condition noun (anemia, anaemia, cancer, infection, liver disease, kidney disease, etc.)
- T3 rule: never predict what WILL happen to the reader (will develop, will get, will lead to, etc.)
- Do NOT touch `scrub.ts`, `flagging.ts`, or `pii-strip.ts` — FROZEN
- Never `git add -A` — stage files individually
- No medical diagnosis claims in copy

## What to change

### 1. Change the page title for MCV via `sourceInTitle` or `primaryKeyword`

The current title is auto-generated as `MCV — What It Means in Your Blood Test`. We want it to become something like:  
**`What Does High MCV Mean in a Blood Test?`**

The cleanest way is to add a `titleOverride` field to the MCV fact in `content/parameters/facts/cbc.json`. Check if `ParameterFact` already has a `titleOverride` field:

- Open `content/parameters/types.ts` and search for `titleOverride`
- If it exists: add `"titleOverride": "What Does High MCV Mean in a Blood Test?"` to the MCV object in `cbc.json`, then in `content/parameters/data.ts` update the `title` assignment to use `f.titleOverride ?? (sitValid ? ... : ...)`.
- If it does not exist: add it to `ParameterFact` in `types.ts` as `titleOverride?: string`, then update the `title` line in `generate()` in `data.ts`.

The title line in `generate()` currently reads:
```ts
const title = sitValid
  ? `${f.canonical} Normal Range — ${sitValid.bodies.join(" & ")} Thresholds`
  : `${f.canonical} — What It Means in Your ${sampleWord(f.sampleType)} Test`;
```

Change it to:
```ts
const title = f.titleOverride
  ? f.titleOverride
  : sitValid
    ? `${f.canonical} Normal Range — ${sitValid.bodies.join(" & ")} Thresholds`
    : `${f.canonical} — What It Means in Your ${sampleWord(f.sampleType)} Test`;
```

### 2. Add `primaryKeyword` to the MCV fact

In the MCV object in `cbc.json`, add:
```json
"primaryKeyword": "MCV blood test"
```

This ensures the meta description and answer-first opening contain the keyword.

### 3. Add `secondaryKeywords` to the MCV fact

```json
"secondaryKeywords": [
  "MCV blood test",
  "high MCV blood test",
  "what does high MCV mean in a blood test",
  "low MCV blood test",
  "MCV normal range",
  "MCV meaning blood test",
  "mean corpuscular volume blood test"
]
```

### 4. Add `answerLede` to the MCV fact

```json
"answerLede": "An MCV blood test reports the average size of your red blood cells. Most adults fall between 80 and 100 fL. A high MCV means your red cells are larger than usual, often linked to low vitamin B12 or folate. A low MCV means they are smaller than usual, often linked to low iron. Your doctor interprets MCV alongside haemoglobin and other CBC results."
```

**Safety check:** run `diagnosticInferenceViolations()` on this string — must return `[]`. The word "linked to" is acceptable because it does not appear in `INFERENCE_PHRASES`. Do not substitute "indicates" or "suggests" or "consistent with".

### 5. Add a structured `openingNote` with 6 sections reaching ~600 words total

Add `openingNote` to the MCV object. This renders as a plain-text block above the range bands. Write it with inline markdown-style H2 headings (the component that renders `openingNote` strips these if they are not supported — check `app/parameters/[slug]/page.tsx` for how `openingNote` is rendered before adding headings):

If the template renders `openingNote` as plain text (no heading support), write it as flowing paragraphs covering each of these 6 topics in order. If it supports sub-headings (a `<div>` or `<article>` with `prose` classes), use H2 tags. Check the render path before writing.

**6 sections to cover (write one paragraph per section, ~80–100 words each):**

**Section 1 — What is MCV?**  
MCV stands for Mean Corpuscular Volume. It is a standard measurement in a full blood count (CBC) that reports the average size of your red blood cells in femtolitres (fL). Red blood cells carry oxygen around your body, and their size is shaped by the nutrients available when they were made — particularly iron, vitamin B12, and folate.

**Section 2 — Normal MCV range**  
Write a range paragraph. Use: "In most adults, MCV falls between 80 and 100 fL. The exact reference range varies slightly between laboratories. Always compare your result to the range printed on your own lab report rather than a generic figure." Do NOT say any specific result indicates a condition.

**Section 3 — What does a high MCV mean in a blood test?**  
Write: "A high MCV means your red blood cells are larger than average. This is called macrocytosis. It is often linked to low vitamin B12 or folate, since those nutrients are needed to make red cells the right size. It can also be linked to alcohol intake or certain medicines. Your doctor will look at your result alongside other CBC values and may arrange further tests if your MCV is outside the reference range."

**Safety check on Section 3:** "often linked to low vitamin B12" — does this trigger T2? Check: "linked to" is NOT in `INFERENCE_PHRASES`. Safe. "low vitamin B12" is NOT in `CONDITION_NOUNS`. Safe.

**Section 4 — What does a low MCV mean in a blood test?**  
Write: "A low MCV means your red blood cells are smaller than average. This is called microcytosis. It is frequently linked to low iron stores, since iron is used to fill the red cell with haemoglobin. It can also be linked to thalassemia trait, an inherited condition common in some South Asian and Mediterranean communities. Your doctor interprets a low MCV alongside your ferritin and haemoglobin result."

**Safety check on Section 4:** "linked to low iron stores" — "linked to" not in INFERENCE_PHRASES, "low iron" not in CONDITION_NOUNS. Safe. "thalassemia trait" not in CONDITION_NOUNS. Safe.

**Section 5 — What other results does MCV connect to?**  
Write: "MCV is most useful when read alongside haemoglobin, MCH (Mean Corpuscular Haemoglobin), and MCHC (Mean Corpuscular Haemoglobin Concentration). Together these three CBC results give your doctor a fuller picture of your red blood cell health. If your MCV is outside the range on your report, your doctor will usually look at all three before deciding on any next step."

**Section 6 — When should you speak to a doctor?**  
Write: "If your MCV result is flagged as outside the reference range on your lab report, discuss it with your doctor. A single out-of-range result does not on its own mean there is a problem — many factors affect MCV, including dehydration, pregnancy, age, and the specific analyser your lab uses. Your doctor will consider your full clinical picture before recommending any action."

**Final safety check:** run `diagnosticInferenceViolations()` and `predictionViolations()` on the entire `openingNote` string. Both must return `[]` before committing.

### 6. Add a range table via `groupRanges`

Check whether `ParameterFact` has a `groupRanges` field. If it does, add a range table to the MCV fact showing adult male, adult female, and children ranges so the page has a table element (tables improve dwell time and appear in featured snippets):

```json
"groupRanges": [
  {
    "group": "Adult (male)",
    "range": "80–100 fL",
    "note": "Most UK and Indian laboratory adult reference ranges",
    "source": { "body": "CLSI", "detail": "CLSI EP28-A3c Reference Intervals", "year": "2010" }
  },
  {
    "group": "Adult (female)",
    "range": "80–100 fL",
    "note": "Most UK and Indian laboratory adult reference ranges",
    "source": { "body": "CLSI", "detail": "CLSI EP28-A3c Reference Intervals", "year": "2010" }
  },
  {
    "group": "Children (6–12 years)",
    "range": "77–95 fL",
    "note": "Paediatric range; varies by age and lab",
    "source": { "body": "CLSI", "detail": "CLSI EP28-A3c Reference Intervals", "year": "2010" }
  }
]
```

### 7. Add FAQ entries via `extraFaqs`

Add `extraFaqs` to the MCV fact. These items are spread into `p.faqs` by `buildFaqs()` in `content/parameters/data.ts` (the `...(f.extraFaqs ?? [])` spread already in that function) and render in the **FAQ Disclosure block** (`<Disclosure>` accordion) and FAQPage JSON-LD schema. They do NOT go into `questionGroups` (that is the separate "Questions to ask your doctor" section).

If `extraFaqs` is not yet on `ParameterFact`, add to `content/parameters/types.ts`:
```ts
extraFaqs?: Array<{ q: string; a: string }>;
```
**No change to `generate()` or `buildFaqs()` is needed** — the spread is already there.

Add to the MCV fact:

```json
"extraFaqs": [
  {
    "q": "What does a high MCV mean in a blood test?",
    "a": "A high MCV means your red blood cells are larger than average (macrocytosis). It is often linked to low vitamin B12 or folate. Your doctor will look at your full blood count and may request further tests to understand the cause."
  },
  {
    "q": "What does a low MCV mean in a blood test?",
    "a": "A low MCV means your red blood cells are smaller than average (microcytosis). It is frequently linked to low iron stores. Your doctor interprets a low MCV alongside your ferritin and haemoglobin result."
  },
  {
    "q": "What is a normal MCV range?",
    "a": "In most adults, MCV falls between 80 and 100 fL. The exact range varies between laboratories. Always compare your result to the reference range printed on your own lab report."
  },
  {
    "q": "Should I be worried if my MCV is high?",
    "a": "A result outside the reference range is worth discussing with your doctor. A single high MCV does not on its own mean there is a serious problem — many factors affect MCV. Your doctor will consider your full clinical picture before recommending any action."
  },
  {
    "q": "What is MCV in a blood test?",
    "a": "MCV stands for Mean Corpuscular Volume. It is a standard measurement in a full blood count that reports the average size of your red blood cells in femtolitres (fL). It helps your doctor understand what may be affecting your red blood cell production."
  },
  {
    "q": "What causes a high MCV?",
    "a": "A high MCV is frequently linked to low vitamin B12, low folate, or high alcohol intake. Certain medicines can also raise MCV. Your doctor will look at your result alongside your symptoms and other blood results to understand the cause."
  }
]
```

**Safety check:** run `diagnosticInferenceViolations()` and `predictionViolations()` on each `a` string. All must return `[]`.

## Acceptance test

After making the changes, run:

```bash
cd /home/claude/ai-healthlens
npx tsc --noEmit
```

Then verify on staging:

1. `<title>` tag contains "What Does High MCV Mean in a Blood Test?"
2. H1 on the page reads "What Does High MCV Mean in a Blood Test?"
3. `<meta name="description">` contains "MCV blood test" and "high MCV"
4. The opening explainer (~600 words) is present and covers all 6 sections
5. A range table is visible on the page
6. The FAQ contains all 6 questions
7. `diagnosticInferenceViolations()` and `predictionViolations()` return `[]` on all new copy

## Estimated word count impact
Current page: ~300 words (auto-generated from fact fields)  
After fix: ~700–800 words (answerLede + openingNote sections + FAQ)  
This is enough to rank competitively for a difficulty-3 keyword.

## Files to change (only these)
- `content/parameters/facts/cbc.json` — add `titleOverride`, `primaryKeyword`, `secondaryKeywords`, `answerLede`, `openingNote`, `groupRanges`, `extraFaqs` to the MCV object
- `content/parameters/types.ts` — add `titleOverride?: string` and `extraFaqs?: Array<{q:string;a:string}>` if missing
- `content/parameters/data.ts` — apply `titleOverride` in `generate()` title logic (Step 1); **do NOT add an `extraFaqs` merge — `buildFaqs()` already spreads it into `p.faqs`**

## Files NOT to touch
- `lib/content/synthesis-safety.ts`
- `lib/content/scrub.ts`
- `lib/content/flagging.ts`
- `lib/content/pii-strip.ts`
- Any file under `app/api/`
- `wrangler.toml`
