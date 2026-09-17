# NIGHT 4 — HINDI PAGES + MEERA IN HINDI + RESULTS PAGE I18N

**Project:** ReadMyReport (ai-healthlens)
**Created:** 13 September 2026
**Branch:** create `night4-hindi` from `develop`
**Scope:** 3 groups, task count confirmed after discovery phase

---

## HOW TO RUN

```bash
cd ~/Development/ai-healthlens
git checkout develop
git pull
git checkout -b night4-hindi
caffeinate -is claude --dangerously-skip-permissions
```

Then:

```
Read prompts/NIGHT4_HINDI.md and execute it completely.
Complete all tasks. Do not stop early or hand back a subset.
Emit the [N/TOTAL DONE] progress line after each task —
set TOTAL after the discovery phase confirms the task count.
```

---

## READ THIS FIRST — SESSION EXPECTATIONS

This is a **single overnight session**. It runs in strict sequence:
Discovery → Group A (Hindi pages) → Group B (Meera) → Group C (i18n wiring).

**Do not stop early.** The only permitted stopping conditions are:

1. A single task fails after **five genuine, distinct** fix attempts —
   log it in PROJECT_CONTEXT.md with the full error and what was tried,
   then **move to the next task immediately**
2. All tasks are complete and final verification has run

**You are not being asked to assess whether this scope is achievable.**
Do not spend a turn reasoning about session length. Start the discovery
phase and work through to the end.

**Do not ask whether to continue.** There is no approval gate between tasks.

### Progress reporting — required

After each task:
```
[N/TOTAL DONE] Task <number> — <name> — <tests added> tests — commit <sha>
```

---

## BASELINE CAPTURE

Before touching any code:

```bash
npm test
node scripts/verify-pii.ts
node scripts/verify-content.ts
node scripts/verify-seo.ts
npx playwright test
```

Write counts to `BASELINE_NIGHT4.md` and commit it.

---

## STANDING RULES

- `scrub.ts`, `flagging.ts`, `pii-strip.ts` are FROZEN
- **T2 line:** every new user-facing string passes
  `diagnosticInferenceViolations()` and `predictionViolations()`
- Never `git add -A`
- Run `git checkout public/llms.txt public/search-index.json`
  after any `cf:build`
- Never `npx wrangler` — always `./node_modules/.bin/wrangler`
- Before changing behaviour, grep and paste current behaviour
  into the commit message

---

## TEST PROTOCOL

Execute alongside the work, not as a separate phase.

**Unit tests** — labelled POSITIVE / NEGATIVE / EDGE.

**Playwright journeys** — mimic a real person end to end. Land cold,
scroll the full page, click every interactive element the task touched,
assert rendered values. Every journey: `pageerror` listener from step 1;
`toBeVisible()` not DOM presence; both viewports 390×844 and 1280×800;
both free and Pro.

**Screenshots** — every changed surface, both viewports, saved to
`screenshots/`. Look at them. Devanagari at 390×844 is the
highest-risk rendering surface — check these specifically.

**Cross-surface** — after any results-data change, verify results page,
doctor PDF, Ask Meera, and parameter pages all agree.

**T2 gate** — every new user-facing string checked. Report count checked
and passed. If a string fails, rewrite it — never weaken the checker.
The checkers operate on string content regardless of language. If they
do not handle Devanagari correctly, run a manual T2 check on all Hindi
strings and report explicitly.

**Fix-retest loop** — on failure: diagnose with pasted evidence, fix,
re-run the entire task's test set, repeat. Five genuine attempts then
log and move on. Never mark done with a known-failing test.

---

## DISCOVERY PHASE — mandatory before writing any code

Run these greps and record the answers. They determine exact scope.

### D1 — i18n library and pattern

```bash
grep -r "useTranslations\|useTranslation\|next-intl\|next-i18next\|getTranslations" \
  components/LoginForm.tsx components/UploadForm.tsx \
  app/\(app\)/results/\[id\]/error.tsx 2>/dev/null | head -20
```

Record: which library, exact hook name, exact import path, exact usage
pattern. You will replicate this exactly when wiring new components.

### D2 — en.json structure

```bash
head -60 locales/en.json
```

Record: flat keys or nested? Key naming convention? This determines
how you add new keys and create `hi.json`.

### D3 — hardcoded English strings inventory

```bash
grep -n '"[A-Z][^"]*"' components/ReportSummary.tsx | head -40
grep -n '"[A-Z][^"]*"' components/SystemResults.tsx | head -40
grep -n '"[A-Z][^"]*"' components/ParameterCard.tsx | head -30
grep -n '"[A-Z][^"]*"' components/CompareSummary.tsx | head -30
```

List every hardcoded English string. These become i18n keys for Group C.

### D4 — existing Hindi parameter pages

```bash
ls app/hi/parameters/ | wc -l
ls content/hi/ 2>/dev/null
```

How many Hindi parameter pages exist today? What is the content structure?

### D5 — parameters needing Hindi pages

Cross-reference English parameters against existing Hindi pages to find
the gap. Do this programmatically:

```bash
# List all English parameter slugs
ls app/parameters/ | grep -v "\[slug\]\|page\|layout\|loading\|error"
# List all existing Hindi parameter slugs
ls app/hi/parameters/ | grep -v "\[slug\]\|page\|layout\|loading\|error"
```

The difference is the set for Group A. Exclude tumour markers
(CEA, CA-125, CA 19-9, CA 15-3, PSA, AFP, Beta-hCG, CA 72-4) —
these are `reviewPending: true` and must not get language versions
until clinical review is complete.

### D6 — Meera language detection

```bash
grep -n "lang\|locale\|language\|Hindi\|hi\b" \
  lib/ai/assistant.ts lib/ai/agent.ts \
  lib/ai/agent-context.ts 2>/dev/null | head -30
grep -n "rmr_lang_pref\|langPref\|userLang" \
  lib/ai/assistant.ts lib/ai/agent.ts \
  components/AssistantSection.tsx 2>/dev/null | head -20
```

Record: does Meera currently receive the user's language preference?
If yes, where? If no, where does the language preference live and
how is it passed?

### D7 — confirm components not yet wired

```bash
grep -rn "useTranslation\|useTranslations\|i18n" \
  components/ReportSummary.tsx \
  components/SystemResults.tsx \
  components/ParameterCard.tsx \
  components/CompareSummary.tsx \
  app/\(app\)/results/\[id\]/page.tsx 2>/dev/null
```

Confirm zero results. If any component is already wired, remove it
from Group C scope and note it.

After D1–D7: set TOTAL in your progress line format, then proceed.

---

## GROUP A — HINDI PARAMETER PAGES

### What to build

Write native Hindi parameter pages for every English parameter that
has no Hindi equivalent, confirmed by D5. Exclude tumour markers.

**Expected set (confirm via D5):**
- 12 derived/calculated parameters from Night 1B
- 2 HOMA IR cluster parameters
- CBC parameters added in Night 2+3
- Oncology supportive parameters from Night 2+3
  (LDH, ESR, iron panel, folate, coagulation panel, WBC differential)

### How to write each page

Read 2–3 existing Hindi parameter pages first to confirm the exact
template structure. Follow it precisely.

**Requirements for every Hindi page:**
- Write in native Hindi, Devanagari script — do not literally
  translate from English; write naturally for a Hindi-speaking patient
- answer-first block: what this parameter measures, in plain Hindi
- FAQ section: minimum 3 questions in natural Hindi phrasing,
  with FAQPage JSON-LD schema wrapping them
- cannotTellYou field: in Hindi
- speakable JSON-LD pointing at the answer-first block
- MedicalWebPage schema with `lastReviewed` date
- Wire into the 13-system taxonomy: same `primarySystem` as
  the English page
- Add romanised Hindi search phrases to `content/hi/romanized.ts`
  for each new page (e.g. "hemoglobin test kya hota hai" style)

**For derived/calculated parameters specifically:**
The Hindi page must state in plain Hindi that this value is
calculated from other results — if an input value changes,
this calculated value changes too. Use natural Hindi phrasing,
not a literal translation of the English note.

**For oncology supportive parameters (LDH, ESR, coagulation):**
Benign causes must appear before any mention of serious conditions,
in every language. This is a standing rule, not English-only.

**T2 gate:**
Run every new Hindi string through both checkers. If the checkers
do not handle Devanagari, run a manual pass: does any string state
a diagnosis, predict an outcome, or use "इसका मतलब है कि आपको X है"
("this means you have X") or equivalent? If yes, rewrite it.
Report the count checked and passed.

**Commits:** one commit per logical cluster — derived params
together, CBC together, oncology supportive together. Not one
commit per page.

**Tests per cluster:**
- POSITIVE: each page renders at `/hi/parameters/[slug]`
- NEGATIVE: no English string appears on the Hindi page;
  no Hindi string states a diagnosis
- EDGE: Devanagari rendering at 390×844 (screenshot required)
- MANUAL: navigate to 3 sampled pages, screenshot both viewports

---

## GROUP B — MEERA RESPONDS IN HINDI

### What to build

When a user has Hindi set as their language preference
(`rmr_lang_pref = 'hi'`), Meera should respond in Hindi.

### Implementation (two paths — choose based on D6)

**If language preference is already in Meera's context (Path 1):**
Add this instruction to the system prompt in `lib/ai/assistant.ts`
or wherever Meera's system prompt is constructed:

```
If the user's language preference is Hindi (hi), respond entirely
in Hindi using plain, patient-friendly language. Do not mix English
and Hindi in the same response. If you cannot answer safely in Hindi,
respond in English and say: "इस सवाल का जवाब अभी हिंदी में उपलब्ध
नहीं है।" (This answer is not yet available in Hindi.)
```

**If language preference is not yet passed to Meera (Path 2):**
- Read `rmr_lang_pref` from the request context or localStorage
  in `AssistantSection.tsx`
- Pass it as a field in the request body to the assistant API
- Add the system prompt instruction as in Path 1

**Safety guardrail — mandatory in both paths:**
The system prompt must include this instruction in addition to
the existing T2 guardrails:
```
Never state a diagnosis in any language. Never say "इसका मतलब
है कि आपको [condition] है" or any equivalent in Hindi or English.
```

**Scope:** Hindi only. Do not attempt all 9 languages — Hindi
first, confirm it works, the pattern is then established.

**Tests:**
- POSITIVE: when `rmr_lang_pref = 'hi'`, Meera's response
  contains Devanagari characters (assert regex `[\u0900-\u097F]`)
- NEGATIVE: when `rmr_lang_pref = 'en'` or unset, Meera
  responds in English; Meera never states a diagnosis in Hindi
  (T2 gate on a sample Hindi response)
- EDGE: unsupported language preference → Meera falls back to
  English gracefully without crashing
- MANUAL: set language preference to Hindi, ask Meera a question
  about an out-of-range result, confirm response is in Hindi
  and does not state what the value "means" diagnostically

---

## GROUP C — RESULTS PAGE I18N WIRING

### What this is

The four results page components render hardcoded English and are
not connected to the i18n system. This task wires them in and adds
Hindi translations for every string.

**Components (confirmed by D7):**
- `components/ReportSummary.tsx`
- `components/SystemResults.tsx`
- `components/ParameterCard.tsx`
- `components/CompareSummary.tsx`

### Implementation

Use exactly the i18n library and hook pattern confirmed in D1.
Do not introduce a new library or pattern.

**Step 1 — Extract strings to en.json**

For every hardcoded English string found in D3:
- Create an i18n key following the en.json convention from D2
- Add it to `locales/en.json`
- Replace the hardcoded string with the hook translation call

**Priority string categories:**
- Triage signal labels (all-clear, routine, timely)
- Part A and Part B headings and subheadings
- Reassuring section heading
- Cannot-tell-us section heading, teaser, body
- System group labels (Out of range, Normal, Not tested in report)
- Per-system fraction format string
- Parameter card labels (value, range, flag labels)
- Flag labels (Below range, Above range, Within range)
- Comparison labels (New, Persistent, Resolved, Improved, Worsened)
- Doctor PDF button
- Appointment guide section headings

**Step 2 — Create locales/hi.json**

Write a Hindi translation for every key added in Step 1.
Write naturally in patient-friendly Hindi — do not machine-translate.

Reference translations (verify and adjust as needed):

```json
{
  "triage.allClear": "सब सामान्य है",
  "triage.routine": "नियमित जांच की सलाह है",
  "triage.timely": "जल्द डॉक्टर से मिलें",
  "partA.heading": "ध्यान देने योग्य परिणाम",
  "partB.heading": "संयुक्त संकेत",
  "reassuring.heading": "सामान्य परिणाम",
  "cannotTell.heading": "जो यह रिपोर्ट नहीं बता सकती",
  "system.outOfRange": "सामान्य सीमा से बाहर",
  "system.normal": "सामान्य",
  "system.notTested": "इस रिपोर्ट में शामिल नहीं",
  "flag.belowRange": "सामान्य से कम",
  "flag.aboveRange": "सामान्य से अधिक",
  "flag.withinRange": "सामान्य सीमा में",
  "compare.new": "नया",
  "compare.persistent": "पहले भी था",
  "compare.resolved": "अब सामान्य",
  "compare.improved": "बेहतर हुआ",
  "compare.worsened": "बदतर हुआ"
}
```

Adjust key names to match the actual en.json convention from D2.
If the convention is nested rather than flat, restructure accordingly.

**Step 3 — Language detection on the results page**

The results page must detect `rmr_lang_pref` from localStorage
and pass it to the i18n provider. Follow the existing pattern
from the working Hindi parameter pages.

### Critical constraint

**Do not change any results page logic, flagging, or data flow.**
This is purely a presentation layer change. The only files that
should change are:
- The 4 components (add hook, replace hardcoded strings)
- `locales/en.json` (add new keys)
- `locales/hi.json` (new file)
- The results page wrapper (add language detection/provider)

If you find yourself touching `lib/results/`, `lib/questions/`,
`lib/compare/`, `flagging.ts`, or any data pipeline file —
stop and reconsider. That is out of scope.

**Tests:**
- POSITIVE: with `rmr_lang_pref = 'hi'`, the results page renders
  triage signal, Part A heading, Part B heading, system group labels,
  parameter card labels, and flag labels all in Hindi
- NEGATIVE: with `rmr_lang_pref = 'en'` or unset, results render
  in English with zero regression; every existing English string
  renders identically to pre-task behaviour
- EDGE: no language preference set → English renders; switching
  language preference → results page updates
- CROSS-SURFACE: confirm doctor PDF behaviour — if it stays English,
  note it as a follow-up and do not attempt PDF localisation in
  this session
- MANUAL: set `rmr_lang_pref = 'hi'` in localStorage, navigate
  to a results page, screenshot both viewports, confirm all visible
  strings are in Hindi
- Run `verify:pii` — language detection must not log or persist
  any user identifier
- **T2 gate on hi.json:** run every Hindi string in `locales/hi.json`
  through `diagnosticInferenceViolations()` and `predictionViolations()`.
  Report exact count checked and passed. If the checkers do not handle
  Devanagari, manually verify no string says "इसका मतलब है कि आपको X है"
  or any equivalent diagnostic statement.

---

## FINAL VERIFICATION

1. Full unit suite. Compare against `BASELINE_NIGHT4.md`.
   Any regression — fix it, do not log and move on.
2. `verify:pii`, `verify:content`, `verify:seo` — report all
   three with numbers and compare to baseline.
3. Full E2E regression: `e2e/full-regression.spec.ts`,
   both viewports.
4. Write `e2e/night4-regression.spec.ts` covering:
   - Navigate to `/hi/parameters/hemoglobin` (existing) and
     a new Hindi derived parameter page — confirm Hindi renders,
     no English strings leak, Devanagari visible at 390×844
   - Set `rmr_lang_pref = 'hi'` in localStorage, view a
     results page — confirm triage signal, Part A, Part B,
     system labels all in Hindi
   - Ask Meera a question with Hindi preference set — confirm
     response contains Devanagari and contains no diagnostic
     statement
   - Set `rmr_lang_pref = 'en'`, view results — full English
     regression, no Hindi strings visible
   - Both viewports, free and Pro
5. Run everything once more from clean. Report final numbers.
6. Update PROJECT_CONTEXT.md: dated entry covering all tasks,
   the i18n wiring approach and library used, the Hindi string
   decisions, anything logged after five failed attempts, and
   baseline-vs-final comparison.
7. Open a PR to `develop`. Report PR URL, CI status, test delta.
   **DO NOT MERGE.**

---

## RISK POINTS — REVIEW BEFORE MERGING

- **Hindi T2 gate:** read every cannotTellYou field and every
  triage signal string in Hindi before merging. The checkers
  may not catch Devanagari violations — manual review is
  essential here.
- **Results page English regression:** the i18n wiring touches
  four heavily-tested components. The English path must be
  byte-for-byte identical to pre-task rendering. Any change
  to English output is a bug.
- **Meera Hindi responses:** spot-check 3 sample responses
  before merging. Ask about an out-of-range result and confirm
  Meera does not say what it means diagnostically in Hindi.
- **Devanagari at 390×844:** check the screenshots folder
  for these specifically — small screen + complex script is
  the highest-risk rendering combination.
- **Doctor PDF:** if PDF localisation was attempted (it should
  not have been), revert it. PDF in English is the correct
  outcome for this session.
