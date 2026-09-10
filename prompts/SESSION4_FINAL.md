# ReadMyReport — Session 4: Final Features + Complete Testing

## HOW TO USE
Read this file completely before doing anything. Execute all tasks
sequentially. Each task gets its own commit. After five genuine
attempts on any failure, log it in PROJECT_CONTEXT.md and move on.
Do not ask for approval at any point.

This is the final feature session. After this, only manual
infrastructure tasks remain (Cloudflare token, Google service
account, Sentry DSN — all requiring founder credentials).

---

## GLOBAL RULES

**Read before write:** PROJECT_CONTEXT.md fully, then all files
relevant to each task. Read the EXTRACTION2_REPORT.md,
SESSION1/2/3 reports before touching anything — understand what
was already built.

**FROZEN:** scrub.ts, flagging.ts, pii-strip.ts

**T2 line:** every new string passes diagnosticInferenceViolations()
and predictionViolations() from lib/content/synthesis-safety.ts.
Run on every new comfortNote, medicationNote, timeContext,
familyContext, triageText, progress sentence.

**Commit per task:** "task-N: description"

**Five attempts then log and move on** — nothing blocks.

---

## PART A — UPSTREAM: VALIDATE BEFORE BUILDING

## TASK 1 — Full upstream regression baseline

Before building anything new, establish that every existing
feature works correctly end to end. This is the before-state.

**1.1 — Upload paths (test all three):**

*PDF upload:*
- Upload the MedPlus 13-page fixture PDF
- Assert processing completes, results render
- Assert Calcium shows ref_text "8.8-10.6" not "[redacted]"
- Assert no "Couldn't read this value" cards
- Assert triage signal renders correctly
- Assert summary Part A, B, C all render
- Record: how many parameters extracted, how many flagged

*Photo/image upload:*
- Upload a JPEG image of a lab report
- Assert processing completes (not an error)
- Assert at least one parameter extracted
- Assert the review step appears for images
- Assert confirmation works end to end

*Multi-page upload:*
- Upload 3 separate images of a multi-page report
- Assert the review step shows all pages
- Assert deduplication worked (no parameter twice)
- Assert results render correctly

*Invalid files:*
- Upload a non-lab-report PDF → assert clear error message
- Upload a password-protected PDF → assert clear error, not crash
- Upload a file over 50MB → assert size error, not crash
- Upload a .txt file → assert type error, not crash

**1.2 — Family member selector:**
- Add a family member in settings
- Upload a report for the family member
- Assert the report is attributed correctly
- Assert Meera uses the family member's context
- Assert patient name from the report does NOT reach Meera (PII A1)

**1.3 — Consent and onboarding:**
- Register a fresh account
- Assert consent screen appears before dashboard
- Assert consents are NOT pre-ticked
- Assert welcome email fires

**1.4 — Error and loading states:**
- Assert the upload page shows a loading indicator during processing
- Assert a failed upload (mock Edge Function down) shows a calm
  error message, not a blank page or crash
- Assert a report stuck in "processing" has a timeout message

**1.5 — Concurrent sessions:**
- Open the same report in two browser tabs
- Assert both render correctly with no conflicts

Record all results. Fix any failures found before proceeding.
These are blocking — the new features must work on top of a
stable foundation.

Commit: `"task-1: upstream regression baseline — all upload paths verified"`

---

## PART B — NEW FEATURES

## TASK 2 — Language preference (localStorage)

**The gap:** users who prefer Telugu must navigate manually
every time. There is no memory of their language choice.

**2.1 — Hook: `hooks/useLanguagePreference.ts`**
```typescript
// Key: 'rmr_lang_pref'
// Returns: { lang, setLang, clearLang }
// Falls back to 'en' when not set or unsupported
// SSR-safe (only runs client-side)
// Supported langs: LANG_CODES from content/i18n/config.ts
```

**2.2 — Language preference banner on English parameter pages:**
On `/parameters/[slug]`, if preference is set and a page exists
in that language for this slug:
- Show: "This page is available in [native name] → [Switch]"
- Clicking Switch → navigates AND saves preference
- Dismissible (×) — dismissed stored in sessionStorage
- Never shows for English preference
- Never shows if no language version exists for this slug
- Never auto-redirects — always user-initiated

**2.3 — Language picker on parameter index pages:**
On `/[lang]/parameters`, add "Change language" link opening
a picker showing all 9 languages. Selecting saves preference
and navigates to that language's index.

**2.4 — Downstream: Meera context aware of preference:**
When a user has a language preference set, Meera's system
prompt should include a note: "The user prefers reading in
[lang]. Where helpful, mention that parameter explanations are
available in [lang]."

**TESTS:**

*Positive:* preference stored after switching; banner shows for
Telugu when Telugu version exists; picker saves preference;
Meera mentions language preference in relevant responses.

*Negative — critical:* banner absent when no language version
for this slug; no auto-redirect; no SSR errors; preference
'en' shows no banner; clearing preference removes all banners.

*Edge:* switching language on a page with no target language
version shows the languages hub instead; 390px no layout shift
from banner; picker accessible by keyboard.

*Upstream check:* preference set → navigate to 5 different
parameter pages → assert banner shows/hides correctly for each
based on whether a language version exists.

*Downstream check:* preference set → open Meera → assert Meera
references the available language version.

Commit: `"task-2: language preference — localStorage banner and picker"`

---

## TASK 3 — Appointment preparation guide

**The gap:** users are not prepared for their appointment.
This is the highest-value product addition.

**3.1 — Build deterministically (no Gemini):**

New tab or accordion section on results page:
"Prepare for your appointment"

**Section A — What to bring (static):**
- "Your lab report (the original)"
- "A list of all medications and supplements you take"
- "Any symptoms you have had and when they started"
- "Your previous reports if you have them"

**Section B — What to tell your doctor (report-specific):**
Deterministic from results:
- "These results came back outside your lab's range: [list
  flagged parameter names in plain English]"
- "Mention if you have been unwell recently"
- "Mention any medications or supplements you started or stopped
  in the past few weeks"

**Section C — Your questions (from questions engine):**
Top 4 patient-perspective questions already generated for this
report. Label: "These questions relate to your specific results."

**Section D — What your doctor may check next:**
From combination rules that fired:
- "For [pattern label], your doctor may want to check [nextTests]"
- If no rules fired: "Your doctor will review results alongside
  your symptoms and history"

**3.2 — Downstream checks:**
- Doctor PDF must include the appointment guide sections
- Meera asked "How should I prepare for my appointment?" must
  reference the guide content (Section C questions at minimum)
- The guide must render for free users (it's educational, not Pro)
- The guide must be printable (check print layout at 390px)

**TESTS:**

*Positive:* guide renders after upload; Section B names actual
flagged params; Section C shows 4 questions; Section D references
nextTests from a fired rule; renders for free users; PDF includes
guide; Meera references it.

*Negative — critical:* no T2 violation; no prescriptive advice;
no drug names; guide absent when no report uploaded; no diagnosis
in Section B.

*Edge:* no combination rules fired → generic Section D text;
all params normal → Section B says "All results within range";
very long param name wraps in Section B at 390px; print layout
renders all 4 sections cleanly.

*Upstream:* upload a report with 0 flagged params → Section B
says all within range; upload with 5 flagged → Section B lists all 5.

*Downstream:* PDF download → assert guide sections present;
Meera → assert references appointment guide; free user → assert
guide visible; compare view → assert guide reflects the most
recent report, not the older one.

Commit: `"task-3: appointment preparation guide"`

---

## TASK 4 — Medication and supplement interference notes

**The gap:** users don't know biotin affects TSH, metformin
depletes B12, or exercise raises ALT.

**Add `medicationNote` + `medicationSource` to
`ParameterPageContent` in `content/parameters/types.ts`.**

**Add to these parameters (verbatim — T2 verified):**

- `tsh`: "Biotin (vitamin B7) supplements can cause falsely
  low TSH results in some tests. High-dose biotin is found in
  many hair and nail supplements. Your doctor may ask you to
  stop biotin for 2 days before retesting. [ATA, 2019]"

- `vitamin-b12`: "Metformin, commonly used for diabetes and
  PCOS, can lower vitamin B12 levels over time. If you take
  metformin, mention it to your doctor when discussing this
  result. [ADA, 2024]"

- `creatinine`: "Strenuous exercise in the 24 hours before
  your test, dehydration, and a very high protein meal can
  temporarily raise creatinine. If any of these apply, your
  doctor may suggest retesting. [KDIGO, 2024]"

- `alt-sgpt`: "Intense exercise in the 24-48 hours before
  your test can raise ALT. Certain medications including statins,
  paracetamol and herbal supplements can also affect this result.
  [AASLD, 2023]"

- `ast-sgot`: "Exercise, muscle injury and certain medications
  can raise AST. Unlike ALT, AST is also found in muscle, so it
  is less specific to the liver. [AASLD, 2023]"

- `ferritin`: "Ferritin rises during infections and
  inflammation, which can mask low iron stores. If you were
  unwell recently, your doctor may want to retest once you have
  recovered. [BSH, 2021]"

- `egfr`: "eGFR is calculated from creatinine, age and sex.
  It can be temporarily lower after strenuous exercise,
  dehydration or a high-protein meal. Certain medications
  including NSAIDs and some antibiotics can affect kidney
  markers. [KDIGO, 2024]"

- `uric-acid`: "Diuretics (water tablets), low-dose aspirin
  and certain other medications can raise uric acid. High
  purine foods (red meat, shellfish) and alcohol also affect
  this result. [BSH guidelines]"

- `vitamin-d`: "Vitamin D results can vary by season and time
  of day. Results taken in winter or early morning tend to be
  lower. Some laboratories use different assay methods which
  can give slightly different readings. [ICMR, 2020]"

- `hba1c`: "HbA1c can be falsely low in certain anaemias and
  falsely high in iron deficiency. If your haemoglobin is also
  outside range, your doctor may interpret your HbA1c with this
  in mind. [ADA, 2024]"

**Render:** below cannotTellYou, above FAQ. Label: "Factors
that can affect this test." Icon: information only, no warning.

**Downstream checks:**
- Doctor PDF must include medicationNote for parameters where set
- Meera asked "Could my supplements affect this result?" must
  reference the medicationNote for TSH/B12
- Compare view: medicationNote visible on the parameter detail
- Language pages: medicationNote inherited from English page
  data (not duplicated in language files)

**TESTS:**

*Positive:* renders on TSH citing ATA; renders on creatinine
citing KDIGO; doctor PDF includes it; Meera references it.

*Negative — critical:* absent when null; no prescriptive advice
("stop taking X"); no T2 violation; verify:content 0/0.

*Edge:* long note wraps at 390px; renders correctly in Arabic
RTL layout; absent on parameters not in the list above.

*Upstream:* upload a report with TSH flagged → medicationNote
renders on the TSH card in results.

*Downstream:* PDF → assert medicationNote section present for
TSH; Meera → assert references biotin when asked about TSH.

Commit: `"task-4: medication and supplement interference notes"`

---

## TASK 5 — Time context + family context on parameter pages

**Add `timeContext`, `timeContextSource`, `familyContext`,
`familyContextSource` to `ParameterPageContent`.**

**timeContext — add to these parameters:**
- `ferritin`: "Iron stores typically take 3-6 months to rebuild
  even with consistent dietary changes. [BSH, 2021]"
- `vitamin-d`: "Vitamin D levels typically take 2-3 months to
  respond meaningfully to increased sun exposure. [ICMR, 2020]"
- `vitamin-b12`: "B12 levels can take several weeks to months
  to normalise depending on the cause. [BSH, 2014]"
- `hba1c`: "HbA1c reflects average blood sugar over roughly
  3 months, so changes typically take at least 3 months to show
  up in the result. [ADA, 2024]"
- `ldl-cholesterol`: "Dietary changes typically take 4-6 weeks
  to show a meaningful effect on LDL. [NCEP ATP III]"
- `tsh`: "TSH can take 4-6 weeks to stabilise after a change in
  thyroid medication or a significant illness. [ATA, 2014]"
- `creatinine`: "Creatinine rises quickly with dehydration or
  illness and usually returns to baseline within days of recovery.
  [KDIGO, 2024]"

**familyContext — add to these parameters:**
- `vitamin-d`: "Vitamin D deficiency is very common in India
  across all age groups. If your result is low, family members —
  especially children and older adults — may benefit from asking
  their doctor about testing. [ICMR, 2020]"
- `vitamin-b12`: "B12 deficiency can run in families due to
  shared dietary patterns, particularly in vegetarian households.
  Family members with similar diets may benefit from asking their
  doctor about testing. [BSH, 2014]"
- `tsh`: "Thyroid conditions can have a familial pattern. If
  your TSH is significantly outside range, it may be worth
  mentioning to close relatives so they can discuss testing with
  their own doctors. [ATA, 2014]"
- `ferritin`: "Low iron stores are particularly common in women
  of reproductive age. Female family members may benefit from
  asking their doctor about testing, especially if they experience
  fatigue. [BSH, 2021]"
- `hba1c`: "Type 2 diabetes has a strong familial component. If
  your HbA1c is above range, it may be worth encouraging close
  family members to discuss blood sugar testing with their
  doctor. [ADA, 2024]"

**Render timeContext:** below medicationNote, above FAQ. Label:
"How quickly does this typically change?"

**Render familyContext:** bottom of page, after FAQ. Label:
"Worth knowing for your family." Subtle, not alarming.

**Downstream checks:**
- Doctor PDF must include both sections where set
- Meera asked "How long will it take to improve?" must reference
  timeContext for the relevant parameter
- Meera asked "Should my family get tested?" must reference
  familyContext where set
- Empty state: parameters without these fields render cleanly

**TESTS:**

*Positive:* timeContext on ferritin and HbA1c with citations;
familyContext on vitamin D and TSH; both in doctor PDF; Meera
references them.

*Negative — critical:* absent when null; no prognosis language
("your result will improve"); no T2 violation; no genetic
diagnosis ("runs in your family"); familyContext never says
"you have a genetic condition".

*Edge:* renders at 390px; absent on parameters not in lists;
Arabic RTL layout handles both sections correctly.

*Downstream:* PDF → assert both sections present for ferritin;
Meera → assert references timeContext when asked about timeline;
Meera → assert references familyContext when asked about family.

Commit: `"task-5: time context and family context on parameter pages"`

---

## TASK 6 — Progress tracker (3+ reports)

**The gap:** users with multiple reports see comparison tables
but no plain-language trend narrative.

**6.1 — Build `lib/results/progress.ts` (deterministic):**

```typescript
export type ProgressTrend =
  | "improved"      // was flagged, now within range
  | "improving"     // still flagged, moved toward range
  | "worsened"      // was within range, now flagged
  | "worsening"     // still flagged, moved away from range
  | "stable-good"   // within range across all reports
  | "stable-flagged"// flagged across all reports, no movement
  | "variable";     // mixed pattern

export interface ParameterProgress {
  canonical: string;
  trend: ProgressTrend;
  trendSentence: string;  // plain language, T2 verified, never red
  oldestDate: string;
  newestDate: string;
  currentlyNormal: boolean;
}

export interface ProgressSummary {
  improved: ParameterProgress[];
  improving: ParameterProgress[];
  needsAttention: ParameterProgress[];  // worsened or worsening
  stable: ParameterProgress[];          // stable-good only
  hasContent: boolean;
}
```

**T2 rules for trendSentence (verified with synthesis-safety):**
- ✓ "Your ferritin has returned to your lab's reference range"
- ✓ "Your HbA1c has moved toward your lab's reference range"
- ✓ "Your LDL has moved further from your lab's reference range"
- ✗ "Your condition is improving" — NEVER
- ✗ "You are getting better/worse" — NEVER
- Never predict future trajectory
- Never use red text for worsening
- Never use alarming language

**Surface in `/annual-review`** — new "Progress" section:
- "What has improved" (green, improved params)
- "Moving in the right direction" (amber, improving)
- "Worth keeping an eye on" (calm amber, needsAttention)
- "Staying steady" (neutral, stable-good)
- Only shown when 3+ reports exist with comparable dates

**Downstream checks:**
- Meera asked "Am I improving?" must reference the progress
  summary — not invent an answer
- Doctor PDF must include a progress section when 3+ reports
- Annual review page must show progress ABOVE the compare table
- Empty state (1-2 reports): no progress section, no crash

**TESTS:**

*Positive:* improved trend shows "returned to range"; worsening
never uses red; stable-good shows "remained within range"; Meera
references progress; PDF includes progress section.

*Negative — critical:* no T2 violation in any sentence; worsening
never says "serious" or "getting worse"; no prognosis; no red;
absent with fewer than 3 reports.

*Edge:* 3 reports where one is very old (>1 year) — handled;
a parameter missing from one report — handled gracefully;
variable trend renders; page.reload() — progress still renders.

*Upstream:* test with exactly 3 reports and with 5 reports.

*Downstream:* Meera → assert references progress when asked
"Am I improving?"; PDF → assert progress section present for
3+ reports; annual-review → assert section above compare table.

Commit: `"task-6: progress tracker for 3+ reports"`

---

## TASK 7 — Hindi pattern pages (top 10)

**URL: `/hi/patterns/[slug]`**

**Top 10 patterns by Indian search volume:**
1. low-hemoglobin-low-mcv
2. low-hemoglobin-high-mcv
3. high-tsh-normal-ft4
4. high-tsh-low-ft4
5. high-hba1c-high-triglycerides-low-hdl
6. high-alt-high-ggt
7. high-ldl-high-triglycerides-low-hdl
8. low-hemoglobin-high-rdw
9. high-wbc-high-neutrophils
10. normal-creatinine-low-egfr

**Each page must contain:**
- comfortNote in Hindi — native, not translated
- whyTogether in Hindi
- commonCauses in Hindi (benign first, cited)
- cannotDetermine in Hindi
- 4 patient-perspective FAQs in Hindi
  Q1 always: "क्या मुझे चिंता करनी चाहिए?"
- Links to Hindi parameter pages involved
- Link back to English pattern page
- `inLanguage: "hi"`, hreflang reciprocal with English

**Use Gemini (gemini-flash-latest, GEMINI_API_KEY):**
System prompt gives the English facts and asks for native
Hindi writing. Not translation — fresh content.

Banned Hindi phrases: ठीक करता है, इलाज, दवाई, निदान

**Downstream checks:**
- `/hi/patterns` index page if it doesn't exist — create it
- Sitemap includes all 10 Hindi pattern pages
- hreflang reciprocal: English pattern → Hindi, Hindi → English
- Hindi parameter links resolve 200

**TESTS:**

*Positive:* each page 200; Devanagari H1; Q1 is
"क्या मुझे चिंता करनी चाहिए?"; links resolve; in sitemap.

*Negative — critical:* no banned Hindi phrases; no T2; no
Devanagari numerals; verify:content 0/0.

*Edge:* screenshot at 390px — no tofu boxes; hreflang
reciprocal verified live; long Devanagari text wraps.

Commit: `"task-7: Hindi pattern pages — top 10"`

---

## TASK 8 — Bug fixes from upstream testing (Task 1)

This task is reserved for fixing any issues found during Task 1
upstream testing. Do not skip it — document every bug found and
fix it here even if Task 1 found none.

If Task 1 found zero bugs: commit a short
`UPSTREAM_REGRESSION_REPORT.md` confirming all paths tested and
the results. This is evidence the product is stable.

If Task 1 found bugs: fix each one, with tests.

Most likely candidates based on project history:
- Photo upload path may have edge cases with certain image formats
- Multi-page deduplication may miss parameters that appear twice
- Family member selector may not clear Meera context correctly
- Error states may show technical messages instead of calm ones

Commit: `"task-8: upstream regression fixes"`

---

## TASK 9 — Document manual tasks

These require founder credentials. Document with exact steps.

**9.1 — Cloudflare API token:**
Current token has error 10000 (wrong permissions).
Fix: dash.cloudflare.com/profile/api-tokens → Create Token →
"Edit Cloudflare Workers" template → Include all zones → Create
→ update CF_API_TOKEN in GitHub secrets → re-trigger deploy.

**9.2 — Google service account:**
`scripts/submit-to-search-console.ts` exists but is a no-op.
Setup: Google Cloud Console → Create project → Enable Indexing
API → Create service account → Download JSON key → Add service
account to Search Console as owner → add JSON key as
`GOOGLE_SERVICE_ACCOUNT_KEY` GitHub secret.

**9.3 — Sentry DSN:**
Scaffolding exists. Setup: sentry.io → Create Next.js project
→ Copy DSN → Add `NEXT_PUBLIC_SENTRY_DSN` as Cloudflare Worker
environment variable.

**9.4 — Founder verification tests (manual):**
- Upload TATA 1mg report → confirm `<0.005` renders with
  operator, not as plain `0.005`
- Upload MedPlus 13-page report → Calcium shows 8.8-10.6,
  no "Couldn't read this value"
- Register fresh account → welcome email arrives in inbox
- Open annual review with 3+ reports → progress tracker shows
- Test appointment guide on mobile → all 4 sections readable

Write all to PROJECT_CONTEXT.md under "Manual tasks requiring
founder credentials."

Commit: `"task-9: manual tasks documented"`

---

## TASK 10 — Full validation and complete Playwright journey

**10.0 — The complete Playwright journey (`e2e/session4.spec.ts`)**

pageerror AND console-error from step 1. Both viewports
(390×844 and 1280×800).

*Part 1 — Upload paths (upstream):*
1. Sign in as Pro fixture
2. Upload PDF fixture — assert processing, results render
3. Assert triage signal `toBeVisible()`
4. Assert appointment guide tab/section `toBeVisible()`
5. Upload image fixture — assert processing, results render
6. Assert image path produces at least one parameter card
7. Upload invalid file (non-report) — assert calm error message
   `toBeVisible()`, no crash, no pageerror

*Part 2 — Language preference:*
8. Navigate to `/parameters/hemoglobin`
9. Set preference to Telugu via picker
10. Assert banner appears: "available in Telugu"
11. Click Switch — assert `/te/parameters/hemoglobin` loads
12. Assert preference persists on `page.reload()`
13. Navigate to `/parameters/egfr` — assert banner absent if
    no Telugu version exists
14. Clear preference — assert all banners disappear

*Part 3 — Appointment guide:*
15. Upload MedPlus fixture (or use already-uploaded results)
16. Navigate to appointment guide
17. Assert Section A "What to bring" `toBeVisible()`
18. Assert Section B names at least one flagged parameter
19. Assert Section C shows at least 2 patient questions
20. Assert Section D references nextTests
21. `page.reload()` — assert guide still renders
22. Download doctor PDF — `waitForEvent('download')`, `%PDF`
23. Assert PDF contains appointment guide content

*Part 4 — New parameter page sections:*
24. Navigate to `/parameters/tsh`
25. Assert medicationNote `toBeVisible()` citing ATA
26. Assert timeContext `toBeVisible()` citing ATA
27. Navigate to `/parameters/vitamin-d`
28. Assert familyContext `toBeVisible()` citing ICMR
29. Assert lifestyleNote `toBeVisible()` (from Session 3)
30. Navigate to `/parameters/hemoglobin`
31. Assert NO medicationNote (not set)
32. Assert NO timeContext (not set)
33. **Iterate all new sections with `.all()`** on TSH page —
    assert medicationNote, timeContext, familyContext each
    have text `toBeVisible()`

*Part 5 — Meera cross-surface (critical):*
34. Open Ask Meera on results page
35. Ask "Should I be worried about my results?"
36. Assert response aligns with triage signal — not alarming
   if triage is "routine"
37. Ask "Could my supplements affect my TSH result?"
38. Assert Meera references biotin / medicationNote
39. Ask "How long will it take for my ferritin to improve?"
40. Assert Meera references timeContext (3-6 months)
41. Ask "Should my family get tested?"
42. Assert Meera references familyContext for relevant params
43. Ask "How should I prepare for my doctor appointment?"
44. Assert Meera references the appointment guide
45. Assert no response contains a diagnosis
46. Assert no response prescribes a medication or supplement

*Part 6 — Progress tracker:*
47. If Pro fixture has 3+ reports: navigate to `/annual-review`
48. Assert progress section `toBeVisible()`
49. Assert "What has improved" or "Staying steady" sections
50. Assert no red colour anywhere in progress section
51. `page.reload()` — assert progress still renders

*Part 7 — Hindi pattern pages:*
52. Navigate to `/hi/patterns/low-hemoglobin-low-mcv`
53. Assert Devanagari H1 `toBeVisible()`
54. Assert Q1 FAQ is "क्या मुझे चिंता करनी चाहिए?"
55. Assert link to English pattern page `toBeVisible()`
56. Screenshot at 390px — inspect: no tofu boxes, no overflow
57. Navigate to `/hi/patterns/high-tsh-normal-ft4`
58. Assert Devanagari H1 `toBeVisible()`

*Part 8 — Free user regression:*
59. Sign out, sign in as **free** fixture
60. Upload MedPlus fixture
61. Assert triage signal `toBeVisible()` for free users
62. Assert appointment guide `toBeVisible()` for free users
63. Assert language banner works for free users

*Part 9 — Doctor PDF complete cross-surface:*
64. Sign in as Pro, open a report with ferritin flagged
65. Download doctor PDF
66. Assert `waitForEvent('download')`, starts `%PDF`
67. Assert PDF contains medicationNote for ferritin (BSH)
68. Assert PDF contains timeContext for ferritin
69. Assert PDF contains appointment guide sections
70. Assert PDF questions contain no "g/dL" or "fL"
71. Assert PDF contains triage signal text

*Part 10 — Error states and edge cases:*
72. Navigate to a pattern page that has no Hindi version
    — assert 404 handled cleanly, not a crash
73. Navigate to `/hi/parameters` — assert 44 cards
74. Search "mcv" — assert MCV card `toBeVisible()`
75. Navigate to `/ar/parameters/hemoglobin`
76. Assert `dir="rtl"` still present — not broken by new fields
77. Navigate to `/languages` — assert all 9 languages live
78. Sign out — assert all public pages readable without login
79. Navigate to `/about/methodology` — assert readable
80. Zero console errors, zero pageerrors across all steps

**10.1 — Safety sweep:**
Run synthesis-safety on every new string:
- All medicationNote strings
- All timeContext strings
- All familyContext strings
- All progress trendSentences
- All appointment guide strings
Assert zero T2 violations.

**10.2 — Gates:**
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run build
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt public/search-index.json
git push origin develop
```

**Regression matrix:**

| Area | Check | Result |
|---|---|---|
| Upstream | PDF upload → results correct | |
| Upstream | Image upload → results render | |
| Upstream | Invalid file → calm error | |
| Upstream | Family member → Meera context correct | |
| Task 2 | Language banner shows/hides correctly | |
| Task 2 | Preference persists across page loads | |
| Task 2 | Meera aware of language preference | |
| Task 3 | Appointment guide: 4 sections render | |
| Task 3 | Section B names flagged params | |
| Task 3 | Guide in doctor PDF | |
| Task 3 | Meera references guide | |
| Task 3 | Free user: guide visible | |
| Task 4 | medicationNote on 10 parameters | |
| Task 4 | medicationNote in doctor PDF | |
| Task 4 | Meera references biotin/TSH | |
| Task 5 | timeContext on 7 parameters | |
| Task 5 | familyContext on 5 parameters | |
| Task 5 | Both in doctor PDF | |
| Task 5 | Meera references timeline | |
| Task 6 | Progress tracker (3+ reports) | |
| Task 6 | No red on worsening | |
| Task 6 | Meera references progress | |
| Task 7 | 10 Hindi pattern pages live | |
| Task 7 | No tofu boxes (screenshot) | |
| Task 7 | hreflang reciprocal | |
| Task 8 | Upstream bugs fixed (or none found) | |
| Safety | Zero T2 violations | |
| Safety | verify:pii 22/22 + canary | |
| Safety | verify:content 0/0 | |
| Infra | verify:seo 100% | |
| Journey | 80-step journey passes at 390px | |
| Journey | 80-step journey passes at 1280px | |

Update PROJECT_CONTEXT.md comprehensively.
Write FINAL_FEATURE_REPORT.md.
Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not skip Task 1 upstream regression — it is mandatory
- Must not build features on top of unverified foundation
- Must not cross the T2 line on any new string
- Must not add medicationNote where evidence is weak
- Must not use red colour on progress worsening
- Must not auto-redirect for language preference
- Must not prescribe in any new content
- Must not skip Meera cross-surface checks (Part 5)
- Must not skip doctor PDF cross-surface (Part 9)
- Must not skip error state testing (Part 10)
- Must not block on one failure — five attempts then log
