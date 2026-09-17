# NIGHT 5 — BUG FIXES + CONTENT + FEATURES + LANGUAGE

**Project:** ReadMyReport (ai-healthlens)
**Created:** 14 September 2026
**Branch:** create `night5-complete` from `develop`
**Scope:** 8 groups, 28 tasks

---

## HOW TO RUN

```bash
cd ~/Development/ai-healthlens
git checkout develop
git pull
git checkout -b night5-complete
caffeinate -is claude --dangerously-skip-permissions
```

Then:

```
Read prompts/NIGHT5_COMPLETE.md and execute it completely.
All 28 tasks. Do not stop early or hand back a subset.
Emit the [N/28 DONE] progress line after each task.
```

---

## READ THIS FIRST — SESSION EXPECTATIONS

This is a **single overnight session covering all 28 tasks**. Tasks
span bug fixes, content, feature additions, and language work. The
architectural surfaces (results page, PDF, navigation) were built in
earlier sessions — this session builds on them, it does not redesign them.

**You must complete all 28 tasks.** The only permitted stopping conditions are:

1. A single task fails after **five genuine, distinct** fix attempts —
   log it in PROJECT_CONTEXT.md with the full error and what was tried,
   then **move to the next task immediately**
2. All 28 tasks are complete and final verification has run

**You are not being asked to assess whether this scope is achievable.**
Do not spend a turn reasoning about session length. Start Task 1 and
work through to Task 28.

**Do not ask whether to continue.** There is no approval gate between tasks.

### Progress reporting — required

After each task:
```
[N/28 DONE] Task <number> — <name> — <tests added> tests — commit <sha>
```

---

## PRE-SESSION INFRASTRUCTURE CHECKS

These are manual tasks (require your Cloudflare/Sentry dashboard credentials).
Complete these BEFORE starting the coding session — they take 15 minutes total
and unblock error monitoring and Search Console indexing.

**Sentry DSN (10 min):**
1. Go to sentry.io → Create Project → Next.js → name it `readmyreport`
2. Copy the DSN (format: `https://xxx@o000.ingest.sentry.io/000`)
3. Go to dash.cloudflare.com → Workers & Pages → aihealthlens →
   Settings → Variables and Secrets → Add variable:
   Name: `NEXT_PUBLIC_SENTRY_DSN`, Value: your DSN
4. Save — takes effect on next deploy

**Google Search Console service account (if not already done):**
1. Go to console.cloud.google.com → create/select a project
2. Enable the Indexing API
3. Create a service account → download JSON key
4. Add the service account email to Search Console as Owner
5. Add the JSON key contents as `GOOGLE_SERVICE_ACCOUNT_KEY`
   in GitHub Secrets (Settings → Secrets and variables → Actions)

These are not coding tasks — do not attempt them from Claude Code.
Note completion status in PROJECT_CONTEXT.md as part of Task 27's commit.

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

Write counts to `BASELINE_NIGHT5.md` and commit it.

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
- Every new parameter page wired into 13-system taxonomy

---

## TEST PROTOCOL

Execute alongside the work, not as a separate phase.

**Unit tests** — labelled POSITIVE / NEGATIVE / EDGE.

**Playwright journeys** — mimic a real person. Land cold, scroll the
full page, click every interactive element the task touched, assert
rendered values, navigate away and back, reload mid-flow. Every
journey: `pageerror` listener from step 1; `toBeVisible()` not DOM
presence; both viewports 390×844 and 1280×800; both free and Pro.

**Screenshots** — every changed surface, both viewports, saved to
`screenshots/`. Look at them.

**Cross-surface** — after any results or content change, verify results
page, doctor PDF, Ask Meera, and parameter pages all agree.

**T2 gate** — every new user-facing string checked. Report count and
result. Rewrite any failure — never weaken the checker.

**Fix-retest loop** — diagnose with pasted evidence, fix, re-run entire
task test set. Five attempts then log and move on.

---

## GROUP A — BUG FIXES (do first — these are production issues)

### TASK 1 — Part A screen cap: fix 4-item limit on results page

The doctor PDF correctly shows all flagged parameters. The results page
still caps Part A at 4 items with "Another N values listed below" — this
cap was never removed after the PDF fix.

**What to fix:**
- Remove the 4-item cap on the Part A display on the results page
- "Another N values listed below" link should either be removed entirely
  (if all values now show) or retained as a smooth anchor scroll to the
  full list — check whether anchor scrolling was implemented or just
  planned, and verify it works
- Both the count display and the anchor scroll are open items in
  PROJECT_CONTEXT — resolve both in this task

**Tests:**
- POSITIVE: a report with 6+ flagged parameters shows all of them in
  Part A on the results page (not capped at 4)
- NEGATIVE: the doctor PDF still shows all params (confirm no regression)
- EDGE: exactly 4 flagged; exactly 5; 15+ flagged
- MANUAL: upload a report with many out-of-range values, screenshot
  Part A at both viewports

### TASK 2 — HbA1c full named bands: live verification

PROJECT_CONTEXT has an open item: "HbA1c full named bands — prediabetes/
diabetes visual bands need verification live after bugfix session."

- Open the live dev build and navigate to a results page containing an
  HbA1c result
- Confirm BandedScale renders all bands (Normal / At Risk / Diabetes)
  with the correct value highlighted
- Confirm the band label does NOT say "you have diabetes" or equivalent
  (T2 gate on the rendered string)
- If the bands render correctly: close the item, log verification in
  PROJECT_CONTEXT, commit
- If they do not render correctly: fix, then close the item

**Tests:**
- POSITIVE: BandedScale renders for HbA1c with correct band highlighted
- NEGATIVE: no band label asserts a condition
- EDGE: HbA1c exactly at 5.6, 5.7, 6.4, 6.5

### TASK 3 — Language selector: implement user-facing language switcher

Currently the language preference is stored in localStorage
(`rmr_lang_pref`) but there is no visible UI element for users to
change their language. The language preference banner on English
parameter pages links to the Hindi/Telugu etc. equivalents but there
is no global language switcher.

**What to build:**
A language dropdown/selector accessible from:
1. The main navigation (HeaderNav or a persistent header element)
2. The `/languages` index page (already exists — add the selector there)

**Behaviour:**
- Selecting a language sets `rmr_lang_pref` in localStorage
- Navigates to the equivalent page in the selected language if one
  exists (e.g. on `/parameters/hemoglobin`, selecting Hindi goes to
  `/hi/parameters/hemoglobin`)
- On pages without a language equivalent (results page, homepage),
  sets the preference and stays on the current page — the results
  page already reads `rmr_lang_pref` for the i18n switch built in
  Night 4
- The selector shows the current language and lists all 9 available
  languages: English, हिंदी, తెలుగు, ಕನ್ನಡ, മലയാളം, தமிழ், Español,
  Português, বাংলা, العربية
- On Arabic selection, the parameter pages are RTL — the selector
  must not break RTL layout

**Do NOT build:**
- A server-side locale system — keep the existing localStorage approach
- Any auth or user-account language preference persistence
  (localStorage only, per existing convention)

**Tests:**
- POSITIVE: selecting Hindi from the selector on an English parameter
  page navigates to the Hindi equivalent
- NEGATIVE: selecting a language on a page with no equivalent stays
  on the current page without error; selector does not break on RTL
- EDGE: Arabic selection on an LTR page; language selector on mobile
  (390×844) — confirm it fits in the nav without overflow
- MANUAL: screenshot the selector in the nav at both viewports in
  English and in Arabic mode

---

## GROUP B — DOCTOR PDF IN HINDI

### TASK 4 — Doctor PDF renders in user's language preference

Currently the doctor PDF is always in English, even when the user
has Hindi set as their preference. Night 4 explicitly deferred this.

**What to build:**
When `rmr_lang_pref = 'hi'`, the doctor PDF should render in Hindi.
Specifically:
- Section headings (Clinically Significant Parameters, All Parameters,
  Appointment Guide, etc.)
- Triage signal label
- Flag labels (Above range, Below range, Within range)
- The framing note at the top of Part 1

**What stays in English regardless of language:**
- Parameter names (canonical names are English — do not translate
  "Hemoglobin" to "हीमोग्लोबिन" in the PDF as doctors read English names)
- Numeric values and units
- Reference ranges
- The methodology attribution footer

**Implementation:**
The doctor PDF generation is in `lib/pdf/doctor-summary.ts` and
`lib/pdf/doctor-summary-pdf.ts`. Read both before making changes.
The language preference must be passed from the request context to
the PDF generator — check where the request is initiated and thread
the language through.

Use the same `locales/hi.json` keys created in Night 4 for the
translated strings. Do not introduce new translation infrastructure —
reuse what exists.

**Tests:**
- POSITIVE: when `rmr_lang_pref = 'hi'`, the PDF section headings
  and triage label render in Hindi (assert on the PDF text content)
- NEGATIVE: parameter names, values, units, and ranges stay in English;
  when `rmr_lang_pref = 'en'` or unset, PDF is fully English with
  zero regression
- EDGE: a mix of languages on a multi-person account; PDF generated
  with no language preference set
- **T2 gate on Hindi PDF strings:** run every Hindi string that
  appears in the PDF through `diagnosticInferenceViolations()` and
  `predictionViolations()`. Report count checked and passed. Manual
  check for "इसका मतलब है कि आपको X है" or equivalent.
- MANUAL: generate a PDF with Hindi preference, open it, screenshot
  the first page — confirm headings in Hindi, parameter names in English

---

## GROUP C — ONCOLOGY BATCH 2 (noindex, reviewPending)

All pages in this group ship with `reviewPending: true` (noindex).
All Group D framing rules from Night 2+3 apply here too:
Rule 1 (non-specificity first), Rule 2 (benign causes before
malignant), Rule 3 (lab-comparability block), Rule 4 (trend over
single reading), Rule 5 (T2 gate per page individually).

MedicalTest schema required on all pages.

### TASK 5 — Immunoglobulins (3 pages)

- IgG (Immunoglobulin G)
- IgA (Immunoglobulin A)
- IgM (Immunoglobulin M)

primarySystem: `inflammation-immunity`. secondarySystems: `[infection]`.

Link all three as a cluster. Each one tells a different story:
IgG is the main antibody of long-term immunity; IgA is the main
antibody of mucosal surfaces (gut, respiratory); IgM is the
first-response antibody. A single elevated immunoglobulin means
something different from all three being elevated.

Benign causes for each: chronic infection, autoimmune conditions,
liver disease, chronic inflammation. IgM specifically rises in
Waldenström macroglobulinaemia but also in acute viral infections —
benign causes must come first.

`cannotTellYou`: a single elevated immunoglobulin cannot identify
which condition is causing it without further investigation including
protein electrophoresis and clinical context.

**Tests:** T2 GATE mandatory per page. `reviewPending: true` confirmed.

### TASK 6 — Serum Protein Electrophoresis (SPEP)

primarySystem: `inflammation-immunity`.

SPEP separates proteins into bands (albumin, alpha-1, alpha-2, beta,
gamma). The "pattern" is more informative than any single band.

Benign causes of abnormal patterns: dehydration (raises all proteins),
chronic infection (raises gamma globulins), liver disease (raises
gamma, lowers albumin), pregnancy (raises alpha-2).

The M-protein/paraprotein: a sharp narrow spike in the gamma region
(M-spike) can indicate multiple myeloma or a benign condition called
MGUS (Monoclonal Gammopathy of Undetermined Significance). MGUS is
far more common than myeloma and is often found incidentally — state
this clearly and in this order.

`cannotTellYou`: an M-spike requires follow-up testing (serum free
light chains, bone marrow biopsy in some cases) to determine its
significance — the SPEP alone cannot make this determination.

### TASK 7 — Free Light Chains (Kappa and Lambda)

primarySystem: `inflammation-immunity`.

Two pages or one with two sub-values — follow the pattern used for
PSA (total/free/ratio on one page).

The kappa:lambda ratio is more informative than either value alone.
A normal ratio with elevated total free light chains has different
significance from an abnormal ratio — explain this.

Benign causes of elevated free light chains: kidney impairment
(reduced clearance — free light chains are cleared by the kidneys,
so any kidney dysfunction raises them), inflammatory conditions,
infections.

`cannotTellYou`: elevated free light chains require clinical context
and serial monitoring — a single reading without the ratio and without
kidney function context cannot be interpreted.

### TASK 8 — CYFRA 21-1

primarySystem: `cancer-markers`. reviewPending: true.

Benign causes: kidney disease (reduced clearance), liver disease,
inflammatory lung conditions, smoking. Rises in many benign
pulmonary conditions.

Cancer associations: lung cancer monitoring (primarily non-small
cell). Less widely used than CEA; not a screening test.

### TASK 9 — NSE (Neuron-Specific Enolase)

primarySystem: `cancer-markers`. reviewPending: true.

Benign causes: haemolysis (red blood cell breakdown releases NSE —
this is the most important benign cause; haemolysed samples give
falsely high NSE). Brain injury, stroke, epileptic seizures.

Cancer associations: small-cell lung cancer monitoring, neuroblastoma.
NSE is particularly susceptible to false elevation from haemolysis —
this must be the first benign cause stated and it must be prominent.

`cannotTellYou`: NSE results from haemolysed samples are unreliable
and should be discarded and repeated on a fresh sample.

### TASK 10 — Chromogranin A

primarySystem: `cancer-markers`. reviewPending: true.

Benign causes: proton pump inhibitor (PPI) use (omeprazole,
pantoprazole etc. significantly raise Chromogranin A — this is the
most important benign cause for an Indian population where PPI use
is very common), kidney disease, liver disease, inflammatory bowel
disease, hypertension.

Cancer associations: neuroendocrine tumour (NET) monitoring. Used
for treatment response and recurrence detection in known NETs.

`cannotTellYou`: Chromogranin A is unreliable in patients taking
PPIs — the result cannot be interpreted without knowing whether
the patient is on PPI therapy. This must be stated prominently.

### TASK 11 — Beta-2 Microglobulin

primarySystem: `inflammation-immunity`. secondarySystems:
`[cancer-markers, kidney]`. reviewPending: true.

Benign causes: kidney impairment (Beta-2 microglobulin is cleared
by the kidneys — any kidney dysfunction raises it substantially),
inflammatory conditions, autoimmune diseases, viral infections
(HIV, CMV).

Cancer associations: multiple myeloma and lymphoma monitoring.
Used as a prognostic marker in myeloma alongside other markers
(serum albumin, LDH).

`cannotTellYou`: a raised Beta-2 microglobulin cannot distinguish
between kidney impairment and a haematological condition without
kidney function tests and clinical context. Both must be present
for interpretation.

---

## GROUP D — COMBINATION RULES (60 → 80)

Add 20 new rules. Target: 80 total. Each rule links to the relevant
pattern page. All pass T2 checks. Cite published sources where
applicable.

### TASK 12 — Cross-system: thyroid-lipid-metabolic rules (5 rules)

61. High TSH + high Triglycerides + low HDL → thyroid-lipid link
    note: subclinical hypothyroidism is associated with atherogenic
    dyslipidaemia; thyroid function optimisation often improves lipid
    profile (cite: NCBI PMC7143605)
62. High TSH + low eGFR → kidney-thyroid link: impaired kidney
    function is associated with higher TSH; thyroid function
    interpretation needs kidney context (cite: PMC10469594)
63. High HbA1c + high Triglycerides + low HDL → diabetic dyslipidaemia
    pattern: the combination of high TG and low HDL is the commonest
    lipid abnormality in type 2 diabetes (cite: PMC9679519)
64. High hsCRP + high HbA1c + high Triglycerides → inflammatory-
    metabolic triad: all three elevated together suggests overlapping
    metabolic and inflammatory burden
65. Low Vitamin D + high TSH → thyroid-vitamin D co-occurrence:
    vitamin D deficiency and subclinical hypothyroidism frequently
    co-occur; correcting vitamin D deficiency may be relevant to
    thyroid health (context note only — not causal direction)

### TASK 13 — Vitamin and bone combination rules (5 rules)

66. Low Vitamin D + low Calcium + high ALP → bone metabolism pattern:
    when all three are present together, bone metabolism is affected
    more broadly than a single deficiency would suggest
67. Low Vitamin B12 + low Folate + high MCV → combined megaloblastic
    pattern: both deficiencies are present and both need addressing —
    treating only one may mask the other
68. High Ferritin + high Triglycerides + high LDL → ferritin-
    dyslipidaemia pattern: elevated ferritin is associated with
    dyslipidaemia in population data (NHANES); may reflect
    metabolic inflammation (cite: PMC10143246)
69. Low Vitamin D + low Calcium + normal ALP → early bone mineral
    context: ALP not yet elevated may indicate earlier stage or
    different aetiology; both values together warrant discussion
70. Low Iron + low Ferritin + low Transferrin Saturation + normal
    Haemoglobin → pre-anaemia iron depletion confirmed cluster:
    iron stores depleted before blood count affected

### TASK 14 — Liver pattern rules (5 rules)

71. High GGT + high Triglycerides + high Fasting Glucose + normal ALT
    → early metabolic fatty liver (MASLD): GGT rises early in fatty
    liver before ALT; combination with metabolic markers suggests MASLD
72. High ALP + high GGT + normal ALT/AST → cholestatic pattern:
    predominantly bile-duct rather than liver-cell origin; different
    pathway from elevated transaminases
73. Low Albumin + low Total Protein + normal liver enzymes →
    nutritional/absorption context: normal enzymes suggest the liver
    cells are intact; low proteins may reflect nutritional deficiency
    or malabsorption rather than liver disease
74. High ALT + high AST + De Ritis ratio (AST/ALT) < 1 → acute
    hepatocellular pattern: ratio under 1 is typical of viral hepatitis
    or non-alcoholic causes; context note for doctor discussion
75. Low Bilirubin-Total + normal liver enzymes → isolated low bilirubin
    context: mildly low bilirubin is common and usually benign;
    very low bilirubin in combination with other abnormal markers
    may warrant noting

### TASK 15 — New pattern page combination rules (5 rules)

76. High Fasting Insulin + high HOMA IR + low Insulin Sensitivity (%S)
    + high Fasting Glucose → full insulin resistance marker cluster:
    all four together paint a clearer picture than any one alone
77. High Uric Acid + high Triglycerides + high Fasting Glucose +
    low HDL → metabolic-gout cluster: this combination is common in
    Indian males; each component compounds cardiovascular risk
78. Low ANC + high ESR + high hsCRP → immune suppression +
    inflammation combination: low neutrophils with elevated
    inflammatory markers; context note to discuss with treating team
79. High LDH + low Albumin + high ESR → tissue turnover + protein
    deficit + inflammation triad: all three non-specific but together
    suggest significant systemic process; context note
80. High Calcium + low PTH → calcium-PTH inverse relationship:
    normally calcium and PTH move together; when calcium rises and
    PTH falls, this relationship needs clinical context
    (context note only — do not state a diagnosis)

---

## GROUP E — PATTERN PAGES (English, Spanish, Portuguese)

### TASK 16 — English pattern pages: 20 → 30

Add 10 new English pattern pages following the established structure:
comfortNote → commonCauses (benign first) → food hub → lifestyle →
cannotDetermine → FAQs.

Write these 10 (choose from highest internal-link count):
1. Low Vitamin D + Low Calcium (bone health pattern)
2. High Fasting Insulin + High HOMA IR (insulin resistance pattern)
3. High ALT + High GGT + High Triglycerides (metabolic liver pattern)
4. Low Ferritin + Normal Haemoglobin (pre-anaemia iron depletion)
5. High TSH + Positive TPO Antibody (autoimmune thyroid pattern)
6. High Uric Acid + High Triglycerides (metabolic-gout pattern)
7. Low ANC + High ESR (immune suppression + inflammation)
8. High HbA1c + High Triglycerides + Low HDL (diabetic dyslipidaemia)
9. Low Albumin + High Bilirubin + High De Ritis Ratio (liver dysfunction)
10. High LDH + Low Haemoglobin + High ESR (systemic process pattern)

Each pattern page gets FAQPage + speakable schema. Wire into taxonomy.
T2 gate mandatory on all pattern pages — they are cross-parameter
inference and sit closest to the T2 line.

### TASK 17 — Spanish pattern pages (top 10)

Write 10 pattern pages natively in Spanish. Follow the established
Hindi pattern page structure. Do not translate from English — write
naturally for a Spanish-speaking patient.

Top 10 by relevance (same set as Night 2+3 Group F):
1. Hemoglobina baja + VCM bajo (patrón microcítico)
2. Hemoglobina baja + VCM alto (patrón macrocítico)
3. LDL alto + Colesterol no-HDL alto (patrón lipídico)
4. HbA1c alta + Glucosa en ayunas alta (patrón glucémico)
5. ALT alta + GGT alta (patrón hepático)
6. Vitamina D baja + Calcio bajo (patrón óseo)
7. TSH alta + T4 normal (tiroides subclínico)
8. Insulina alta + HOMA IR alto (resistencia a la insulina)
9. Ferritina baja + Hemoglobina normal (depleción de hierro)
10. Triglicéridos altos + HDL bajo (dislipidemia aterogénica)

FAQPage + speakable schema. Wire into taxonomy.

### TASK 18 — Portuguese pattern pages (top 10)

Write 10 pattern pages natively in Portuguese. Same set:
1. Hemoglobina baixa + VCM baixo (padrão microcítico)
2. Hemoglobina baixa + VCM alto (padrão macrocítico)
3. LDL alto + Colesterol não-HDL alto (padrão lipídico)
4. HbA1c alta + Glicose em jejum alta (padrão glicêmico)
5. ALT alta + GGT alta (padrão hepático)
6. Vitamina D baixa + Cálcio baixo (padrão ósseo)
7. TSH alta + T4 normal (tireoide subclínica)
8. Insulina alta + HOMA IR alto (resistência à insulina)
9. Ferritina baixa + Hemoglobina normal (depleção de ferro)
10. Triglicerídeos altos + HDL baixo (dislipidemia aterogênica)

FAQPage + speakable schema. Wire into taxonomy.

---

## GROUP F — CONDITION PAGES (8 → 20)

### TASK 19 — Add 12 new condition pages

Current: 8 condition pages. Target: 20.

Write 12 new condition pages at `/conditions/[slug]`. Follow the
exact structure of the existing 8 condition pages — read 2-3 existing
ones before writing any new ones.

Conditions to add (selected by relevance to parameters already in
the library and Indian population prevalence):

1. Metabolic Syndrome
2. Non-Alcoholic Fatty Liver Disease (NAFLD/MASLD)
3. Hypothyroidism
4. Hyperthyroidism
5. Iron Deficiency Anaemia
6. Vitamin B12 Deficiency
7. Vitamin D Deficiency
8. Chronic Kidney Disease (CKD)
9. Polycystic Ovary Syndrome (PCOS)
10. Gout (Hyperuricaemia)
11. Dyslipidaemia
12. Pre-diabetes / Impaired Fasting Glucose

Each condition page:
- Links to the relevant parameter pages
- Links to relevant pattern pages where they exist
- MedicalWebPage + FAQPage + speakable schema
- T2 gate mandatory — condition pages are the highest-risk content
  for stating a diagnosis. Every page must avoid "you have X" — frame
  as "this condition is characterised by..."
- Wire into the 13-system taxonomy

---

## GROUP G — PRODUCT FEATURES

**T2 note for Group G:** Tasks 20–22 are feature additions (shareable
link, WhatsApp share, print layout). None of these add new medical
content strings — T2 gate applies only to any new user-facing copy
added (e.g. the "Share with doctor" button label, the WhatsApp
pre-fill message, the "Link expired" message). Run those specific
strings through both checkers and report.

### TASK 20 — Shareable report link

Build a time-limited shareable URL for doctor communication.

**What it does:**
- A "Share with doctor" button on the results page generates a
  time-limited URL (72-hour expiry) that shows a read-only view
  of the results — same as the results page but without any user
  account controls, upload buttons, or personal nav
- The shared link shows: triage signal, Part A (all flagged params),
  Part B (combination rules), the doctor PDF download button, and
  the appointment guide
- The shared link does NOT show: the user's name, the user's account,
  Pro/Free status, or any pricing/upgrade elements

**Implementation:**
- Generate a UUID-based token stored in Supabase against the report ID
  with a `expires_at` timestamp (now + 72 hours)
- Route: `/share/[token]` — reads the token, validates expiry, renders
  the shared view
- Add DDL for the `shared_links` table to `NOTES_SHARED_LINKS.sql`
  (manual execution — do not run migrations)
- The shared URL is copyable with one click; also generates a
  WhatsApp-shareable message: "Here is my blood test summary for
  our appointment: [url]"
- Run `verify:pii` after this task — the shared view must not expose
  any user identifier beyond the report content itself

**Tests:**
- POSITIVE: a valid token renders the shared view within 72 hours
- NEGATIVE: an expired token returns a clear "this link has expired"
  message, not a 404 or error page; an invalid token returns "link
  not found"
- EDGE: token accessed immediately after generation; token accessed
  at exactly 72 hours; token accessed after 73 hours; same token
  accessed from a different browser/device
- MANUAL: generate a share link, open it in an incognito window,
  confirm the view renders correctly without any login prompt,
  screenshot both viewports

### TASK 21 — WhatsApp share on all parameter pages

Add a WhatsApp share button to every parameter page. When tapped,
it pre-fills a WhatsApp message:

```
ReadMyReport — [Parameter name] explained in plain language:
readmyreport.com/parameters/[slug]
```

For language-specific pages (`/hi/parameters/[slug]`), the message
should be in the page language:
```
ReadMyReport — [Parameter name in Hindi] के बारे में सरल भाषा में जानें:
readmyreport.com/hi/parameters/[slug]
```

Use the standard WhatsApp web share URL:
`https://wa.me/?text=[encoded message]`

This is a link, not a native share sheet — it works on both mobile
and desktop (desktop opens WhatsApp Web).

Place the WhatsApp share button in the same location as any existing
share controls on the parameter page. If no share controls exist,
place it near the top of the page below the answer-first block.

**Tests:**
- POSITIVE: tapping the button on mobile (390×844) opens the correct
  WhatsApp URL with the correct pre-filled message
- NEGATIVE: the button does not appear on the results page (only on
  parameter pages); the URL encodes special characters correctly
- EDGE: parameter name containing apostrophes or special characters;
  Hindi parameter page with Devanagari in the message

### TASK 22 — Print-optimised layout

**T2 note:** print CSS does not add new medical strings — confirm that no existing string is altered by the print CSS in a way that changes its meaning.

Add print CSS to the results page so printing or using browser
"Save as PDF" produces a clean, readable output.

**Requirements:**
- Hide: navigation, upload button, "Share with doctor" button, persona
  tiles, "How it works" section, footer nav, any promotional elements
- Show: triage signal, Part A (all flagged params), Part B (combination
  rules with links rendered as plain text URLs), reassuring section,
  cannot-tell-us section, system groups
- Parameter cards should print without the visual slider/range bar
  (print a plain text range instead: "Range: X – Y")
- Use `@media print` CSS — do not add a separate print page route
- Add a "Print" button to the results page alongside the existing
  "Doctor PDF" button

**Tests:**
- POSITIVE: `@media print` CSS hides nav, shows all results content
  (assert via Playwright `page.emulateMedia({ media: 'print' })`)
- NEGATIVE: the Doctor PDF button still works after adding the
  Print button (no layout regression)
- EDGE: very long results page (40+ parameters) — confirm print
  doesn't cut off mid-parameter

---

## GROUP H — LANGUAGE AND INFRASTRUCTURE

### TASK 23 — Meera i18n: Telugu, Tamil, Kannada

Extend the Meera language response pattern established in Night 4
(Hindi) to three more languages: Telugu, Tamil, Kannada.

Follow the exact same implementation as Hindi — add the language
instruction to the system prompt for these three languages using
the same conditional pattern. Do not redesign the architecture.

**Tests:**
- POSITIVE: when `rmr_lang_pref = 'te'`, response contains Telugu
  script characters (assert regex for Telugu Unicode block \u0C00-\u0C7F)
- Same for Tamil (\u0B80-\u0BFF) and Kannada (\u0C80-\u0CFF)
- NEGATIVE: no T2 violations in any language (manual check since
  checkers are English-pattern-based)
- EDGE: unsupported language falls back to English

### TASK 24 — Results page i18n: Telugu, Tamil, Kannada

Extend the results page i18n established in Night 4 (Hindi) to
Telugu, Tamil, and Kannada. Add `te.json`, `ta.json`, `kn.json`
locale files following the same structure as `hi.json`.

Write translations natively in each language's script. The same
250 keys from `hi.json` need equivalents in each language.

**Priority keys if full translation isn't possible in one session:**
- All triage signal labels
- Part A and Part B headings
- System group labels (Out of range, Normal, Not tested)
- Flag labels (Below range, Above range, Within range)
- Cannot-tell-us heading and teaser

**Tests:**
- POSITIVE: `rmr_lang_pref = 'te'` renders results page with
  Telugu strings for all priority keys
- NEGATIVE: English regression with `rmr_lang_pref = 'en'`
- MANUAL: screenshot results page in each of the three languages
  at 390×844

### TASK 25 — workflow_dispatch on deploy.yml

Add `workflow_dispatch:` trigger to `.github/workflows/deploy.yml`
so the deploy can be triggered manually from the GitHub Actions tab
without needing a push to main.

This is a one-line YAML addition:

```yaml
on:
  push:
    branches: [main]
  workflow_dispatch:
```

**Tests:**
- POSITIVE: the "Run workflow" button appears in the GitHub Actions
  UI for the Deploy to Cloudflare workflow after this change
- NEGATIVE: the existing push-triggered deploy still works (CI check)

### TASK 26 — Language hub pages in navigation

The `/languages` index page exists but is not linked from the main
navigation. Users cannot find the language switcher unless they know
the URL.

**What to add:**
- A "Languages" link in the main navigation (HeaderNav), placed near
  the Parameters link — it should sit naturally alongside it
- On mobile (390×844), this must fit in the nav without overflow —
  check the current mobile nav structure before adding
- The link goes to `/languages` (already exists)

This is a nav change — touch only `components/HeaderNav.tsx` (or
wherever the main nav lives). Do not redesign the nav.

**Tests:**
- POSITIVE: "Languages" link appears in nav on both desktop and mobile
- NEGATIVE: existing nav links unchanged; no layout overflow at 390×844
- MANUAL: screenshot the nav at both viewports in English and in
  Arabic mode (RTL)

### TASK 27 — content-cron.yml: verify Sep 14 scheduled run

The content-cron.yml workflow was due to run at 02:00 UTC on
14 September 2026 — the first run using `create-pull-request@v8`.

Check whether this run happened and what it produced:

```bash
gh run list --workflow=content-cron.yml --limit=5
```

- If a run is present: report its status and whether it opened a PR
- If the run succeeded and opened a PR: report the PR number and title
  (do not merge it — that's the founder's decision)
- If the run failed: report the exact error from:
  `gh run view <run_id> --log-failed`
- If no run is present: note it and check whether the schedule
  definition is correct

This task produces a report, not code. One commit documenting the
finding in PROJECT_CONTEXT.md.

### TASK 28 — More condition pages: PCOS, thyroid antibodies, anaemia subtypes as pattern pages

Three high-value pattern pages that bridge the gap between combination
rules and condition pages.

**28a — PCOS marker pattern page** (`/patterns/pcos-markers`)
A patient-first pattern page for the PCOS marker cluster. Structure:
comfortNote → commonCauses (PCOS is one possible cause among several
— ovarian dysfunction, adrenal causes, idiopathic) → what these
markers measure together → food hub → lifestyle → cannotDetermine →
FAQs.

The cannotDetermine section must include: blood markers alone cannot
diagnose PCOS — the Rotterdam criteria require at least two of three
criteria (irregular ovulation, elevated androgens, polycystic ovaries
on ultrasound). A blood test showing elevated androgens and LH:FSH
ratio is one criterion, not a complete picture.

**28b — Thyroid antibody pattern page** (`/patterns/thyroid-antibody`)
A patient-first pattern page for the TPO/anti-thyroglobulin antibody
pattern. comfortNote: having thyroid antibodies does not mean your
thyroid is currently malfunctioning — many people with positive
antibodies have normal thyroid function for years. Then the pattern:
what antibodies indicate (autoimmune process), TSH relationship,
what doctors watch for.

**28c — Anaemia subtype pattern page** (`/patterns/anaemia-subtypes`)
A patient-first pattern page covering the MCV-based anaemia
classification: microcytic (low MCV), normocytic (normal MCV),
macrocytic (high MCV) — what each means and what the next
investigative step typically is.

All three: FAQPage + speakable schema, T2 gate mandatory,
wire into taxonomy.

---

## FINAL VERIFICATION

1. Full unit suite. Compare against `BASELINE_NIGHT5.md`.
   Any regression — fix it, do not log and move on.
2. `verify:pii`, `verify:content`, `verify:seo` — report all three
   with numbers. Report the new total page count.
3. Full E2E regression: `e2e/full-regression.spec.ts`, both viewports.
4. Write `e2e/night5-regression.spec.ts` covering:
   - Upload a report with 6+ flagged params → confirm Part A shows all
   - Navigate to a parameter page → confirm WhatsApp share button present
   - Generate a shareable link → open in incognito → confirm renders
     without login
   - Set language to Telugu → view results → confirm Telugu strings
   - Print view on results page → confirm nav hidden, params visible
   - Both viewports, free and Pro
5. Run everything once more from clean. Report final numbers.
6. Update PROJECT_CONTEXT.md: dated entry covering all 28 tasks,
   the shareable link DDL note, the combination rule count (80),
   the content-cron finding, and baseline-vs-final test comparison.
7. Open a PR to `develop`. Report PR URL, CI status, test delta.
   **DO NOT MERGE.**

---

## NATIVE SPEAKER REVIEW REMINDER

Before merging to main, the following need native-speaker eyes:
- **Spanish pattern pages (Task 17):** a Spanish speaker should
  read 3 sampled pages and confirm natural phrasing
- **Portuguese pattern pages (Task 18):** same for Portuguese
- **Condition pages in Hindi (if any new ones were added with
  Hindi versions):** same review applies
- **New combination rules in Hindi:** confirm cannotDetermine
  fields read naturally

This is not a blocking condition for the PR — but it should happen
before the branch merges to main and deploys to production.

---

## RISK POINTS — REVIEW BEFORE MERGING

- **Group C oncology pages (Tasks 5–11):** read every sentence before
  merging. Rule 1 (non-specificity first) and Rule 2 (benign causes
  before malignant) must hold. NSE haemolysis warning and Chromogranin A
  PPI warning are the two highest-risk content points — confirm they are
  the FIRST benign cause stated on each page.
- **Condition pages (Task 19):** T2 gate is highest risk here — "this
  condition is characterised by" not "you have this condition."
- **Shared link (Task 20):** run `verify:pii` and confirm the shared
  view exposes no user identifier. Also confirm the `shared_links` DDL
  is in `NOTES_SHARED_LINKS.sql` and has NOT been run automatically.
- **Nav change (Task 26):** Arabic RTL layout at 390×844 — check the
  screenshots specifically.
- **Print CSS (Task 22):** check that the Doctor PDF button still
  works after adding the Print button — these are adjacent controls
  and layout regressions are easy here.
