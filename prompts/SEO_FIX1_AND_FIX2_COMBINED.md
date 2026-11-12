# SEO Fix — MPV + MCV pages (Fix 1 + Fix 2 combined)

## Goal
Two CBC parameter pages need SEO improvements in a single commit:
- **MPV**: ranks position 8 for "blood test mpv" (810 searches/month, difficulty 17) — boost CTR by getting the keyword into title/H1
- **MCV**: targets "what does high mcv mean in a blood test" (difficulty 3 — almost no competition) — override title, add 600+ words of structured content

Both changes are in the same file (`content/parameters/facts/cbc.json`) plus minor type additions. Do them together.

---

## Constraints (apply to ALL copy in this prompt)
- All new strings MUST pass `diagnosticInferenceViolations()` and `predictionViolations()` from `lib/content/synthesis-safety.ts`
- T2 rule: never write an inference phrase (suggests, indicates, consistent with, points to, may indicate, signs of, etc.) followed within 6 words by a condition noun (anemia, cancer, infection, liver disease, kidney disease, heart disease, diabetes, etc.)
- T3 rule: never predict what WILL happen to the reader (will develop, will get, will lead to, etc.)
- Do NOT touch `scrub.ts`, `flagging.ts`, or `pii-strip.ts` — FROZEN
- Never `git add -A` — stage files individually
- No medical diagnosis claims in any copy

---

## PART 1 — MPV changes in `content/parameters/facts/cbc.json`

Find the object where `"canonical": "MPV"` and add these fields:

```json
"primaryKeyword": "blood test MPV",
"secondaryKeywords": [
  "blood test MPV",
  "MPV blood test",
  "mean platelet volume blood test",
  "high MPV blood test",
  "low MPV blood test",
  "MPV normal range",
  "MPV meaning in blood test"
],
"answerLede": "A blood test MPV result reports the average size of your platelets. Most adults fall between 7.5 and 12.5 fL. Your doctor reads this alongside your platelet count to understand how your platelets are being produced.",
"openingNote": "MPV stands for Mean Platelet Volume. It is a standard part of a full blood count (CBC) that your doctor orders to check your overall blood health. The number tells you the average size of your platelets — the small, disc-shaped cells that help your blood clot when you are injured. Platelets are made in your bone marrow and released into your bloodstream. Freshly produced platelets are larger; older ones are smaller. So a higher MPV can mean your bone marrow is releasing new platelets quickly, which sometimes happens after blood loss or in inflammatory conditions. A lower MPV can mean the marrow is producing fewer or smaller platelets. On its own, MPV does not diagnose anything. Your doctor interprets it alongside your platelet count, your symptoms, and your other blood results. If your MPV result is outside the reference range printed on your lab report, your doctor will decide whether any follow-up is needed.",
"extraFaqs": [
  {
    "q": "What does a blood test MPV result mean?",
    "a": "MPV reports the average size of your platelets. A result within the reference range on your lab report means your platelet size is typical for most healthy adults. Your doctor interprets it together with your platelet count and your symptoms."
  },
  {
    "q": "What is a normal MPV in a blood test?",
    "a": "In most laboratories, the adult reference range for MPV is 7.5 to 12.5 fL (femtolitres). The exact range varies slightly between labs, so compare your result to the range printed on your own report rather than a generic figure."
  },
  {
    "q": "What does a high MPV mean in a blood test?",
    "a": "A high MPV means your platelets are larger than average. Larger platelets are often freshly released from the bone marrow. Your doctor will look at your platelet count and other results alongside MPV before deciding whether any follow-up is needed."
  },
  {
    "q": "What does a low MPV mean in a blood test?",
    "a": "A low MPV means your platelets are smaller than average. This can be linked to lower bone marrow production or some nutritional factors. Your doctor interprets a low MPV together with your platelet count and clinical picture."
  }
]
```

**After adding:** verify PLT and PDW entries exist in `cbc.json` — if they do, internal links are already handled by `relatedInPanel()`. No code change needed.

---

## PART 2 — MCV changes in `content/parameters/facts/cbc.json`

Find the object where `"canonical": "MCV"` and add these fields:

```json
"titleOverride": "What Does High MCV Mean in a Blood Test?",
"primaryKeyword": "MCV blood test",
"secondaryKeywords": [
  "MCV blood test",
  "high MCV blood test",
  "what does high MCV mean in a blood test",
  "low MCV blood test",
  "MCV normal range",
  "MCV meaning blood test",
  "mean corpuscular volume blood test"
],
"answerLede": "An MCV blood test reports the average size of your red blood cells. Most adults fall between 80 and 100 fL. A high MCV means your red cells are larger than usual, often linked to low vitamin B12 or folate. A low MCV means they are smaller than usual, often linked to low iron. Your doctor interprets MCV alongside haemoglobin and other CBC results.",
"openingNote": "MCV stands for Mean Corpuscular Volume. It is a standard measurement in a full blood count (CBC) that reports the average size of your red blood cells in femtolitres (fL). Red blood cells carry oxygen around your body, and their size is shaped by the nutrients available when they were made — particularly iron, vitamin B12, and folate.\n\nIn most adults, MCV falls between 80 and 100 fL. The exact reference range varies slightly between laboratories. Always compare your result to the range printed on your own lab report rather than a generic figure.\n\nA high MCV means your red blood cells are larger than average. This is called macrocytosis. It is often linked to low vitamin B12 or folate, since those nutrients are needed to make red cells the right size. It can also be linked to alcohol intake or certain medicines. Your doctor will look at your result alongside other CBC values and may arrange further tests if your MCV is outside the reference range.\n\nA low MCV means your red blood cells are smaller than average. This is called microcytosis. It is frequently linked to low iron stores, since iron is used to fill the red cell with haemoglobin. It can also be linked to thalassemia trait, an inherited condition common in some South Asian and Mediterranean communities. Your doctor interprets a low MCV alongside your ferritin and haemoglobin result.\n\nMCV is most useful when read alongside haemoglobin, MCH (Mean Corpuscular Haemoglobin), and MCHC (Mean Corpuscular Haemoglobin Concentration). Together these three CBC results give your doctor a fuller picture of your red blood cell health. If your MCV is outside the range on your report, your doctor will usually look at all three before deciding on any next step.\n\nIf your MCV result is flagged as outside the reference range on your lab report, discuss it with your doctor. A single out-of-range result does not on its own mean there is a problem — many factors affect MCV, including dehydration, pregnancy, age, and the specific analyser your lab uses. Your doctor will consider your full clinical picture before recommending any action.",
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
],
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

---

## PART 3 — Type additions in `content/parameters/types.ts`

Check whether these two fields exist on `ParameterFact`. If either is missing, add it:

```ts
titleOverride?: string;
extraFaqs?: Array<{ q: string; a: string }>;
```

---

## PART 4 — `titleOverride` logic in `content/parameters/data.ts`

Find the `title` assignment in `generate()`. It currently reads:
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

**No other changes to `data.ts`.** `buildFaqs()` already spreads `extraFaqs` into `p.faqs` — do not add any merge for it.

---

## Safety lint — run before committing

Run `diagnosticInferenceViolations()` and `predictionViolations()` on every new string added to both MPV and MCV objects. Both functions must return `[]` for every string. If any violation is found, rewrite to remove the inference phrase or separate it from the condition noun by more than 6 words.

---

## Acceptance tests

Run TypeScript check first:
```bash
cd /home/claude/ai-healthlens
npx tsc --noEmit
```

**MPV page** (`/parameters/mpv`):
1. `<title>` contains "blood test MPV"
2. H1 contains "blood test MPV"
3. `<meta name="description">` contains "blood test MPV"
4. `answerLede` paragraph present above range bands
5. 200-word `openingNote` renders in page body
6. FAQ accordion contains all 4 new questions

**MCV page** (`/parameters/mcv`):
1. `<title>` reads "What Does High MCV Mean in a Blood Test?"
2. H1 reads "What Does High MCV Mean in a Blood Test?"
3. `<meta name="description">` contains "MCV blood test" and "high MCV"
4. ~600-word `openingNote` renders covering all 6 topics
5. Range table visible on page (groupRanges)
6. FAQ accordion contains all 6 new questions

---

## Files to change (only these)
- `content/parameters/facts/cbc.json` — MPV object (Part 1) + MCV object (Part 2)
- `content/parameters/types.ts` — add `titleOverride?` and `extraFaqs?` if missing (Part 3)
- `content/parameters/data.ts` — `titleOverride` check in `generate()` title logic only (Part 4)

## Files NOT to touch
- `lib/content/synthesis-safety.ts`
- `lib/content/scrub.ts`
- `lib/content/flagging.ts`
- `lib/content/pii-strip.ts`
- Any file under `app/api/`
- `wrangler.toml`
