# SEO Fix 1 — MPV Page: target "blood test mpv" keyword

## Goal
The MPV parameter page currently ranks position 8 for "blood test mpv" (810 monthly searches, difficulty 17). The title and H1 do not contain the keyword phrase, so click-through rate is low. This fix adds the keyword to the title/H1, adds a 200-word plain-language explainer section, adds an FAQ, and adds internal links to related CBC parameters.

## Constraints (read before writing any copy)
- All new strings MUST pass `diagnosticInferenceViolations()` and `predictionViolations()` from `lib/content/synthesis-safety.ts`
- T2 rule: never write an inference phrase (suggests, indicates, consistent with, points to, may indicate, etc.) followed within 6 words by a condition noun (infection, cancer, heart disease, inflammation, etc.)
- T3 rule: never predict what will happen to the reader (will develop, will get, will lead to, etc.)
- Do NOT touch `scrub.ts`, `flagging.ts`, or `pii-strip.ts` — those files are FROZEN
- Never `git add -A` — stage files individually
- New user-facing strings must be in plain English; no medical diagnosis claims

## What to change

### 1. Add `primaryKeyword` field to the MPV fact in `content/parameters/facts/cbc.json`

Find the object where `"canonical": "MPV"` and add:

```json
"primaryKeyword": "blood test MPV"
```

This causes `buildKeywordFields()` in `content/parameters/data.ts` to use "blood test MPV" as the page's primary keyword — which flows into the page title, H1, meta description, and answer-first opening. The title will become: `blood test MPV — What It Means in Your Blood Test`.

### 2. Add `answerLede` to the MPV fact

Still in the same MPV object in `content/parameters/facts/cbc.json`, add:

```json
"answerLede": "A blood test MPV result reports the average size of your platelets. Most adults fall between 7.5 and 12.5 fL. Your doctor reads this alongside your platelet count to understand how your platelets are being produced."
```

This text must pass the safety lint. Verify it does not contain any phrase from `INFERENCE_PHRASES` followed by any noun from `CONDITION_NOUNS` within 6 words, and does not contain any phrase from `PREDICTION_PHRASES`.

### 3. Add `secondaryKeywords` to the MPV fact

In the same MPV object, add:

```json
"secondaryKeywords": [
  "blood test MPV",
  "MPV blood test",
  "mean platelet volume blood test",
  "high MPV blood test",
  "low MPV blood test",
  "MPV normal range",
  "MPV meaning in blood test"
]
```

### 4. Add an `openingNote` to the MPV fact

This field renders as a 200-word plain-language explainer above the range bands. Add:

```json
"openingNote": "MPV stands for Mean Platelet Volume. It is a standard part of a full blood count (CBC) that your doctor orders to check your overall blood health. The number tells you the average size of your platelets — the small, disc-shaped cells that help your blood clot when you are injured. Platelets are made in your bone marrow and released into your bloodstream. Freshly produced platelets are larger; older ones are smaller. So a higher MPV can mean your bone marrow is releasing new platelets quickly, which sometimes happens after blood loss or in inflammatory conditions. A lower MPV can mean the marrow is producing fewer or smaller platelets. On its own, MPV does not diagnose anything. Your doctor interprets it alongside your platelet count, your symptoms, and your other blood results. If your MPV result is outside the reference range printed on your lab report, your doctor will decide whether any follow-up is needed."
```

**Safety check before committing this string:** run:
```ts
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";
console.log(diagnosticInferenceViolations(openingNote));
console.log(predictionViolations(openingNote));
```
Both must return `[]`. If either returns violations, rewrite the offending sentence so the inference phrase and condition noun are separated by more than 6 words, or rephrase to remove the inference phrase entirely.

### 5. Add FAQ entries via `extraFaqs` on the MPV fact

Add a new field `extraFaqs` to the MPV fact (this is an array of `{q, a}` objects; they are spread into `p.faqs` by `buildFaqs()` and rendered in the **FAQ Disclosure block** — the `<Disclosure>` accordion — and included in the FAQPage JSON-LD schema; they do NOT go into `questionGroups`):

```json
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

**Safety check:** run `diagnosticInferenceViolations()` and `predictionViolations()` on each `a` string. All must return `[]`.

### 6. Verify `extraFaqs` is wired into the FAQ Disclosure block (read-only check)

**Do not modify `generate()` or any render file.** The merge is already done.

In `content/parameters/data.ts`, `buildFaqs()` already contains:
```ts
...(f.extraFaqs ?? []),
```
This spreads `extraFaqs` items directly into the `faqs` array that feeds:
- The **FAQ Disclosure block** (`<Disclosure>` accordion) in `app/parameters/[slug]/page.tsx`
- The **FAQPage JSON-LD schema** (`faqPage(p.faqs)`) in the same file

The **`questionGroups`** array is a separate structure rendered by `<QuestionGroups>` in the "Questions to ask your doctor" section — it is NOT the FAQ block. Do not push `extraFaqs` into `questionGroups`.

If `extraFaqs` is not yet on the `ParameterFact` type, add it to `content/parameters/types.ts`:
```ts
extraFaqs?: Array<{ q: string; a: string }>;
```
Then check: `content/parameters/data.ts` already spreads it in `buildFaqs()`. **No change to `generate()` needed.**

### 7. Add internal links via `relatedParameters` or `extraRelated`

The MPV page should link to Platelet Count and PDW (platelet distribution width) since they are in the same CBC panel. These are already handled by `relatedInPanel()` in `data.ts` which pulls other parameters with the same `panel: "cbc"`. No code change needed if those parameters exist — verify by checking that `PLT` and `PDW` entries exist in `cbc.json` and are published.

## Acceptance test

After making the changes, run:

```bash
cd /home/claude/ai-healthlens
npx tsc --noEmit
```

Then visit (staging): `readmyreport.com/parameters/mpv`

Verify:
1. The browser `<title>` tag contains "blood test MPV"
2. The H1 on the page contains "blood test MPV"
3. The `<meta name="description">` contains "blood test MPV"
4. The opening paragraph (answerLede) is present above the range bands
5. The opening note (200-word explainer) renders in the page body
6. The FAQ section contains all 4 new questions
7. Run `diagnosticInferenceViolations` and `predictionViolations` on the full rendered text — both return `[]`

## Files to change (only these)
- `content/parameters/facts/cbc.json` — add `primaryKeyword`, `answerLede`, `secondaryKeywords`, `openingNote`, `extraFaqs` to the MPV object
- `content/parameters/types.ts` — add `extraFaqs?: Array<{ q: string; a: string }>` if missing

**`content/parameters/data.ts` — NO CHANGES NEEDED.** `buildFaqs()` already spreads `extraFaqs` into `p.faqs`. Do not touch this file.

## Files NOT to touch
- `lib/content/synthesis-safety.ts`
- `lib/content/scrub.ts`
- `lib/content/flagging.ts`
- `lib/content/pii-strip.ts`
- Any file under `app/api/`
- `wrangler.toml`
