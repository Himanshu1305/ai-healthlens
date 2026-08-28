# ReadMyReport — Content V2: Purpose, Consequences, Food Sources, Verified Citations

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–9
sequentially. Commit after every numbered milestone. Do not ask for
approval.

**This is the largest content session in the project.** Six changes
across 151 parameter pages, with genuine research required per
parameter. It is sequenced by panel with a commit after each group, so
if anything is left incomplete it is the least-trafficked content, not
the most important.

---

## WHY THIS SESSION EXISTS

The founder reviewed every parameter page. The verdict, in his words
about `/parameters/serum-iron`:

> "Serum iron shows how much iron is moving through your blood right
> now... as a patient or reader, my question would be — so what? What
> is the use, what does it do in my body? Why do doctors get it tested
> so often? Is it good for immunity or gut health or what?"

The pages are accurate, cited, plain-language and structurally correct.
They describe what a test measures. They do not explain **why it
matters to the person reading it.**

That gap is what this session closes.

---

## THE SIX CHANGES

| # | Change | Scope |
|---|---|---|
| 1 | Relabel the `balance` direction chip | All 136 balance parameters |
| 2 | Purpose — the "so what?" answer | All 151 |
| 3 | Consequences of high and low, as mechanism | Where citable |
| 4 | Natural food sources, Indian **and** international | Where meaningful |
| 5 | Citation refresh with document titles and verified links | All 151 |
| 6 | Age and gender sections | Where citable |

Plus cross-links between confusable pairs (CRP/hs-CRP, ferritin/serum
iron, Total/Free T3, LDL/Non-HDL, and any others found).

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — the
plain-language standard S1–S8, the truth rules, the direction field
rules, the repetition and page-duplication rules, and every numbered
lesson. Then read: `content/parameters/types.ts`,
`content/parameters/data.ts` and its `facts/*.json` generators,
`content/parameters/answer-ledes.ts`, `content/parameters/directions.ts`,
`content/parameters/panels.ts`, `app/parameters/[slug]/page.tsx`,
`scripts/verify-content.ts`, `scripts/verify-seo.ts`,
`lib/content/plain-language.ts`, `locales/en.json`,
`app/globals.css` (@theme tokens), `e2e/mobile-density.spec.ts`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause (not the symptom), fix the cause,
rerun that gate. Repeat until green. After five genuine attempts on one
failure, log it precisely in `PROJECT_CONTEXT.md` Open items (file,
test name, exact error, what was tried, why it could not be fixed) and
continue to the next phase. **Never delete a failing test. Never weaken
an assertion. Never skip a test. Never change an expected value to
match wrong output. Never comment out a check to make a build pass.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies,
`supabase/migrations/`. `verify:pii` must stay 22/22 + canary.

**Tailwind v4:** tokens are CSS variables in `app/globals.css` under
`@theme`. Never create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, Inter banned, status = colour +
icon + text label, **red ONLY for critical medical values**,
mobile-first, 44px touch targets, no horizontal scroll at 390px.

---

## ✍️ THE WRITING STANDARD

### Sentence discipline — unchanged

S1–S8 from PROJECT_CONTEXT still apply in full. Max 25 words per
sentence, average ≤18 per page, one idea per sentence, no paragraph
over 4 sentences, everyday words, active voice, second person, calm
register.

**Do not raise the reading level.** Short sentences help anxious
readers regardless of education. Health anxiety measurably reduces
comprehension.

### What changes is stance, not vocabulary

The pages currently read encyclopedically — accurate, and addressed to
nobody:

> "Serum iron shows how much iron is moving through your blood right now."

Write instead as if answering **a specific person who has just read
their own result and is confused**:

> "Serum iron measures the iron currently travelling in your
> bloodstream. Your body uses that iron to build haemoglobin, the
> protein in red blood cells that carries oxygen to your muscles and
> organs [WHO, 2011]. When people feel persistently tired, this is one
> of the first things a doctor checks."

Same facts. Same sentence length. Different stance.

**Warmth is not softness.** No "don't worry", no false reassurance, no
exclamation marks, no cheerfulness. Warmth here means acknowledging why
someone is reading. Where a page opens on something confusing, say so:
"That number probably means nothing to you yet. Here is what it is
measuring."

### Analogies — simple and literal

Good: "Calcium is the building material your bones are made of."
Good: "White blood cells are your body's defence system."
Good: "Haemoglobin is the delivery van that carries oxygen."

**Bad: "Cholesterol is like plaque building up in a pipe."** Vivid and
wrong enough to matter — it implies a mechanism that is not how
atherosclerosis works, and it will frighten people inaccurately.

Keep analogies concrete, literal and short. One per parameter at most.
If no honest analogy exists, write none.

---

## ⛔ TRUTH RULES (absolute — violations are launch-blocking)

**T1.** Never claim data does not go to the internet. Banned: "never
leaves your device", "never goes online", "fully offline",
"zero-knowledge", "end-to-end encrypted".

**T2.** The IMA does not publish reference ranges. Banned: "IMA range".

**T3. EVERY NUMBER MUST BE CITED** — see the citation standard below.

**T4.** No medication names, no dosages, no treatment protocols. This
extends to food sources: **foods are permitted, supplement products and
doses are not.** "Vitamin D is found in fatty fish and egg yolk" is
fine. "Take 60,000 IU weekly" is banned.

**T5.** Say "understand / track / prepare / explain / check / learn".
Never "diagnose / detect disease / screen for / medically reviewed /
AI doctor / cure / treat".

**T6.** No medical reviewer exists. Never imply one.

**T7. Consequences are MECHANISM, never PREDICTION.**
Permitted: "Low vitamin D reduces how much calcium your body absorbs
from food, which affects bone strength over time [Endocrine Society]."
Banned: "Low vitamin D causes osteoporosis." / "If your vitamin D stays
low you will develop..." / any statement about what will happen to the
reader.

**T8.** Symptom content only as preparation for a medical conversation,
never as "symptoms of [disease]".

**T9.** Visible `Last reviewed:` date on every page.

---

## 📚 THE CITATION STANDARD — NEW AND STRICTER

Every citation to date has been a body and a year: `[WHO, 2011]`.
Honest, but **a reader cannot verify it and neither can Google.**

### The new requirement

Every entry in a page's Sources section must carry:
1. **The body's full name** — "World Health Organization (WHO)"
2. **The document title** — not just the body
3. **The year**
4. **A resolvable URL where one genuinely exists**

Inline markers stay short — `[WHO, 2011]` — and resolve to the full
entry in Sources.

### The absolute rule on links

**A fabricated URL is far worse than no URL.** A link that 404s or
points at the wrong document destroys credibility more than a bare body
name ever would.

Therefore:
- Include a URL **only** if you can verify it resolves to the cited
  document. Fetch it. Do not construct it from a pattern.
- If a URL cannot be verified, give the full citation **without** a
  link — body, document title, year — and note it.
- Some sources genuinely have no stable public URL: paywalled journal
  articles, documents behind institutional logins, PDFs that move.
  That is fine. State the citation fully and omit the link.

**Never invent a URL. Never guess at one. Never adapt a URL you have
seen for a different document.**

### Citation refresh

For every parameter, actively research whether newer authoritative
guidance exists than what is currently cited.

- If newer guidance exists and changes the threshold → update the
  number and the citation, and note the change in the report.
- If newer guidance exists and confirms the threshold → cite the newer
  document.
- **If the older document is genuinely still the governing source**
  (many are — WHO 2011 haemoglobin thresholds, for instance, remain
  current) → keep it, and rely on the visible `Last reviewed` date to
  signal currency. **Do not manufacture a newer citation that says the
  same thing.**

State in the report, per parameter: refreshed / confirmed-still-current
/ no newer source found.

### Approved bodies

WHO, ADA, RSSDI, ATA, NCEP/ATP III, AHA/ACC, KDIGO, CLSI, ICMR, NIN
(National Institute of Nutrition, India), FOGSI, ACOG, Endocrine
Society, Lipid Association of India, British Journal of Haematology,
USDA FoodData Central, EFSA (European Food Safety Authority), and
named peer-reviewed studies with author, journal and year.

---

## 🍎 FOOD SOURCES — INDIA **AND** INTERNATIONAL

The product is India-first but globally ambitious. Reference ranges
already show Indian and international data side by side. **Food must
follow the same pattern.**

Each food section carries both:
- **Indian sources** — cite ICMR-NIN Indian Food Composition Tables.
  Ragi, sesame, mustard oil, Indian fish varieties, dals, leafy greens
  as relevant.
- **International sources** — cite USDA FoodData Central or EFSA.
  Fortified milk, salmon, fortified cereals as relevant.

Someone in Hyderabad and someone in Toronto should both find their food
on the same page, both cited.

**Only where meaningful.** Creatinine, eGFR, MCV, RDW and many ratios
have no useful dietary angle. **Do not force the section.** A padded
food list on a parameter where diet is irrelevant is filler, and the
report must state which parameters got the section and which did not.

**Foods only.** No supplement products, no brands, no doses (T4).

---

## 👥 AGE AND GENDER SECTIONS

Add only where a **citable source** gives different ranges for
different groups. Examples where this genuinely exists: calcium in
children and pregnancy, haemoglobin by sex and in pregnancy, TSH by age
and trimester, ferritin by sex, creatinine by sex and muscle mass,
vitamin D in pregnancy.

Indian data where it exists (ICMR, RSSDI, FOGSI, named Indian studies);
international where no Indian data exists (WHO, ATA, ACOG, Endocrine
Society). State which is which.

**Never invent a stratified range.** For most parameters no published
age-stratified interval exists — say nothing rather than guessing. The
existing honest fallback applies: the range printed on the reader's own
report is the reliable comparison.

---

## 🔗 CROSS-LINKS BETWEEN CONFUSABLE PAIRS

Readers routinely confuse closely related tests. Each page in a pair
must explain the difference plainly and link to its counterpart.

Known pairs — find others during the pass and list them in the report:
- **CRP and hs-CRP** — same protein, different assay sensitivity.
  Standard CRP detects large rises from infection and acute
  inflammation. High-sensitivity CRP detects small variations used in
  cardiovascular risk assessment.
- **Ferritin and serum iron** — stored iron versus circulating iron.
- **Total T3 and Free T3** (and T4 equivalents) — bound versus
  unbound hormone.
- **LDL and Non-HDL cholesterol** — one fraction versus all
  atherogenic fractions.
- **Haematocrit and haemoglobin** — proportion versus concentration.
- **BUN/urea and creatinine** — two kidney markers with different
  sensitivities.

Every claim about the difference needs a citation like any other.

---

## 🔍 SEO / AEO / GEO — ALL 26 RULES HOLD, PLUS NEW SURFACE

The full Day-6 checklist still applies and `verify-seo` must stay at
100%. Restated for enforcement:

**Head:** unique `<title>` ≤60 chars with the primary keyword; unique
meta description 120–155 chars, answer-first; canonical absolute from
`lib/brand.ts`; OpenGraph title/description/image; content pages
indexable.

**Headings:** exactly one `<h1>` containing the primary keyword in
layman's phrasing; ≥3 `<h2>` of which ≥2 are question-form; no skipped
heading levels.

**Keywords:** `primaryKeyword` present in title, h1, meta description
and the first 150 words; density under 2.5%. **The rewrite must not
strip the keyword out of the opening** — this is the most likely SEO
regression in this session and must be asserted per phase.

**Structured data:** `MedicalWebPage` + `FAQPage` + `BreadcrumbList`
JSON-LD, all parseable with required fields.

**Content structure:** answer-first opening; ≥4 FAQ pairs; inline
citations plus a Sources section; **real `<table>` markup with `<th>`**
for any tabular data (AI engines extract tables; CSS-grid fakes are
invisible to them); body server-rendered so the opening sentence is in
the initial HTML.

**Linking:** zero orphan pages — every page reachable from nav within
two clicks; ≥3 contextual internal links; present in `sitemap.ts` and
`public/llms.txt`.

**Accessibility:** meaningful `alt`/`aria-label` on every image and
SVG; decorative graphics `aria-hidden`; colour + icon + text for all
status; 44px touch targets; no horizontal scroll at 390px.

**Freshness:** visible `Last reviewed:` date — now genuinely meaningful
because of the citation refresh.

### The new sections create new keyword surface

This is a large part of why the session is worth running:
- Purpose sections capture "what does vitamin D do in the body"
- Consequences capture "what happens if vitamin D is low"
- Food sections capture "foods rich in vitamin D" **and** "vitamin D
  rich foods in India" — two different searches, one honest page
- Age sections capture "calcium range for pregnant women", "normal TSH
  by age"
- Cross-link sections capture "CRP vs hs-CRP difference"

Each new section is a new question-form H2, which is additional
long-tail surface and additional FAQ schema.

**Write the new H2s as real search phrasing**, not as labels. "What
does vitamin D actually do in your body?" beats "Function". "What
happens when your vitamin D is low?" beats "Deficiency".

---

## ⚠️ EXISTING RULES THE NEW CONTENT MUST NOT BREAK

**The repetition rule.** `inPlainWords`, `answerLede`, `whatItIs` and
`whyTested` may not share more than 3 consecutive words with each
other. Adding purpose and consequences sections risks reintroducing
overlap — `verify-content` enforces this and must stay 0/0.

**The page-duplication rule** from the last fix — the lede must not
repeat the section text below it.

**Mobile height budgets** (`e2e/mobile-density.spec.ts`). Six new
sections make pages substantially longer. **If a page exceeds budget,
collapse secondary sections into accordions with the content still
present in the HTML — never trim substance to fit.** Collapsed, not
lazy-loaded, so crawlers still read it.

**`verify:pii` 22/22 + canary** — nothing here touches it, but assert.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | Parameter pages (151) | Six new content areas | Height budget, SEO regression |
| 2 | `verify-content` | New rules for citations, food, consequences | Must be extended first |
| 3 | `verify-seo` | Longer pages, new headings | Keyword-in-first-150-words |
| 4 | Search index | Built from parameter content | Regenerate after change |
| 5 | `llms.txt` | Content map | Regenerate, restore staging artefact |
| 6 | JSON-LD FAQPage | Built from FAQ entries | New Q&As must parse |
| 7 | Results page cards | Read the direction chip label | Chip relabel must render |
| 8 | Comparison view | Reads direction | Same |
| 9 | Panel pillar pages | Link to parameters | Still accurate |
| 10 | Mobile density spec | Page heights | Budgets must still pass |
| 11 | Doctor-visit PDF | Reads parameter content | Must not overflow |
| 12 | **Gemini analysis prompt** | Explains parameters at results time | Tone must match the new pages |
| 13 | **Results assistant** | "Explain simpler" reads parameter data | Must not contradict page content |
| 14 | Pregnancy cluster | Separate content set, same standards | Drift between the two |
| 15 | Panel pillar pages | Summarise their parameters | Must stay accurate after rewrite |
| 16 | Core Web Vitals | Longer pages, more DOM | LCP/CLS on mobile |

Before Phase 1, run and paste:
```bash
grep -rln "direction\|Kept in balance\|whatItIs\|whyTested" \
  app/ lib/ components/ content/ scripts/ \
  --include="*.ts" --include="*.tsx" 2>/dev/null | sort
```
State for each file: verified-unchanged / needs-update / needs-new-test.

---

## 🧪 TESTING STANDARD (every phase — three parts)

**Part 1 — vitest:** positive, negative, edge named cases.

**Part 2 — Playwright at 390×844 AND 1280×800:** HTTP 200, exactly one
`<h1>`, new content *visibly* rendered (visibility assertions, not DOM
presence), **zero console errors and pageerrors**, no horizontal scroll
at 390px, accordions expand on click with content present in the HTML
before interaction, at least one page reached by CLICKING from nav.

**Part 3 — verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans, `e2e/mobile-density.spec.ts`
within budget.

---

## 🔄 ROLLBACK

```bash
git tag pre-content-v2 && git push origin pre-content-v2
```
Revert:
```bash
git reset --hard pre-content-v2
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** — stop and revert after five genuine attempts if:
- `verify-content` cannot reach 0/0 with more than 10 unfixable
  violations
- `verify-seo` drops below 100% and cannot be restored
- The total citation count decreases (sources lost in rewriting)
- Mobile height budgets cannot be met even with accordions
- `verify:pii` drops below 22/22

---

## PHASE 0 — PRE-FLIGHT AND VERIFIER EXTENSION

**0.1** Perform every read in Global Rules. Paste the downstream
inventory grep with a disposition per file.

**0.2** Baseline — all green before starting:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

**0.3** Record the citation baseline — the rewrite must never reduce it:
```bash
grep -o "\[[A-Za-z/ ]*, *[0-9]\{4\}\]" content/parameters/*.ts \
  content/parameters/facts/*.json 2>/dev/null | wc -l
```
Paste the number.

**0.4 Extend the content type** (`content/parameters/types.ts`):
```ts
/** Why this matters to the reader — the "so what?" answer. */
purpose: string;
/** One simple, literal analogy. Omit if none is honest. */
analogy?: string;
/** Mechanism only, never prediction. Omit if not citable. */
consequencesHigh?: string;
consequencesLow?: string;
/** Food sources — India and international. Omit where not meaningful. */
foodSources?: {
  indian?: { foods: string; source: CitationRef };
  international?: { foods: string; source: CitationRef };
};
/** Age/sex-specific ranges. Omit unless citable. */
groupRanges?: Array<{
  group: string;          // "Children 1–18", "Pregnancy", "Adults 65+"
  range: string;
  source: CitationRef;
}>;
/** Confusable counterpart, e.g. hs-CRP for CRP. */
comparedWith?: { slug: string; difference: string; source: CitationRef };
```

Extend `CitationRef` to require a document title and allow an optional
verified URL:
```ts
interface CitationRef {
  body: string;        // "World Health Organization (WHO)"
  document: string;    // full document title — REQUIRED
  year: string;
  url?: string;        // ONLY if verified to resolve
}
```

**0.5 Extend `verify-content.ts` BEFORE writing any content**, so
violations fail immediately rather than accumulating:

- Every parameter has a non-empty `purpose`
- `purpose` obeys S1–S8 and shares ≤3 consecutive words with
  `inPlainWords`, `answerLede`, `whatItIs` and `whyTested`
- Every `CitationRef` has a non-empty `document` field
- Any `url` present is a well-formed absolute https URL
- `consequencesHigh`/`consequencesLow`, where present, contain no
  prediction phrasing — extend the banned list with "will develop",
  "will cause", "leads to disease", "you will get", "results in
  [disease]"
- `foodSources`, where present, contain no dose, no unit of measure
  attached to a supplement, and no brand name
- `groupRanges`, where present, every entry has a citation
- The existing repetition and page-duplication rules still pass

Run it now. It will fail against existing content — **record the
failure count; that is the work list.**

**0.6 Extend `verify-seo.ts`** to assert the new sections do not break
the keyword rules: primary keyword still in the first 150 words after
the rewrite, meta description still 120–155 chars, still exactly one
h1, new H2s counted toward the question-form minimum.

**0.7** Tag: `git tag pre-content-v2 && git push origin pre-content-v2`

Commit: "content-v2: extend types and verifiers before writing".

---

## PHASE 1 — THE DIRECTION CHIP RELABEL (quick win, do first)

`"Kept in balance"` is confusing on its own — the label carries no
meaning without the sentence beneath it. The founder chose the
replacement: **"Best within range, not higher or lower"**.

**1.1** Update the string in `locales/en.json`. The other two labels
are unchanged: "Lower is generally better", "Higher is generally
better".

**1.2** Verify it renders on the parameter page, the results card and
the comparison view. The chip is still colour + icon + text, still
never red, and still never overrides the computed flag.

**PHASE 1 TESTS** (`tests/contentv2-direction-label.test.ts`):

Positive: the balance label reads "Best within range, not higher or
lower"; the other two labels are unchanged; the chip renders on the
parameter page and the results card.

Negative: the string "Kept in balance" does not appear anywhere in
`locales/en.json`, any component, or any rendered output (assert by
grep and by rendered HTML); the chip does not use the critical-red
token; the direction label still does not override the flag.

Edge: the longer label does not wrap awkwardly or overflow at 390px;
a parameter with `higher_is_better` is unaffected.

**PHASE 1 PLAYWRIGHT** at 390×844 and 1280×800: `/parameters/vitamin-a`
shows the new label visibly; no horizontal scroll at 390px; zero
console errors.

Gate: 3-part standard + full regression. Commit: "content: relabel the
balance direction chip".

---

## PHASE 2 — PURPOSE, ANALOGY AND CROSS-LINKS (all 151)

This is the change the founder asked for most directly.

**2.0 Work in this order**, committing after each group, so that if
anything is left incomplete it is the least-trafficked content:

1. CBC (haemoglobin, RBC, WBC, platelets, indices, differentials)
2. Lipid + Diabetes
3. Liver + Kidney
4. Vitamins + Iron studies
5. Thyroid
6. Electrolytes, minerals, hormones, cardiac, inflammation, urine

Run `verify-content` and `verify-seo` after **each group**, not only at
the end of the phase. Six commits, not one.

**2.1** For every parameter write `purpose` — two to four sentences
answering:
- What does this substance or measurement **do** in the body?
- **Why** does a doctor order this test?
- What does it connect to that a person actually cares about — energy,
  immunity, bone strength, heart health, kidney function?

It must be **distinct** from `inPlainWords` (orientation) and
`whatItIs` (mechanism). Three different pieces of information, not
three phrasings of one.

Worked example — serum iron:
- `inPlainWords`: "Serum iron measures the iron currently moving
  through your bloodstream."
- `whatItIs`: mechanism — how iron is bound and transported.
- `purpose`: "Your body uses iron to build haemoglobin, the protein in
  red blood cells that carries oxygen to your muscles and organs
  [WHO, 2011]. Iron also supports enzymes involved in immune function
  and energy production [NIN, 2020]. When someone feels persistently
  tired or breathless, iron is one of the first things a doctor checks."

**2.2** Add `analogy` where an honest, literal one exists. One per
parameter at most. Omit rather than stretch.

**2.3** Add `comparedWith` for every confusable pair listed above, and
any others found. Both pages in a pair link to each other and explain
the difference with a citation.

**2.4** Render as a question-form H2 — "What does [parameter] do in
your body?" — placed after the opening and before the ranges.

**PHASE 2 TESTS** (`tests/contentv2-purpose.test.ts`):

Positive: all 151 parameters have a non-empty `purpose`; every purpose
carries at least one citation; CRP and hs-CRP each have `comparedWith`
pointing at the other; the purpose H2 renders as a question.

Negative: `purpose` shares ≤3 consecutive words with `inPlainWords`,
`answerLede`, `whatItIs` and `whyTested` (assert across ALL 151); no
purpose contains a diagnosis phrase or a drug name; no analogy contains
the banned pipe/plaque metaphor; `comparedWith.slug` always resolves to
a real parameter (no dead links).

Edge: a parameter with no honest analogy has `analogy` undefined rather
than a forced one; a parameter with no counterpart has `comparedWith`
undefined; a purpose for an obscure parameter (anion gap, RDW) is still
meaningful rather than filler.

**PHASE 2 PLAYWRIGHT** at both viewports — spot-check 10 across panels
(serum-iron, transferrin, crp, hs-crp, vitamin-d-25-oh, calcium, tsh,
creatinine, hemoglobin, ldl-cholesterol): purpose section visible;
cross-link clickable and navigating correctly; zero console errors; no
horizontal scroll at 390px.

Gate: 3-part standard + `verify-content` 0/0 + `verify-seo` 100% +
full regression + mobile height budgets. Commit: "content: purpose,
analogies and confusable-pair cross-links across all parameters".

---

## PHASE 3 — CONSEQUENCES OF HIGH AND LOW

**3.1** For each parameter, where a **citable mechanism** exists, write
`consequencesHigh` and `consequencesLow`.

**Mechanism, never prediction.** The distinction is not stylistic — it
is the line between health information and medical advice.

Permitted: "Low vitamin D reduces how much calcium your body absorbs
from food. Over time that affects how well bone is maintained
[Endocrine Society, 2011]."

Banned: "Low vitamin D causes osteoporosis." / "If your vitamin D stays
low you will develop bone disease." / any sentence about what will
happen to the reader.

**3.2** Where no citable mechanism exists for a direction, omit that
field. **Do not pad.** Many parameters have a well-documented
consequence in one direction and none in the other.

**3.3** Render as a question-form H2 — "What happens when [parameter]
is low?" — with the calm escalation phrase, not alarm.

**PHASE 3 TESTS** (`tests/contentv2-consequences.test.ts`):

Positive: parameters with well-established consequences (vitamin D,
haemoglobin, calcium, potassium, TSH, ferritin) have at least one
direction populated with a citation; the section renders as a
question-form H2.

Negative — the critical assertions: no consequence text contains a
prediction phrase (assert against the extended banned list); no
consequence names a disease as an outcome for the reader; no
consequence contains a drug name; no consequence uses "dangerous",
"severe" or "alarming" about the reader's likely result.

Edge: a parameter with a consequence in one direction only renders that
one without an empty counterpart section; a parameter with neither
renders no section at all rather than an empty heading; the section
does not push the page over the mobile height budget.

**PHASE 3 PLAYWRIGHT** at both viewports: consequences visible on
vitamin-d-25-oh and hemoglobin; absent (no empty heading) on a
parameter without them; zero console errors.

Gate: 3-part standard + full regression. Commit: "content: consequences
as mechanism, where citable".

---

## PHASE 4 — FOOD SOURCES, INDIAN AND INTERNATIONAL

**4.1** Where diet is genuinely relevant, add `foodSources` with
**both** an Indian and an international entry.

Indian — cite ICMR-NIN Indian Food Composition Tables. Use foods an
Indian reader recognises: ragi, sesame, mustard oil, dals, leafy
greens, Indian fish varieties, jaggery.

International — cite USDA FoodData Central or EFSA. Fortified milk and
cereals, salmon, nuts, whichever are genuinely relevant.

**4.2 Only where meaningful.** Creatinine, eGFR, MCV, MCH, RDW,
ratios, and most calculated values have no useful dietary angle.
**Omitting is correct — padding is not.**

**4.3 Foods only.** No supplement products, no brands, no doses (T4).
The verifier enforces this.

**4.4** Render as a question-form H2 — "Which foods are rich in
[nutrient]?" — with both regions clearly labelled so a reader in either
place finds theirs.

**PHASE 4 TESTS** (`tests/contentv2-food.test.ts`):

Positive: vitamin D, vitamin B12, iron, calcium, folate and vitamin C
all have food sources; each has both an Indian and an international
entry; each entry carries a citation; the Indian entry names foods a
reader in India would recognise.

Negative: no food section contains a dose, a supplement brand or a unit
attached to a supplement (assert); creatinine, eGFR, MCV and RDW have
**no** food section (assert the absence — this is the anti-padding
test); no food claim is uncited.

Edge: a nutrient where Indian composition data does not exist has only
the international entry, and the report says so; a nutrient with only
Indian relevance has only that entry; the section renders correctly at
390px without horizontal scroll.

**PHASE 4 PLAYWRIGHT** at both viewports: food section visible on
vitamin-d-25-oh with both regions; absent on creatinine; zero console
errors; no horizontal scroll.

Gate: 3-part standard + full regression. Commit: "content: food sources
for India and internationally, where meaningful".

---

## PHASE 5 — CITATION REFRESH WITH DOCUMENT TITLES AND VERIFIED LINKS

**This is the phase requiring genuine research.** Budget accordingly.

**5.1** For every parameter, for every citation:
- Add the **document title** (now required by the type)
- Research whether newer authoritative guidance exists
- Add a **verified** URL where one genuinely exists

**5.2 The verification rule.** Before adding any URL, **fetch it and
confirm it resolves to the cited document.** Do not construct URLs from
patterns. Do not adapt a URL seen for a different document. If it
cannot be verified, give the full citation without a link.

**5.3 Classify every citation** in the report as:
- **refreshed** — newer guidance found and adopted
- **confirmed current** — older document is still the governing source
- **no newer source found**

**Do not manufacture a newer citation that says the same thing.** WHO
2011 haemoglobin thresholds, for example, remain current — the honest
handling is to keep them and let the `Last reviewed` date carry the
currency signal.

**5.4** The citation count must not decrease from the Phase 0.3
baseline. Assert it.

**PHASE 5 TESTS** (`tests/contentv2-citations.test.ts`):

Positive: every `CitationRef` has a non-empty `document`; every `url`
present is a well-formed absolute https URL; the total citation count
is ≥ the Phase 0.3 baseline; the Sources section renders full document
titles.

Negative: no citation has an empty or placeholder document title
("TBD", "Various", "Guidelines"); no URL is a bare domain without a
path; no citation attributes a document to a body that does not publish
it (assert a body↔domain mapping — ATA is never cited for lipids, NIN
never for thyroid guidance).

Edge: a citation with no URL renders correctly with body, title and
year; a very long document title does not break the Sources layout at
390px; a citation to a named study renders author, journal and year.

**5.5 Spot-check and report honestly.** Fetch a random sample of 15
URLs and report how many resolved. **State the sample size and result
rather than claiming all links are verified** — you cannot fetch every
URL in a reasonable time, and overclaiming here would be the exact
failure the phase exists to prevent.

Gate: 3-part standard + citation count ≥ baseline + spot-check result
pasted. Commit: "content: citation refresh with document titles and
verified links".

---

## PHASE 6 — AGE AND GENDER SECTIONS

**6.1** Add `groupRanges` **only** where a citable source gives
different ranges by age, sex or life stage.

Genuine examples: calcium in children and pregnancy; haemoglobin by sex
and in pregnancy; TSH by age and trimester; ferritin by sex; creatinine
by sex; vitamin D in pregnancy.

**6.2** Indian data where it exists; international where it does not.
Label which is which.

**6.3 Never invent a stratified range.** For most parameters no
published interval exists — omit the section. The existing honest
fallback stands: the range printed on the reader's own report is the
reliable comparison.

**6.4** Render as a real `<table>` with `<th>` — AI engines extract
tables. Question-form H2: "Does the normal range differ by age or sex?"

**PHASE 6 TESTS** (`tests/contentv2-groups.test.ts`):

Positive: haemoglobin has sex-specific ranges with a WHO citation;
calcium has a pregnancy range; TSH has age-adjusted ranges with an ATA
citation; each renders in a real `<table>` with `<th>`.

Negative: every `groupRanges` entry has a citation (assert across all);
no parameter has an invented stratified range — cross-check a sample
against the cited source; parameters without published stratification
have **no** section rather than an empty table.

Edge: a parameter with only a pregnancy range and no age ranges renders
one row correctly; the table scrolls inside its own container at 390px
without the page scrolling horizontally; a group label containing
non-ASCII renders correctly.

**PHASE 6 PLAYWRIGHT** at both viewports: group table visible on
hemoglobin and calcium; absent on a parameter without stratification;
table scrolls within its container at 390px; zero console errors.

Gate: 3-part standard + full regression. Commit: "content: age and sex
specific ranges where citable".

---

## PHASE 7 — DOWNSTREAM SWEEP

Address every row of the Downstream Impact Inventory and state the
outcome of each in writing.

**7.1** Regenerate `public/search-index.json` — it is built from
parameter content and the new sections should be searchable. Confirm
synonym resolution still works ("Hb" → Hemoglobin, "SGPT" → ALT).

**7.2** Regenerate `public/llms.txt`, then **restore the committed
staging artefact** after `cf:build` per the established lesson.

**7.3** Confirm JSON-LD still parses on 10 spot-checked pages, with the
new FAQ entries included.

**7.4** Confirm the results page and comparison view render the new
direction chip label correctly.

**7.5** Confirm the doctor-visit PDF still generates and does not
overflow with the longer content — it reads parameter data.

**7.6** Confirm panel pillar pages still describe their parameters
accurately after the rewrite.

**7.7 The Gemini analysis prompt.** `prompts/analysis-v2.ts` governs
the explanation a user sees on their *results* page. The parameter
pages now answer "so what?" with warmth; the results page must not
still read encyclopedically, or the product will feel inconsistent
between the page someone lands on from search and the page showing
their own numbers.

Read the analysis prompt and state whether its tone instructions match
the stance established here. **Do not rewrite it in this session** —
changing the live analysis prompt requires the golden-set fixtures to
be updated with it, which is its own piece of work. Record it as an
open item with a specific recommendation.

**7.8 The results assistant.** The `explain_simpler` intent re-explains
a parameter. Confirm it does not contradict the new page content, and
record any inconsistency as an open item.

**7.9 Pregnancy cluster consistency.** `content/pregnancy/data.ts` is a
separate content set with the same reader. State whether it now lags
the parameter pages on purpose, consequences, food and citations. **Do
not rewrite it here** — it is a separate scope with stricter safety
framing. Record the gap and its size.

**7.10 Core Web Vitals.** Six new sections per page increase DOM size
and content length. Confirm the pages still render server-side with the
opening sentence in the initial HTML, that no new client-side
JavaScript was introduced for the accordions beyond what already
exists, and that the largest page's total transfer size has not grown
disproportionately. State the before/after HTML size for the three
largest parameter pages.

**7.7 Mobile height budgets.** Six new sections per page. Verify every
budgeted page is still within budget, using accordions where needed
with content present in the HTML.

**PHASE 7 TESTS:** search index resolves synonyms; JSON-LD parses on
all spot-checked pages; the doctor PDF generates with the new content;
mobile budgets pass; `site-coverage` 0 orphans.

Gate: every inventory row accounted for + full regression. Commit:
"content-v2: downstream sweep".

---

## PHASE 8 — FULL VERIFICATION

**8.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary
npm run verify:content    # 0/0 including all new rules
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # all specs, 0 orphans, budgets met
npm run build
```

**8.2 Regression matrix — every row green before deploy:**

| Area | Check | Result |
|---|---|---|
| Direction chip | New label everywhere, "Kept in balance" gone | |
| Purpose | All 151, distinct from other fields | |
| Consequences | Mechanism only, no prediction phrasing | |
| Food sources | Both regions, no doses, not padded | |
| Citations | Document titles present, count ≥ baseline | |
| Links | Spot-check result reported honestly | |
| Group ranges | Citable only, real tables | |
| Cross-links | Both directions, no dead links | |
| SEO | Keyword still in first 150 words | |
| Repetition rule | Still 0 violations | |
| Mobile budgets | Within limits with accordions | |
| Doctor PDF | Generates without overflow | |
| Analysis prompt | Tone gap recorded as open item | |
| Pregnancy cluster | Gap recorded, not silently ignored | |
| CWV | HTML size not disproportionate | |
| pii-strip | 22/22 + canary unchanged | |

**8.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**8.4 Live verification** — paste each result:
```bash
for p in /parameters/vitamin-d-25-oh /parameters/serum-iron \
         /parameters/crp /parameters/hs-crp /parameters/calcium \
         /parameters/creatinine /parameters/hemoglobin; do
  printf "%-34s " "$p"
  curl -o /dev/null -sw "%{http_code} %{time_total}s\n" \
    "https://readmyreport.com$p"
done
```
All 200, under one second.

```bash
curl -s https://readmyreport.com/parameters/vitamin-a \
  | grep -c "Kept in balance"
```
**Must be 0.**

**8.5** Open three pages in a browser and confirm visually: the purpose
section answers "so what?", the food section shows both regions, the
Sources section shows document titles, and the page does not feel
padded.

---

## PHASE 9 — REPORT

**9.1** Update `PROJECT_CONTEXT.md`: the writing stance (warmth without
raising reading level), the citation standard with document titles and
the never-invent-a-URL rule, the food-sources dual-region pattern, the
mechanism-not-prediction rule for consequences, the anti-padding
principle, and new numbered lessons.

**9.2** Write `CONTENT_V2_REPORT.md` containing the honest coverage
maps — these matter more than the test counts:

- Which parameters received food sources and which did not, with the
  reason
- Which received group ranges and which did not
- Which citations were **refreshed** / **confirmed current** /
  **no newer source found**
- How many citations carry a verified URL, how many do not, and the
  spot-check sample result
- Which parameters have an analogy and which honestly could not
- Every confusable pair cross-linked
- Before/after citation count
- Before/after mobile page heights for the budgeted pages
- Before/after HTML transfer size for the three largest pages
- The tone gap between the parameter pages and the Gemini analysis
  prompt, with a specific recommendation
- The gap between the parameter pages and the pregnancy cluster, with
  its size

**9.3** Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not invent a URL, a document title, or a citation
- Must not manufacture a newer citation that merely restates an older one
- Must not pad food sources or group ranges onto parameters where they
  do not belong
- Must not state a consequence as a prediction about the reader
- Must not name a medication, dose or supplement brand
- Must not raise the reading level or lengthen sentences
- Must not trim substance to meet a height budget — collapse instead
- Must not let the citation count fall below baseline
- Must not edit any frozen file
