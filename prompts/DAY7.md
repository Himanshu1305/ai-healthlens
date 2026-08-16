# AI HealthLens — Day 7: Plain Language, Report-Derived Questions & Mobile Density

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–8
sequentially. Commit after every numbered milestone. Do not ask for approval.

**This session rewrites EXISTING content, not just new content.** Every
parameter, panel, pregnancy and article page already on the site must
meet the new standard by the end of this session.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read
`lib/types.ts`, `app/globals.css`, `locales/en.json`, `lib/brand.ts`,
`content/parameters/data.ts` (+ its `facts/*.json`),
`content/parameters/panels.ts`, `content/pregnancy/data.ts`,
`content/learn/articles.ts`, `prompts/analysis-v1.ts`,
`app/parameters/[slug]/page.tsx`, `app/(app)/results/[id]/page.tsx`,
`scripts/verify-content.ts`, `scripts/verify-seo.ts`,
`e2e/site-coverage.spec.ts`.

**Commit after every numbered milestone.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts`, `supabase/migrations/`, `app/legal/*`, `app/layout.tsx`.

**Workers filesystem rule:** never `readFileSync` in a page/route/
component. Content stays bundled as TypeScript modules.

**Tailwind v4:** tokens are CSS variables in `app/globals.css` under
`@theme`. Never create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, Inter banned, status = colour +
icon + text label, **red ONLY for critical medical values**, mobile-first.

---

## ⛔ TRUTH RULES (carried forward — still absolute)

**T1.** NEVER claim data does not go to the internet. Banned: "never
leaves your device", "never goes online", "fully offline", "we never see
your data", "zero-knowledge", "end-to-end encrypted".

**T2.** The IMA does NOT publish reference ranges. Banned: "IMA range".

**T3. EVERY NUMBER MUST BE CITED** inline `[Body, Year]` + in Sources.
If you cannot name a real source, do not publish the number.

**T4. Approved bodies:** WHO, ADA, RSSDI, ATA, NCEP/ATP III, AHA/ACC,
KDIGO, CLSI, ICMR, NIN, FOGSI, ACOG, named peer-reviewed studies.

**T5.** Say "understand / track / prepare / explain / check / learn /
analyse". NEVER "diagnose / detect disease / screen for / know what's
wrong / medically reviewed / AI doctor / cure / treat".

**T6.** No medical reviewer exists. Never imply one.

**T7.** No medication names, no dosages, no treatment protocols.

**T8.** Symptom content only as doctor-conversation preparation, never
as "symptoms of [disease]".

**T9.** Visible `Last reviewed:` date; `reviewed: false` until founder
approval (amber draft banner).

---

## 📖 THE PLAIN-LANGUAGE STANDARD (new — the core of this session)

This becomes a **permanent rule** recorded in `PROJECT_CONTEXT.md` and
enforced by `verify-content`. It applies to all existing content, all
future content, AND the AI analysis output.

**The test for every sentence:** would someone who left school at 16,
is worried, and is reading on a phone understand this on first read?

**S1. One idea per sentence.** Maximum 25 words. Break compound
sentences. No stacked subordinate clauses.

**S2. Every parameter opens with an "In plain words" line** — a single
sentence, no numbers, no qualifiers, no jargon, stating what this thing
does in the body. Example: *"Haemoglobin is what carries oxygen from
your lungs to the rest of your body."*

**S3. Ground abstractions in lived experience.** Don't stop at the
mechanism — say what a person might notice. *"When it's low, that's
often why people feel tired or breathless climbing stairs."* This is
the difference between technically-simple and actually-understood.

**S4. Prefer the everyday word.** blood sugar not glycaemia; kidney
not renal; liver not hepatic; fat in the blood not lipids; swelling not
oedema. Where the clinical term matters (because it appears on the
report), introduce it once in brackets: *"blood sugar (glucose)"*.

**S5. No unexplained abbreviations.** First use spells it out. "eGFR
(estimated glomerular filtration rate — a measure of how well your
kidneys filter waste)".

**S6. Active voice, second person.** "Your doctor may suggest…" not
"It may be suggested that the patient…".

**S7. Numbers are always contextualised.** Never a bare figure. Always
what it means relative to the range and the person.

**S8. Calm register.** No "dangerous", "alarming", "severe" as
descriptors of a user's likely result. "Worth discussing with your
doctor" is the standard escalation phrase. (Critical values are the
sole exception and use the existing §7a urgent-care wording.)

**MEASURABLE ENFORCEMENT — `verify-content` must assert:**
- No sentence over 25 words in body copy (fail listing file + sentence)
- Every parameter has a non-empty `inPlainWords` field
- `inPlainWords` contains no digits, no parentheses, ≤20 words
- A banned-jargon list (renal, hepatic, glycaemia, oedema, idiopathic,
  aetiology, etc.) does not appear without an adjacent plain-word gloss
- Average words-per-sentence per page ≤ 18
- No paragraph over 4 sentences

---

## 🧭 DIRECTION FIELD (good / bad / balance)

**Purpose:** people understand "good cholesterol" instantly. Where a
direction is clinically true and citable, say it. Where it is NOT true —
which is the majority — say *that*, because "higher is better" thinking
is actively harmful in health.

```ts
direction: 'higher_is_better' | 'lower_is_better' | 'balance';
directionExplanation: string;   // one plain sentence, REQUIRED
directionSource?: CitationRef;  // REQUIRED when not 'balance'
```

- `higher_is_better` — e.g. HDL, eGFR. Requires a citation.
- `lower_is_better` — e.g. LDL, triglycerides, HbA1c, CRP. Requires a citation.
- `balance` — sodium, potassium, calcium, TSH, haemoglobin, most others.
  Explanation must state it plainly: *"This isn't a case where higher or
  lower is better. Your body keeps this in a narrow band, and both
  directions matter."*

**DEFAULT IS `balance`.** Only set a direction where a named body
genuinely supports it. Do not guess. Do not set a direction to make a
page feel more helpful.

**HARD RULE:** the direction label NEVER overrides or contradicts the
computed flag. A very high HDL still shows whatever flag the lab's range
produces. Direction is educational context, not a verdict. Assert this
in tests.

**UI:** a small labelled chip on the parameter card and page — colour +
icon + text ("Higher is generally better", "Lower is generally better",
"Kept in balance"). Never red. Never replaces the flag chip.

---

## ❓ DOCTOR QUESTIONS — UNLIMITED, GROUPED, REPORT-DERIVED

The current hard cap of 3 is removed. It is arbitrary and backwards: the
person with the most flagged values gets the least help.

**New shape:**
```ts
interface QuestionGroup {
  group: 'about_this_result' | 'what_to_do_next' | 'about_retesting'
       | 'about_the_bigger_picture';
  questions: string[];   // ordered most-important first
}
```

**Rules:**
- **No cap.** As many as are genuinely useful. A page with one mild
  finding may have 3; a complex report may warrant 10–12.
- **Ordered by importance** — if the user only asks two, they ask the
  right two.
- **Specific, not generic.** Not "Should I take a supplement?" but
  *"My vitamin D is 18 ng/mL — is a supplement appropriate, and should
  I retest before or after starting?"* Specificity is what makes this
  genuinely useful to a doctor.
- **Never contains a drug name or dosage** (T7).
- **Never phrased as self-diagnosis** ("Do I have diabetes?" is banned;
  *"My HbA1c is 6.6% — what does this mean for me, and what happens
  next?"* is correct).

**REPORT-DERIVED QUESTIONS (the important new capability).**
On the results page, questions must be generated from the user's ACTUAL
report, not read from a static list. Specifically:
1. **Value-specific** — the question names the user's real number.
2. **Cross-parameter** — where two or more values relate, generate a
   combined question. Examples: low B12 together with high MCV; low
   ferritin together with low haemoglobin; high triglycerides together
   with low HDL; raised ALT together with raised GGT; high TSH together
   with normal T3/T4. Build a `lib/questions/combinations.ts` rules
   table for these relationships — **each combination rule must carry a
   citation** for why the pairing is clinically discussed together.
3. **Trend-aware** — if the user has previous reports, generate a
   question about the change ("My LDL has risen from 118 to 148 over
   six months — what would you suggest?").
4. **Coverage-aware** — if a panel is partially tested, a question about
   whether the rest is worth doing (informational, not a recommendation).

Deterministic parts (which values, which combinations, what changed)
are computed in code. The AI only phrases them. Assert in tests that
every number appearing in a generated question exists in the report data.

---

## 📱 MOBILE DENSITY (independent workstream)

Mobile is the primary device. The current spacing is desktop-first and
costs excessive scroll.

**D1. Mobile spacing scale.** Add mobile-specific values to the `@theme`
tokens — roughly 60–70% of desktop for section gaps and card padding.
Same design language, less air.

**D2. Parameter card redesign (results page — biggest win).**
Current: 5 stacked blocks per parameter. New:
- Row 1: parameter name (left) + value with unit (right, tabular numerals)
- Row 2: lab's range (left) + status chip with colour+icon+label (right)
- Row 3: the plain-language line — **only when the value is flagged.**
  Normal values do not need a sentence saying they are normal.
This roughly halves card height and usefully makes abnormal values
visually taller, so they stand out.

**D3. Progressive disclosure on long content pages.** On mobile,
collapse secondary sections (full band table, FAQ, Sources, related
links) into accordions. **The content must remain in the HTML** —
collapsed, never lazy-loaded — so crawlers and AI engines still read it.
Always visible without expanding: the answer-first opening, the plain
words line, the direction chip, and the user's relevant band.

**D4. Single margin convention.** `margin-bottom` only, never
`margin-top`, to eliminate stacked/collapsed margin waste. Sweep
existing components.

**D5. DO NOT compress these** — they are doing psychological work:
- The breathing room around the results summary (the calming beat)
- The urgent-care callout when a critical value exists (crowding it
  reduces salience, which is a safety property)

**D6. Page-height budgets, enforced by Playwright at 390px:**
- Results page with 14 parameters: ≤ 6000px total document height
- A parameter page: ≤ 9000px
- Dashboard with 3 reports: ≤ 3500px
Fail the test if exceeded. This turns "feels too long" into a regression
test.

---

## 🔍 SEO / AEO / GEO — ALL 26 RULES STILL APPLY

Every page touched today must still satisfy the full Day-6 checklist,
and `verify-seo` must remain green at 100%. Restated for enforcement:
unique ≤60-char title with primary keyword; unique 120–155-char
answer-first meta description; canonical + OpenGraph; exactly one h1
containing the primary keyword in layman's phrasing; ≥3 h2s of which ≥2
are question-form; no skipped heading levels; `primaryKeyword` in title,
h1, meta and first 150 words at <2.5% density; `MedicalWebPage`/
`Article` + `FAQPage` + `BreadcrumbList` JSON-LD, all parseable with
required fields; answer-first opening; ≥4 FAQ pairs; inline citations +
Sources section; server-rendered body (opening sentence present in
initial HTML); real `<table>` markup with `<th>`; **zero orphan pages —
every page reachable from nav/footer/index within two clicks**; ≥3
contextual internal links; in sitemap + llms.txt; alt/aria on every
image; colour+icon+label for all status; 44px touch targets; no
horizontal scroll at 390px; visible `Last reviewed:` date.

**Rewriting copy must not break SEO.** After every content rewrite,
`verify-seo` must still pass — particularly the keyword-in-first-150-
words rule, which naive simplification can break. Assert it per phase.

---

## 🧪 TESTING STANDARD (every phase — three parts, no exceptions)

**Part 1 — vitest: positive, negative, edge.** Named cases, all three
categories, every phase.

**Part 2 — Playwright at 390×844 AND 1280×800.** For every phase that
touches pages: HTTP 200, `<h1>` renders, new content visibly rendered
(visibility assertions, not just DOM presence), **zero console errors
or pageerrors**, no horizontal scroll at 390px, interactive elements
work when clicked, and at least one representative page per type
reached by CLICKING from the homepage nav (never by direct URL).

**Part 3 — verifiers.** `verify:content`, `verify:seo`, `verify:pii`
green. Extend the verifiers in the same phase that introduces a new
rule or field.

**Plus:** re-run the FULL vitest suite and `e2e/site-coverage.spec.ts`
in every phase gate. A phase that breaks earlier work is not done.

**Fix-and-retest protocol.** Read the actual error, diagnose the real
cause, fix, rerun. Repeat until green. After 5 genuine attempts on one
failure, log it precisely in `PROJECT_CONTEXT.md` Open items and
continue. **Never delete a failing test. Never weaken an assertion.
Never skip a test. Never change an expected value to match wrong output.**

---

## PHASE 0 — STANDARD DEFINITION + ENFORCEMENT FIRST

Build the enforcement before writing any content, so violations fail
immediately rather than accumulating.

**0.1** Perform all reads listed above. Record current counts of
parameters, panels, pregnancy pages, articles.

**0.2** Extend `lib/types.ts` content types with:
`inPlainWords: string`, `direction`, `directionExplanation`,
`directionSource?`, `questionGroups: QuestionGroup[]` (replacing the
capped `questionsForDoctor: string[]` — migrate existing data, do not
lose it).

**0.3** Extend `scripts/verify-content.ts` with the S1–S8 measurable
rules listed under the Plain-Language Standard, plus:
- Every parameter has `inPlainWords` and it passes its constraints
- Every parameter has a `direction` and `directionExplanation`
- Any non-`balance` direction has a `directionSource`
- No question contains a drug name, dosage, or self-diagnosis phrasing
- Question groups are non-empty and ordered

**0.4** Extend `scripts/verify-seo.ts` to cover the new fields and to
re-assert the keyword rules after rewrites.

**0.5** Add `e2e/mobile-density.spec.ts` with the D6 page-height
budgets. Run it now against the current site and **record the current
heights in the report** — this is the before-measurement that proves
the improvement.

**0.6** Write the Plain-Language Standard (S1–S8), the direction rules,
and the no-cap questions rule into `PROJECT_CONTEXT.md` as **permanent
standing rules for all future content.**

Gate: verifiers run (they will FAIL against existing content — that is
expected and correct; record the failure count as the work list).
Commit.

---

## PHASE 1 — MOBILE DENSITY (do first: benefits every page immediately)

Implement D1–D5. This is CSS tokens and component structure, so all
~180 existing pages benefit the moment it lands, independent of content.

**PHASE 1 TESTS**

Positive: mobile spacing tokens resolve at 390px and differ from
desktop; parameter card renders name+value on one row; flagged
parameters render the explanation line; accordions expand on click;
collapsed accordion content is present in the DOM (SEO safety).

Negative: normal-valued parameters do NOT render an explanation line;
no component uses `margin-top` (grep assertion across components);
accordion content is NOT lazy-loaded (assert present in initial HTML
before any interaction); the results summary and urgent-care callout are
NOT compressed (assert their spacing is unchanged).

Edge: a parameter with a very long name wraps without breaking the row
layout; a report with 1 parameter and a report with 40 parameters both
render correctly; a value with many decimal places doesn't overflow;
accordion with empty content doesn't render an empty expander.

**PHASE 1 PLAYWRIGHT** (`e2e/mobile-density.spec.ts`): all D6 height
budgets pass at 390px; no horizontal scroll on any page type; accordion
click expands and content becomes visible; tap targets ≥44px on the
results page; **paste before/after heights in the phase output.**

Gate: 3-part standard + full regression + site-coverage. Commit.

---

## PHASE 2 — DIRECTION FIELD ACROSS ALL PARAMETERS

**2.1** Set `direction` for all 151 parameters. **Default `balance`.**
Only assign `higher_is_better` or `lower_is_better` where a named body
genuinely supports it, with a citation.

**2.2** Write `directionExplanation` for every parameter in plain
language (S1–S8 apply). For `balance`, explicitly correct the
misconception as specified above.

**2.3** Render the direction chip on parameter pages and results cards
(colour + icon + label, never red, never replacing the flag chip).

**PHASE 2 TESTS**

Positive: every parameter has a direction and explanation; HDL is
`higher_is_better` with a citation; LDL is `lower_is_better` with a
citation; sodium is `balance`; the chip renders with icon and text.

Negative: no non-`balance` direction lacks a citation (assert across
ALL parameters); the direction chip never uses the critical-red token;
**a high HDL value still shows its computed flag** (assert the direction
does not override the flag) — this is the safety-critical assertion.

Edge: a parameter where the direction is genuinely contested renders
`balance` with an explanation of the disagreement; a parameter with no
citation available is `balance` (never guessed); the chip renders
correctly at 390px without wrapping awkwardly.

**PHASE 2 PLAYWRIGHT**: chip visible on parameter page and results card
at both viewports; text label readable (not icon-only); no console errors.

Gate: 3-part standard + regression + site-coverage. Commit.

---

## PHASE 3 — DOCTOR QUESTIONS: REMOVE CAP, GROUP, EXPAND (static pages)

**3.1** Migrate every parameter, panel and pregnancy page from the
capped 3-question list to `questionGroups`. **Expand the content** — as
many genuinely useful questions as the topic warrants, ordered by
importance, grouped, specific rather than generic.

**3.2** Render grouped questions with group headings. On mobile, groups
beyond the first collapse into accordions (content still in HTML).

**PHASE 3 TESTS**

Positive: no page has exactly-3 questions by construction (assert the
cap is gone — some pages should have >3); every question group is
non-empty; questions render grouped with headings; questions name
specific values or situations rather than generic phrasing.

Negative: no question contains a drug name or dosage; no question is
phrased as self-diagnosis ("Do I have…"); no question group is empty;
no page regressed to fewer questions than it had before (assert count
≥ previous).

Edge: a parameter warranting only 2 questions renders cleanly without
padding to a quota; a page with 12 questions renders without overflow at
390px; a group with a single question doesn't render a broken accordion.

**PHASE 3 PLAYWRIGHT**: question groups visible and expandable; readable
at 390px; reachable by clicking from nav.

Gate: 3-part standard + regression + site-coverage. Commit.

---

## PHASE 4 — PLAIN-LANGUAGE REWRITE OF ALL EXISTING CONTENT

**This is the largest phase. All existing content must meet S1–S8 by the
end of it.** Work in this priority order so that if anything is
incomplete, it is the least-trafficked content:

1. CBC parameters + CBC panel
2. Lipid + Diabetes parameters and panels
3. Liver + Kidney parameters and panels
4. Vitamins + Iron parameters and panels
5. Thyroid parameters and panel
6. Remaining panels and parameters (electrolytes, minerals, hormones,
   cardiac, inflammation, urine)
7. Pregnancy cluster
8. Learn articles + report-mechanics cluster

For every page: add `inPlainWords`; rewrite `whatItIs`, `whyTested`,
`highMeans`, `lowMeans`, `factorsAffecting` and all band prose to S1–S8;
add lived-experience grounding (S3) where clinically honest; keep every
citation intact.

**Rewriting must not break SEO.** After each priority group, run
`verify-seo` and confirm 100% — especially primary-keyword presence in
the first 150 words, which simplification can accidentally remove.

**Run `verify-content` after each priority group**, not just at the end,
so drift is caught early.

**PHASE 4 TESTS**

Positive: 100% of parameters have `inPlainWords` passing its
constraints; average words-per-sentence ≤18 on every page; no sentence
>25 words anywhere; no paragraph >4 sentences.

Negative: banned jargon absent without a plain gloss; no citation was
lost in rewriting (assert citation count per page ≥ pre-rewrite count);
`verify-seo` still 100% (no keyword or structure regression); no page
lost its FAQ block or Sources section.

Edge: a parameter whose concept is genuinely hard to simplify (e.g.
anion gap, RDW) still has a valid `inPlainWords` and does not resort to
jargon; a parameter with no lived-experience symptom omits S3 rather
than inventing one; Devanagari or unusual characters in any content
render correctly.

**PHASE 4 PLAYWRIGHT**: spot-check 10 rewritten pages across different
panels render correctly at both viewports; `inPlainWords` line visible
above the fold on mobile; no console errors; site-coverage still green.

Gate: 3-part standard + regression + site-coverage + `verify-content`
0/0 on ALL content. Commit after each priority group (8 commits).

---

## PHASE 5 — REPORT-DERIVED QUESTION ENGINE

**5.1** `lib/questions/combinations.ts` — a rules table of clinically
related parameter pairings that are commonly discussed together. Each
rule: the parameters involved, the flag pattern that triggers it, the
question template, and **a citation for why the pairing is discussed
together.** Include at minimum: low B12 + high MCV; low ferritin + low
haemoglobin; high triglycerides + low HDL; raised ALT + raised GGT; high
TSH + normal T3/T4; high fasting glucose + high HbA1c; low vitamin D +
low calcium; raised creatinine + low eGFR.

**5.2** `lib/questions/generate.ts` — deterministic generation:
- Value-specific questions naming the user's real numbers
- Cross-parameter questions from the combinations table
- Trend questions when previous reports exist (naming the actual change)
- Coverage questions when a panel is partially tested
Output is grouped and ordered by importance. **The numbers come from
the database, never from the model.**

**5.3** Wire into the results page, replacing any static question list.

**PHASE 5 TESTS**

Positive: a report with low B12 and high MCV generates the combination
question; a report with two prior results generates a trend question
naming the real change; every generated question names values that exist
in the report data (assert each number appears in the fixture).

Negative: a report with all-normal values generates no alarming
questions and few or none rather than manufactured ones; no generated
question contains a drug name; no question invents a value not in the
data (the critical anti-hallucination assertion); a combination rule
does not fire when only one of its parameters is flagged.

Edge: a report with a single parameter generates sensible questions; a
report with 40 parameters does not generate an unusable wall (assert a
sane practical maximum of ~12 with the most important first, ordered);
a first report generates no trend questions and does not error;
identical values across two reports generate no false "changed" question.

**PHASE 5 PLAYWRIGHT**: results page shows grouped generated questions;
readable at 390px; groups expand; no console errors.

Gate: 3-part standard + regression + site-coverage. Commit.

---

## PHASE 6 — GEMINI ANALYSIS PROMPT REWRITTEN

The live analysis is where the anxious person actually is. It must meet
the same standard as the static pages.

**6.1** Rewrite `prompts/analysis-v1.ts` → `analysis-v2.ts` (version it;
store `prompt_version` as before). Add to the system prompt:
- The full S1–S8 plain-language rules, stated explicitly
- An `inPlainWords` field required per parameter in the output schema
- Direction awareness: the prompt receives each parameter's `direction`
  and must reflect it honestly, never contradicting the computed flag
- Unlimited grouped doctor questions in the output schema, ordered by
  importance
- Explicit instruction that the deterministic questions generated in
  Phase 5 are provided as input and the model may only rephrase them
  more naturally — it must not add numbers of its own

**6.2** Update the output schema and validator: `inPlainWords` present
per parameter; sentence-length rule enforced on model output (reject and
retry once if violated); question groups present; no drug names; no
diagnosis phrasing; no invented parameters or values.

**6.3** Update the golden set to assert the NEW standard — otherwise the
tests would still be passing the old style. Add cases specifically for:
plain-language compliance, direction reflected correctly, grouped
questions present, and a case with many flagged values producing more
than three questions.

**PHASE 6 TESTS**

Positive: analysis output includes `inPlainWords` per parameter; output
passes the sentence-length rule; grouped questions present; a report
with 6 flagged values produces more than 3 questions.

Negative: model output containing a >25-word sentence triggers the retry
path; output containing a drug name fails validation; output
contradicting a direction fails; output inventing a parameter fails;
output with `urgentCare: false` while a critical flag exists still fails
(existing rule, must not regress).

Edge: an all-normal report produces a calm, short output with few
questions; a single-parameter report produces valid output; a report
with an unmatched parameter is handled without inventing an explanation;
Hindi output (if language is hi) still meets the structural rules.

Gate: 3-part standard + golden set green + regression. Commit.

---

## PHASE 7 — CONSISTENCY SWEEP

**7.1** Re-run `verify-content` and `verify-seo` across 100% of content
and fix every remaining violation. Zero tolerance — this is the phase
that guarantees the whole site meets one standard rather than two.

**7.2** Confirm every page is still reachable from the nav (orphan count
zero) after all the restructuring.

**7.3** Confirm no citation was lost anywhere in the rewrite: total
citation count across the content set must be ≥ the count recorded in
Phase 0.

**PHASE 7 TESTS**: `verify-content` 0/0 on all content; `verify-seo`
100%; site-coverage orphan count 0; citation count ≥ baseline; full
vitest suite green; all Playwright specs green.

Gate: everything green simultaneously. Commit.

---

## PHASE 8 — FULL SWEEP, DOCS, DEPLOY

**8.1** Run in sequence until all pass simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii            # must remain 22/22 + canary
npm run verify:content        # 0/0 incl. plain-language rules
npm run verify:seo            # 100% of content pages, all 26 rules
npm run verify:rls
npm run test:e2e              # ALL specs incl. site-coverage + mobile-density
npm run build
```

**8.2** Deploy with the production publish env:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```
Verify on the deployed site at a 390px viewport: a parameter page shows
the plain-words line above the fold; the direction chip renders; a
results page shows grouped questions; page heights are within budget;
staged (cancer-marker) pages still 404.

**8.3** Update `PROJECT_CONTEXT.md`: the Plain-Language Standard S1–S8
as a **permanent rule for all future content**; the direction-field
rules and the default-to-balance discipline; the no-cap grouped
questions rule; the report-derived question engine; mobile density
tokens and the page-height budgets; new numbered lessons; updated
runbook; updated open items.

**8.4** Write `DAY7_REPORT.md` including:
- Phase table with test counts
- **Before/after mobile page heights** for the three budgeted pages
- Count of parameters by direction (`higher_is_better` /
  `lower_is_better` / `balance`) — expect `balance` to dominate
- Average questions per page before and after
- Confirmation that citation count did not decrease
- Any content that could not be simplified without losing accuracy
- Founder review queue (still `reviewed: false`)
- Open items

**8.5** Final commit and push. Print the report.

---

## LAUNCH

```bash
cd ~/Development/ai-healthlens
caffeinate -is claude --dangerously-skip-permissions
```
Paste:
```
Read prompts/DAY7.md carefully and execute it completely, PHASE 0
through PHASE 8. Do not ask for approval.
```
