# ReadMyReport — Overnight: Content and Housekeeping

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any single failure, log it in PROJECT_CONTEXT.md as an
Open Item and move immediately to the next task. Nothing blocks. Do
not ask for approval at any point.

**A separate session has already fixed the scrubber bug (reference
ranges being redacted), the empty-duplicate-row bug, and the
detection-limit rendering.** Do not repeat that work. If you find
those fixes are not present, log it and continue — do not attempt
them here.

---

## OPERATING PRINCIPLES

**Gemini for all content generation.** `gemini-flash-latest` via
`GEMINI_API_KEY` in `.dev.vars` (try `VITE_GEMINI_API_KEY` as
fallback). 2-second delay between calls.

**Separate commit per task.** Format: `"task-N: description"`

**Every task needs positive, negative and edge tests**, named
explicitly.

**Playwright journeys:** pageerror AND console-error listeners bound
from step 1. `toBeVisible()`, `toHaveCount()`, `.all()` for
collections. Both 390×844 and 1280×800.

**Gates after every task:** `verify:pii` 22/22 + canary,
`verify:content` 0/0, `verify:seo` 100%, `verify:rls` 7/7.

**FROZEN:** `lib/pipeline/pii-strip.ts`, `scrub.ts`, `flagging.ts`
and their `supabase/functions/_shared/` copies.

**Content rules:** every figure cited to ICMR-NIN / USDA / WHO /
ADA / RSSDI or a named study. No health claims. No "widely
considered". No diagnosis language. No medication names or doses.
Uncitable → omitted.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then
`EXTRACTION2_REPORT.md`, `GROWTH_REPORT.md`, `FOODS_REPORT.md`.
Then: `lib/pipeline/` in full (scrub.ts and flagging.ts read-only),
`lib/pipeline/evidence-validator.ts`,
`lib/pipeline/structured-extract.ts`, `lib/pipeline/dedupe.ts`,
`supabase/functions/process-report/`,
`components/ParameterCard.tsx`, `components/ValueLine.tsx`,
`content/hi/parameters/`, `content/understand/`,
`scripts/content-pipeline.ts`, `scripts/assemble-understand.ts`,
`scripts/keyword-gap-analysis.ts`.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, with the scrubber-fix commits present. **If a session
is running, STOP** — wait for the bug-fix session to finish and
deploy first.

```bash
git tag pre-content && git push origin pre-content
```

Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

---

## 🔄 ROLLBACK

```bash
git reset --hard pre-content
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
```

---

## TASK 1 — Move the pipeline scratch file into version control

`/tmp/understand-pages.json` is the pipeline's source of truth but
lives in `/tmp` — it is wiped on reboot and has drifted twice,
causing real data loss during the GROWTH sessions.

Move it to `content/understand/_pipeline/index.json`, update
`content-pipeline.ts` and `assemble-understand.ts` to read and write
there, and commit the current contents.

**TESTS:** *Positive:* the pipeline writes to the new path;
assemble reads it. *Negative:* neither script references `/tmp`
any more (assert by grep). *Edge:* a missing index file is created
rather than crashing.

Commit: `"task-1: pipeline scratch file into version control"`

---

## TASK 2 — Indian-language pages: NATIVE WRITING, NOT TRANSLATION

**This is the most important instruction in this session.**

A page translated from English reads like a translation. Someone
searching "यूरिक एसिड क्या होता है" does not want the English page
in Hindi — they want a page written for them. Different structure,
different examples, its own FAQ questions drawn from how people
actually search in that language.

**The system prompt must instruct Gemini to WRITE, not translate:**

```
You are writing a health reference page in {LANGUAGE} for readers in
India who have just received a lab report.

You are NOT translating an English page. You are writing a fresh
page for someone who searches and thinks in {LANGUAGE}.

You will be given: the parameter name, what it measures, its
reference ranges, and the cited sources. Use these facts. Write the
page yourself.

RULES:
- Write in natural, conversational {LANGUAGE} in {SCRIPT}.
  A reader must not be able to tell this was written by a machine.
- Keep medical test names in English (HbA1c, TSH, ESR) — people
  search these in English even when the rest of the query is in
  {LANGUAGE}.
- Numbers and units stay in Latin digits (13.5, mg/dL), never
  converted to {SCRIPT} numerals.
- Write FAQ questions the way a person would actually type them
  into Google in {LANGUAGE} — not translations of English FAQs.
- Every factual claim carries its citation, exactly as the English
  content does.
- NO health claims, NO diagnosis, NO medication or dose. These
  rules apply in every language.
- Never write the equivalent of "cures", "treats", "medicine for"
  or "will fix".
```

**The language set and page counts:**

| Language | Script | Pages | Reviewer |
|---|---|---:|---|
| Hindi | Devanagari | 15 | Founder reads Hindi |
| Telugu | Telugu | 5 | Available |
| Kannada | Kannada | 5 | Available |
| Malayalam | Malayalam | 5 | Available |

**Tamil is deliberately excluded** — no reviewer is available yet.
Do not generate Tamil pages.

**Hindi — 15 parameters** (the ones with real Indian search volume):
haemoglobin, vitamin D, HbA1c, TSH, lipid profile, uric acid,
creatinine, vitamin B12, calcium, platelet count, ESR, CRP,
SGPT/ALT, urea, thyroid profile.
Some already exist — **skip any that do**, and top up to 15.

**Telugu, Kannada, Malayalam — the same top 5 each:**
haemoglobin, vitamin D, HbA1c, TSH, uric acid.

**Why only 5 for the three new languages:** we have never published
in them. Five pages is enough for a reviewer to judge whether the
writing is natural. If it reads well, the language scales to 15 in
a later session. If it reads stiffly, the prompt gets fixed before
30 more pages exist.

**URLs:** `/hi/parameters/[slug]`, `/te/parameters/[slug]`,
`/kn/parameters/[slug]`, `/ml/parameters/[slug]`.

**Each page needs:** `lang` and `hreflang` set correctly,
`inLanguage` in the JSON-LD, a reciprocal link to and from the
English page, canonical self-referencing, meta under 155 characters.

**PUBLISH STATE:** Hindi publishes to production. **Telugu,
Kannada and Malayalam are built but held in STAGING** —
`publishEnv: 'staging'` — until the founder's reviewers confirm the
writing reads naturally. State this clearly in the report so the
founder knows to flip them after review.

**TESTS:**

*Positive:* every page returns 200 (staging pages in the staging
env); each has a native-script H1; each links to its English
version and back; `inLanguage` correct in JSON-LD.

*Negative — critical:* no banned health-claim phrase in ANY
language — build a banned-phrase list per language covering the
equivalents of cure, treat, medicine, will fix, and diagnose; no
page duplicates an English URL; no page has numerals converted to
native script; `verify:content` 0/0.

*Edge:* a long native-script heading wraps at 390px; a parameter
with no matching food hub renders cleanly; the reciprocal hreflang
resolves in both directions.

Commit per language: `"task-2a: Hindi parameter pages"`,
`"task-2b: Telugu parameter pages (staging)"`,
`"task-2c: Kannada parameter pages (staging)"`,
`"task-2d: Malayalam parameter pages (staging)"`

---

## TASK 4 — Panel landing pages

Individual parameters have `/understand/[slug]` pages. Panels do not.
Build `/understand/cbc-test`, `/understand/lipid-profile-test`,
`/understand/liver-function-test`, `/understand/kidney-function-test`,
`/understand/thyroid-profile-test`.

Each groups its member parameters, explains what the panel is for,
links to every member's landing page and the relevant food hubs.

Target queries: "CBC test kya hota hai", "lipid profile test
normal range", "LFT test results".

**TESTS:** *Positive:* each page 200, links to ≥4 member landings.
*Negative:* no diagnosis; no duplicate H1 with an existing page.
*Edge:* renders at 390px.

Commit: `"task-4: panel landing pages"`

---

## TASK 5 — Comparison pages

Build `/understand/ldl-vs-hdl`, `/understand/tsh-vs-t4`,
`/understand/hba1c-vs-fasting-glucose`,
`/understand/esr-vs-crp`, `/understand/urea-vs-creatinine`.

Each explains what the two measure, how they differ, why a doctor
orders both. Links to both parameter pages.

**TESTS:** *Positive:* each 200, links to both parameters.
*Negative:* no page claims one test is "better"; no diagnosis.
*Edge:* the comparison table renders at 390px without horizontal
scroll.

Commit: `"task-5: parameter comparison pages"`

---

## TASK 6 — 40 remaining Wikimedia food images

Twenty food pages have images. Thirty do not. Source CC-licensed
images from Wikimedia Commons for as many as possible, verifying
each licence via the Commons API.

**TESTS:** *Positive:* iterate all food images with `.all()` —
each has non-empty `alt` and visible attribution. *Negative:* no
image without a verified licence; no empty `src`. *Edge:* a food
with no suitable free image renders cleanly with no broken img tag.

Commit: `"task-6: Wikimedia images on remaining food pages"`

---

## TASK 7 — Nutrition figure spot-check

FOODS and BIGBATCH flagged this: the Gemini-sourced ICMR-NIN and
USDA figures were validated for **citation presence**, not
**numeric correctness**.

Spot-check 15 figures against the actual source tables, prioritising
Indian foods where ICMR values differ most from Western sources:
drumstick leaves, ragi, jaggery, amla, sesame, amaranth leaves,
bajra, moong dal, makhana, poha — plus five high-traffic global
foods.

Paste a table: food, nutrient, published figure, source figure,
match or mismatch. **Correct any mismatch.**

Commit: `"task-7: nutrition figure spot-check and corrections"`

---

## TASK 8 — The 33 local-env e2e residuals

Categorise each: needs a live Edge Function, needs seeded data,
stale assertion, or a real bug.

Stale assertions → update to the current correct text.
Live-env dependencies → `test.skip` with a comment explaining why.
Real bugs → fix.

**Do not weaken any assertion. Do not delete any test.**

State the final count and what remains.

Commit: `"task-8: e2e residuals categorised and reduced"`

---

## TASK 9 — Seasonal content

Three articles targeting seasonal Indian search demand:
- Monsoon fever tests — dengue, malaria, typhoid, CBC
- Winter vitamin D deficiency
- Summer dehydration and electrolyte tests

Content V2 standard, cited, 900–1200 words, 5 FAQs, internal links
to the relevant parameter and `/understand` pages.

**TESTS:** as other articles — 200, unique meta, `verify:content`
0/0, links resolve.

Commit: `"task-9: seasonal content articles"`

---

## TASK 9B — Morphology and qualitative rows on the doctor PDF

**Context from the session that just ran:** the "empty rows" bug was
not empty rows. `RBCs: "Normocytic Normochromic."` and
`Platelets: "Adequate in number & Normal in morphology."` are real
peripheral-smear morphology comments — genuine qualitative findings
with no number, unit or range. They are now **dropped** by
`isEmptyRow` in dedupe.

Dropping them from the results cards is correct — there is nothing
to plot on a ValueLine. **But a morphology comment is clinical
content a doctor would want**, and we are currently discarding it
entirely.

**Decide and implement one of these. State which and why:**

**Option A — surface them in a "Lab comments" section** on the
results page and the doctor PDF: a plain list of the qualitative
findings, no ValueLine, no flag, no interpretation.

**Option B — carry them to the doctor PDF only**, since the doctor
is the audience who can use them, and keep the results page clean.

**Option C — keep dropping them**, and record explicitly in
`PROJECT_CONTEXT.md` that morphology comments are deliberately not
surfaced, so a future session does not "rediscover" this as a bug.

**Recommend B.** The doctor PDF already exists as the clinical
surface, morphology is exactly the kind of detail a doctor reads,
and it keeps the patient-facing results page uncluttered.

**Whichever is chosen, the qualitative rows must not be silently
lost with no record.**

**TESTS:**

*Positive:* a report containing morphology comments renders them on
the chosen surface; the text appears verbatim as printed.

*Negative — critical:* a morphology comment **never gets a flag or
a ValueLine** (there is nothing to compare it against); it is not
counted as a normal or abnormal parameter in the summary; it does
not appear in "questions for your doctor" as if it were a value.

*Edge:* a report with only morphology and no numeric parameters
renders coherently; a very long morphology comment wraps at 390px;
the doctor PDF paginates correctly with the extra section.

Commit: `"task-9b: morphology and qualitative findings surfaced"`

---

## TASK 10 — The Human Tester Pass

**Automated assertions check what we thought to check. This task
looks for what we did not.** Work through it the way a careful
manual tester would, with the source open beside the rendered page.

**10.1 — Script rendering (the highest risk in this session).**

Devanagari, Tamil and Telugu use complex glyph shaping — conjuncts,
ligatures, vowel marks that attach above, below and around the base
character. A missing or wrong font renders them as boxes, broken
clusters, or silently drops diacritics. **This fails silently and
looks fine in a `toBeVisible()` assertion.**

Take a Playwright screenshot of one page per language at 390px and
1280px and inspect each. State the result for every check:

- **Devanagari** — conjuncts render as single glyphs, not as base +
  visible halant + consonant. Check a word with a conjunct such as
  रक्त or स्वास्थ्य.
- **Telugu** — check a word with a subscript consonant, e.g. క్ష,
  and a vowel sign, e.g. కొ.
- **Kannada** — check a conjunct such as ಕ್ಷ and the vowel sign ಕೊ.
- **Malayalam** — check a chillu letter (ൻ, ർ) and a conjunct such
  as ക്ക. Malayalam has the most complex conjuncts of the four.
- **No tofu boxes (□) anywhere** on any page.
- **No text clipped** by line-height that is too tight for the
  taller Indic glyph stack — Devanagari and Telugu need more
  vertical room than Latin. Headings especially.
- The site font stack actually supports each script. If it falls
  back to a system font, **state which font is being used** and
  whether it renders correctly.

**10.2 — Translation quality, not just presence.**

A page that renders is not a page that reads. For one page per
language, check and state:

- The H1 is natural, not a word-for-word calque of the English
- Medical test names are kept in English (HbA1c, TSH) as the rules
  require — users search these in English even in Hindi queries
- No sentence is left in English mid-paragraph
- Numbers and units are in Latin digits, not converted to Devanagari
  numerals
- The FAQ questions read like something a person would actually
  type into Google in that language

**Flag anything that reads as machine translation.** A page that is
technically correct but reads as robotic is worse than no page —
it damages trust with exactly the audience it targets.

**10.3 — Nothing dropped, nothing invented.**

For the panel pages and comparison pages:
- Count the member links each panel page should have. Count what
  renders. **State both numbers.**
- Every link target must exist — **click every internal link on
  five new pages and assert a 200**, not just that the href is
  present.
- No page references a parameter, food or hub that does not exist.

**10.4 — Visual and layout inspection.**

Screenshot each new page type at 390px and 1280px:
- The ReadMyReport logo renders, is not stretched or clipped, and
  sits where the design system specifies
- **No horizontal scroll at 390px** on any new page
- Comparison tables scroll within their container, not the page
- Long Tamil and Telugu words wrap rather than overflowing
- Food page images load, are not stretched, and their attribution
  is legible
- Headings follow a logical order (one H1, no skipped levels)
- Nothing overlaps or collides at either width

**10.5 — SEO integrity on every new page.**

- Every meta description is **under 155 characters** — paste any
  that exceed it
- No two pages share a title or meta description
- `hreflang` is reciprocal — the Hindi page points to English AND
  the English page points back
- `canonical` is self-referential and correct
- JSON-LD parses as valid JSON and carries `inLanguage` for the
  translated pages
- **No cannibalisation** — a Hindi page must not compete with its
  English counterpart for the same query; the H1s must differ in
  language, not just be translations of an identical intent

**10.6 — The new pages under real navigation.**

Automated 200-checks confirm a page responds. They do not confirm a
person can reach it or use it. For one page of each new type
(Hindi, Telugu, panel, comparison, seasonal article):

- **Reach it by clicking** from the nav or an index page — never by
  `goto`. If a page cannot be reached by clicking, it is orphaned
  regardless of what the sitemap says.
- `page.reload()` on it — assert it still renders correctly
- **Navigate away and back** — assert it renders on return
- **Signed out** — assert every new page is fully readable; these
  are public marketing pages and nothing on them is gated
- Assert zero console errors and **zero pageerrors** on each

**10.7 — Cross-surface consistency.**

Pick three parameters that now have an English page, a Hindi page,
a `/understand` landing page and a panel page mentioning them.
**The reference range and units must be identical on all four.**
Any disagreement is a bug — state which surface is wrong.

**10.8 — The nutrition figures actually checked.**

Task 7's spot-check is not a formality. For each of the 15 figures,
paste: food, nutrient, the figure we publish, the figure in the
source table, and match or mismatch. **A "looks about right" is not
a check.** Correct every mismatch and state what changed.

**TESTS:**

*Positive:* every script renders correctly at both widths; every
internal link on the five sampled pages returns 200; all meta
descriptions under 155 chars.

*Negative — critical:* **no tofu boxes on any page**; no page has a
duplicate title or meta; no broken internal link; no nutrition
figure mismatch left uncorrected; no page reads as raw machine
translation.

*Edge:* a very long Telugu heading wraps; a Hindi page with no
matching food hub renders cleanly; a comparison table with five rows
at 390px.

Gate: 3-part standard + screenshots inspected + the 10.8 table
pasted in full. Commit: `"task-10: human-tester pass — scripts,
translation quality, links, layout, SEO"`

---

## TASK 11 — Final validation sweep

**16.1 Full journey** (pageerror + console listeners from step 1,
both viewports):
1. Sign in as **free** fixture
2. Upload the MedPlus fixture by clicking through `/upload`
3. Assert processing, then results render
4. **`toHaveCount()`** on cards matches the fixture
5. **Iterate all cards with `.all()`** — value visible, and either a
   range or the "no range printed" note; **never a flag without a
   range**; **no `[redacted]` anywhere**
6. Assert Calcium shows 8.8–10.6
7. Assert no empty "Couldn't read this value" card
8. Assert the Pro upsell text `toBeVisible()`
9. Click all three tabs — each renders
10. **Download the doctor PDF** — `waitForEvent('download')` fires,
    file starts with `%PDF`
11. `page.reload()` — everything still renders
12. Navigate to dashboard and back
13. **Sign out** — Ask Meera disappears from nav
14. Zero console errors, zero pageerrors

**16.2 Pro journey:** Meera asked about Calcium quotes 8.8–10.6;
asked about a `<0.005` value quotes the operator; asked about an
absent parameter says it is not in the report; the questions counter
decrements.

**16.3 New pages:** curl every new Hindi, Tamil, Telugu, panel and
comparison URL — all 200.

**16.4 Sitemap:** count URLs, confirm the new pages are present.

**16.5 Mobile density** at 390px across the new page types.

Commit: `"task-11: final validation sweep"`

---

## TASK 12 — Deploy and report

```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt public/search-index.json
```

**Regression matrix:**

| Task | Check | Result |
|---|---|---|
| 1 | Pipeline scratch file in git | |
| 2 | Hindi 15 pages live, no banned phrases | |
| 2 | Telugu, Kannada, Malayalam built in STAGING | |
| 2 | Written natively, not translated | |
| 2 | No Tamil generated (no reviewer) | |
| 4 | Panel landing pages live | |
| 5 | Comparison pages live | |
| 6 | Food images with attribution | |
| 7 | Nutrition figures spot-checked | |
| 8 | E2E residual count stated | |
| 9 | Seasonal articles live | |
| 10 | Devanagari, Tamil, Telugu render correctly | |
| 10 | No tofu boxes on any page | |
| 10 | Translation reads naturally, not machine | |
| 10 | Every internal link on sampled pages 200 | |
| 10 | All metas under 155, none duplicated | |
| 10 | hreflang reciprocal, canonical correct | |
| 10 | Cross-surface ranges agree | |
| 9B | Morphology decision made and implemented | |
| 9B | Morphology never gets a flag or ValueLine | |
| 10 | Every new page reachable by clicking | |
| 10 | New pages readable signed out | |
| 10 | 15 nutrition figures verified, table pasted | |
| 11 | Full journey, zero pageerrors | |
| — | verify:pii 22/22 + canary | |
| — | verify:content 0/0 | |
| — | verify:seo 100% | |

Update `PROJECT_CONTEXT.md`. Write `NIGHT_REPORT.md`. Push to
develop.

**Founder checklist:**
1. Open a Hindi page on your phone — does the Devanagari render
   cleanly, and does it read naturally to you?
2. Send one Telugu, one Kannada and one Malayalam staging page to
   your reviewers. Ask one question: **does this read like a person
   wrote it, or like a machine?**
3. Check a food page image loads with its attribution.
4. Open `/understand/cbc-test` — do the member links work?

**The three staging languages go live only after your reviewers
confirm the writing is natural.**

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not edit `scrub.ts`, `flagging.ts` or `pii-strip.ts`
- Must not redo the scrubber, dedupe or detection-limit fixes
- Must not publish content failing `verify:content`
- Must not make health claims in any language
- Must not translate the English page — write natively
- Must not generate Tamil pages (no reviewer available)
- Must not publish Telugu, Kannada or Malayalam to production
- Must not weaken or delete any test assertion
- Must not block on one failure — five attempts then log and continue
- Must not skip the human-tester pass — it is where trust is earned
- Must not publish a page whose script renders as boxes
- Must not paste a nutrition table with a mismatch left uncorrected
- Must not report a link as working without asserting a 200
- Must not let morphology findings vanish with no record
- Must not give a qualitative finding a flag or a ValueLine
