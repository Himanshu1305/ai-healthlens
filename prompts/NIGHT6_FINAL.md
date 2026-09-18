# NIGHT 6 — FINAL CODING SPRINT

**Project:** ReadMyReport (ai-healthlens)
**Created:** 18 September 2026
**Branch:** create `night6-final` from `develop`
**Scope:** 11 tasks — language deepening, content, notifications, infrastructure

---

## HOW TO RUN

```bash
cd ~/Development/ai-healthlens
git checkout develop
git pull
git checkout -b night6-final
caffeinate -is claude --dangerously-skip-permissions
```

Then:

```
Read prompts/NIGHT6_FINAL.md and execute it completely.
All 11 tasks. Do not stop early or hand back a subset.
Emit the [N/11 DONE] progress line after each task.
```

---

## READ THIS FIRST — SESSION EXPECTATIONS

This is a **single overnight session covering all 11 tasks**. After
this session, only manual tasks and testing remain — no further
coding sessions are planned before launch.

**You must complete all 11 tasks.** The only permitted stopping
conditions are:

1. A single task fails after **five genuine, distinct** fix attempts —
   log it in PROJECT_CONTEXT.md with the full error and what was tried,
   then **move to the next task immediately**
2. All 11 tasks are complete and final verification has run

**Do not ask whether to continue.** There is no approval gate between
tasks. Do not reason about session length. Start Task 1.

### Progress reporting — required

After each task:
```
[N/11 DONE] Task <number> — <name> — <tests added> tests — commit <sha>
```

---

## BASELINE CAPTURE

Before touching any code:

```bash
npm test 2>&1 | tail -5
node scripts/verify-pii.ts 2>&1 | tail -3
node scripts/verify-content.ts 2>&1 | tail -3
node scripts/verify-seo.ts 2>&1 | tail -3
npx playwright test --reporter=list 2>&1 | tail -10
```

Write counts to `BASELINE_NIGHT6.md` and commit it.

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

**Playwright journeys** — mimic a real person. Both viewports
390×844 and 1280×800. Both free and Pro. `pageerror` listener from
step 1. `toBeVisible()` not DOM presence.

**Screenshots** — every changed surface, both viewports, saved to
`screenshots/night6/`.

**T2 gate** — every new user-facing string checked. Report count and
result. Rewrite any failure — never weaken the checker.

**Fix-retest loop** — diagnose with evidence, fix, re-run full task
test set. Five attempts then log and move on.

---

## TASK 1 — GitHub Actions Ubuntu 26 migration

GitHub Actions will migrate `ubuntu-latest` to Ubuntu 26 on
October 19, 2026. This will break all 4 workflows if not updated.

In all 4 workflow files under `.github/workflows/`:
- `ci.yml`
- `deploy.yml`
- `content-cron.yml`
- `content-generate.yml`

Change:
```yaml
runs-on: ubuntu-latest
```
to:
```yaml
runs-on: ubuntu-26.04
```

Read each file before changing. Confirm the change applies to every
`runs-on:` line in every workflow file.

**Tests:**
- POSITIVE: all 4 workflow files updated
- POSITIVE: no other content in the workflow files changed
- NEGATIVE: no other file changed

**Emit:** `[1/11 DONE] Task 1 — Ubuntu 26 migration — 0 tests — commit <sha>`

---

## TASK 2 — /parameters accordion for 9 language variants

The English `/parameters` page has a two-level accordion (panel
cards → parameter lists, multi-open, filter auto-expands). The 9
language variants (`/hi/parameters`, `/te/parameters` etc.) still
show a flat scrollable list.

Apply the same accordion component to all 9 language parameter
index pages. Read how the English accordion is implemented before
making any changes — replicate the exact same component and behaviour.

Languages: Hindi (`/hi`), Telugu (`/te`), Kannada (`/kn`),
Malayalam (`/ml`), Tamil (`/ta`), Spanish (`/es`), Portuguese
(`/pt`), Bengali (`/bn`), Arabic (`/ar`).

Arabic (`/ar/parameters`): the accordion must render RTL. Panel
cards flow right-to-left. Chevrons point the correct direction.
Filter box is right-aligned. Confirm explicitly with a screenshot.

The language banner ("Available in 9 languages → Browse all
languages") must remain above the accordion on all language pages.

**Tests:**
- POSITIVE: `/hi/parameters` renders the accordion (panel cards + expandable lists)
- POSITIVE: `/ar/parameters` accordion is RTL
- POSITIVE: filter works on all language variant pages
- POSITIVE: language banner still present above accordion on all pages
- NEGATIVE: English `/parameters` unchanged
- EDGE: accordion on `/ar/parameters` — chevron direction RTL
- MANUAL: screenshot `/hi/parameters` and `/ar/parameters` at both viewports

---

## TASK 3 — Doctor PDF in Telugu, Tamil, Kannada

Hindi doctor PDF ships (Night 4). Extend to Telugu, Tamil, Kannada.

Read how the Hindi PDF was implemented before making any changes.
The same approach applies: section headings and triage label in the
target language, parameter names and values stay in English.

**Section headings to translate (verify against the Hindi PDF
implementation for the exact field names):**
- Clinically Significant Parameters
- All Parameters
- Appointment Guide
- Triage signal label (all-clear / routine / timely)
- Flag labels (Above range / Below range / Within range)
- The framing note at the top of Part 1

Use the existing locale files (`te.json`, `ta.json`, `kn.json`)
created in Night 5 for the translated strings. Do not introduce new
translation infrastructure.

Noto font for each script must be embedded in the PDF. Read how
Noto Devanagari was embedded in the Hindi PDF and apply the same
pattern for:
- Noto Sans Telugu (for Telugu)
- Noto Sans Tamil (for Tamil)
- Noto Sans Kannada (for Kannada)

**Tests:**
- POSITIVE: PDF generated with `rmr_lang_pref = 'te'` has Telugu
  section headings and English parameter names
- POSITIVE: same for Tamil (`ta`) and Kannada (`kn`)
- NEGATIVE: English PDF unchanged when no language preference set
- NEGATIVE: Hindi PDF unchanged
- EDGE: PDF with zero flagged parameters in Telugu — no crash
- MANUAL: generate a PDF in each language, screenshot page 1,
  confirm script renders correctly (no boxes or question marks)

---

## TASK 4 — Meera i18n for 5 remaining languages

Hindi, Telugu, Tamil, Kannada Meera responses ship (Nights 4+5).
Extend to: Malayalam, Bengali, Arabic, Spanish, Portuguese.

Read the existing language instruction implementation before making
changes. Add the same conditional system prompt instruction for
each of the 5 new languages using the exact same pattern.

Language codes: `ml` (Malayalam), `bn` (Bengali), `ar` (Arabic),
`es` (Spanish), `pt` (Portuguese).

For Arabic: Meera responds RTL in Arabic. The system prompt must
include the instruction to respond right-to-left naturally (Arabic
script is inherently RTL — just instruct Meera to respond in Arabic).

Safety guardrail applies in all languages: never state a diagnosis,
never predict an outcome. The T2 safety instruction must be present
in every language's system prompt instruction.

**Tests:**
- POSITIVE: `rmr_lang_pref = 'ml'` → Meera response contains
  Malayalam script (Unicode block \u0D00-\u0D7F)
- POSITIVE: same for Bengali (\u0980-\u09FF), Arabic (\u0600-\u06FF)
- POSITIVE: `rmr_lang_pref = 'es'` → response in Spanish (assert
  common Spanish words present)
- POSITIVE: `rmr_lang_pref = 'pt'` → response in Portuguese
- NEGATIVE: unsupported language → falls back to English gracefully
- NEGATIVE: no T2 violations in any language (manual check)

---

## TASK 5 — Results page i18n for 5 remaining languages

Results page i18n ships for Hindi, Telugu, Tamil, Kannada (Nights
4+5). Extend to: Malayalam, Bengali, Arabic, Spanish, Portuguese.

Create locale files: `ml.json`, `bn.json`, `ar.json`, `es.json`,
`pt.json`. Follow the exact same structure as `hi.json`.

Write translations natively in each language. Do not machine-translate.

**Priority keys (minimum required — all 250 keys preferred):**
- All triage signal labels
- Part A and Part B headings
- System group labels (Out of range, Normal, Not tested)
- Flag labels (Below range, Above range, Within range)
- Cannot-tell-us heading and teaser
- Comparison labels (New, Persistent, Resolved, Improved, Worsened)
- Doctor PDF button label

For Arabic (`ar.json`): the results page must render RTL when
`rmr_lang_pref = 'ar'`. Confirm the existing i18n system handles
RTL direction switching, or add it.

**T2 gate on all locale strings:** run every string through both
checkers. Report count checked and passed per language. Manual
Devanagari/Indic/Arabic script check since checkers are
English-pattern-based.

**Tests:**
- POSITIVE: `rmr_lang_pref = 'ml'` → results page renders Malayalam
  strings for triage signal and Part A heading
- POSITIVE: same for Bengali, Arabic, Spanish, Portuguese
- POSITIVE: Arabic results page renders RTL
- NEGATIVE: English results unchanged with `rmr_lang_pref = 'en'`
- MANUAL: screenshot results page in each of the 5 languages at
  390×844

---

## TASK 6 — English pattern pages: 33 → 50

Add 17 new English pattern pages following the established structure:
comfortNote → commonCauses (benign first) → food hub → lifestyle →
cannotDetermine → FAQs.

Each page gets FAQPage + speakable schema. Wire into taxonomy.
T2 gate mandatory — pattern pages sit closest to the T2 line.

Write these 17 (pick the highest internal-link-count from the
existing parameter library):

1. High Calcium + Low PTH (calcium-PTH inverse pattern)
2. Low Sodium + High Urine Sodium (hyponatraemia context pattern)
3. High Potassium + Low eGFR (kidney-electrolyte pattern)
4. High ALP + Low Vitamin D + Low Calcium (bone disease pattern)
5. High Prolactin + Irregular Cycle (hormonal pattern — context note only)
6. Low SHBG + High Fasting Insulin (insulin-androgen link)
7. High Cortisol + High Fasting Glucose + High Blood Pressure (stress-metabolic pattern)
8. Low RBC + Normal MCV + Low Reticulocyte (bone marrow context note)
9. High Eosinophils + High IgE (allergy/parasitic pattern)
10. High Homocysteine + Low B12 + Low Folate (cardiovascular risk pattern)
11. High LDH + High Uric Acid + High Phosphate (cell turnover pattern)
12. Low Albumin + High CRP + Low Total Protein (inflammatory malnutrition pattern)
13. High GGT + Normal ALT/AST (isolated GGT pattern)
14. High Triglycerides + Normal LDL + Low HDL (isolated hypertriglyceridaemia)
15. High TSH + High Prolactin (thyroid-prolactin link)
16. Low Testosterone + High LH (primary vs secondary hypogonadism context)
17. High Anti-dsDNA + High ESR + Low Complement (autoimmune marker cluster — context note, no diagnosis)

**Tests:** POSITIVE: all 17 pages render. T2 GATE: mandatory on all
pattern pages — they sit closest to the T2 line of any content type.
NEGATIVE: no page states a diagnosis.

---

## TASK 7 — Condition pages: 20 → 30

Add 10 new condition pages at `/conditions/[slug]`. Follow the
exact structure of the existing 20 condition pages — read 2-3
existing ones before writing any new ones.

Every condition page must say "this condition is characterised by"
not "you have this condition." T2 gate mandatory.

Conditions to add:
1. Anaemia of Chronic Disease
2. Thalassaemia Trait
3. Vitamin B12 Deficiency
4. Folate Deficiency
5. Hyperuricaemia (Gout)
6. Hyperprolactinaemia
7. Non-alcoholic Fatty Liver Disease (NAFLD/MASLD)
8. Hypothyroidism
9. Hyperthyroidism
10. Osteoporosis / Osteopenia

Each page: MedicalWebPage + FAQPage + speakable schema. Links to
relevant parameter pages and pattern pages. Wired into taxonomy.

**Tests:** POSITIVE: all 10 pages render. T2 GATE: mandatory —
condition pages are the highest-risk content for diagnostic inference.
NEGATIVE: no page uses "you have X" language.

---

## TASK 8 — Combination rules: 80 → 100

Add 20 new rules. Target: 100 total. Each rule links to the
relevant pattern page. All pass T2 checks.

**Rules 81–100:**

81. High Calcium + Low PTH → calcium-PTH inverse: when calcium
    rises and PTH falls simultaneously, this relationship warrants
    clinical context (context note only — do not state a diagnosis)

82. High Homocysteine + Low B12 + Low Folate → cardiovascular
    risk marker cluster: all three together are associated with
    elevated cardiovascular risk in population data (cite PMC)

83. High Eosinophils + raised IgE → allergy or parasitic context:
    the combination of elevated eosinophils and IgE suggests an
    allergic or parasitic process — clinical history determines which

84. Low Sodium + Low Osmolality + High Urine Sodium →
    hyponatraemia with inappropriate urinary sodium retention —
    context note for doctor discussion

85. High Potassium + Low eGFR + Low Bicarbonate → kidney-electrolyte
    triad: impaired kidney function affects both potassium clearance
    and acid-base balance

86. High Prolactin + High TSH → thyroid-prolactin link: subclinical
    or overt hypothyroidism can raise prolactin — thyroid function
    should be interpreted alongside prolactin

87. High GGT + Normal ALT/AST → isolated GGT elevation: GGT can
    rise with alcohol, certain medications, fatty liver, or biliary
    irritation without liver cell damage — context note

88. Low SHBG + High Fasting Insulin + High Triglycerides →
    insulin-SHBG-lipid triad: insulin resistance suppresses SHBG
    and raises triglycerides — all three together suggest metabolic
    insulin resistance

89. Low RBC + Normal MCV + Normal Iron + Normal B12/Folate →
    normocytic anaemia with normal stores: reticulocyte count and
    bone marrow assessment may be the next investigative step —
    context note

90. High LDH + High Uric Acid + High Phosphate → cell turnover
    triad: these three rise together when cells are breaking down
    rapidly — context note, clinical picture determines cause

91. Low Albumin + High CRP + High ESR + Low Total Protein →
    inflammatory malnutrition pattern: inflammation suppresses
    albumin production independently of dietary intake

92. High Anti-dsDNA + High ESR + Low Complement C3/C4 →
    autoimmune activity marker cluster: this combination is
    associated with systemic autoimmune activity — context note,
    diagnosis requires clinical and serological criteria

93. High Cortisol + High Fasting Glucose + High Blood Pressure →
    stress-metabolic triad: chronic stress and cortisol elevation
    are associated with both hyperglycaemia and hypertension in
    population data

94. High ALP + Low Vitamin D + Low Calcium + High PTH →
    bone disease quadruple: all four together suggest significant
    bone mineral metabolism disruption — context note

95. Low Testosterone + High LH + High FSH → primary gonadal
    insufficiency pattern: elevated LH and FSH with low testosterone
    suggests the signal is present but the gland response is reduced —
    context note only, not a diagnosis

96. High Triglycerides + High VLDL + Low HDL + Normal LDL →
    isolated hypertriglyceridaemia pattern: when LDL is normal but
    TG and VLDL are high, the atherogenic risk comes from the
    TG/HDL ratio and particle size

97. Low Ferritin + Low Transferrin Saturation + High TIBC +
    High RDW → confirmed iron deficiency with high RDW: the elevated
    RDW reflects anisocytosis from iron-deficient red cell production

98. High ALT + High GGT + High Ferritin + High Triglycerides →
    metabolic-inflammatory liver cluster: ferritin is an
    inflammatory marker as well as an iron marker — all four
    together suggest metabolic liver inflammation

99. High hsCRP + High Fibrinogen + High ESR → triple inflammatory
    marker elevation: three different inflammatory pathways all
    activated — suggests significant systemic inflammation

100. Low eGFR + High Creatinine + High Cystatin C → dual kidney
     function marker confirmation: both creatinine-based and
     cystatin-C-based kidney estimates agree — context note for
     doctor discussion

**Tests:** POSITIVE: each new rule fires on matching values.
NEGATIVE: none fire on all-normal reports; T2 GATE mandatory on
all 20 rules. CROSS-SURFACE: rules appear correctly in Part B.

---

## TASK 9 — Print layout for parameter pages

The results page has print CSS. Parameter pages do not.

Add `@media print` CSS to all parameter pages so printing or
browser "Save as PDF" produces clean, readable output.

**What to hide in print:**
- Navigation (top nav + sidebar)
- Language selector
- WhatsApp share button
- Language pills row
- "See how it works" links
- Footer nav

**What to show in print:**
- Parameter name and canonical name
- Answer-first block (the core explanation)
- Value bands / BandedScale (rendered as plain text ranges if
  the visual slider doesn't print cleanly)
- FAQ section
- Sources / citations section
- The "Talk to your doctor about" section

**Implementation:** use `@media print` CSS only — do not add a
separate print page route. Use `display:none` for hidden elements.

**Tests:**
- POSITIVE: `page.emulateMedia({ media: 'print' })` hides nav,
  shows answer-first block and FAQs on `/parameters/hemoglobin`
- POSITIVE: no horizontal overflow in print view
- NEGATIVE: screen layout unchanged (no regression to visible page)
- EDGE: very long parameter page — content not cut off mid-section

---

## TASK 10 — Notification opt-in + educational email infrastructure

### What to build

**Part A — Opt-in at signup (default ON)**

Add a single toggle to the signup flow:

```
☑ Send me health education emails
  Tips, seasonal health advice, and insights from medical
  experts. You can unsubscribe anytime from Settings.
```

- Checked (ON) by default — do not make the user opt in actively
- Stored as `notification_email_educational: boolean` on the user
  profile in Supabase
- The field is added to the users table via DDL — write the DDL to
  `NOTES_NOTIFICATION_PREFERENCES.sql` for manual Supabase Studio
  execution. Do not auto-run migrations.
- The signup form must pass `verify:pii` — the preference is stored
  server-side, never in localStorage or any client log

**Part B — Toggle in Settings**

Add a "Notifications" section to the Settings page:

```
NOTIFICATIONS
Email updates
☑ Health education emails
  Seasonal tips, disease awareness, and expert insights.
  These are general — not specific to your reports.
```

The toggle reads and writes `notification_email_educational` from
the user profile. No other notification settings in this session.

**Part C — Email infrastructure**

Set up the educational email sending infrastructure using Resend
(already wired). Do NOT send any actual emails in this task — only
build the sending function and the scheduled trigger.

Create `lib/email/educational-digest.ts`:

```typescript
export async function sendEducationalDigest(
  userId: string,
  content: {
    subject: string;
    headline: string;
    body: string;      // plain text
    bodyHtml: string;  // HTML version
  }
): Promise<void>
```

- Checks `notification_email_educational` before sending — if false,
  silently returns without sending
- Uses Resend with the existing from address
- Logs success/failure to PROJECT_CONTEXT.md format (not to any
  user-readable surface)
- The function is dormant-safe — if Resend is not configured,
  catches the error and logs it without crashing

Create `NOTES_NOTIFICATION_PREFERENCES.sql`:

```sql
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS
  notification_email_educational boolean NOT NULL DEFAULT true;
```

Add a comment: "Default true so all existing users are opted in.
Users can opt out from Settings."

**Part D — Content-cron integration**

The `content-cron.yml` already generates content. Wire a hook so
that when content-cron runs successfully, it can trigger
`sendEducationalDigest` for opted-in users. The content-cron
already determines what content to send — this task just wires the
sending function. If wiring content-cron is complex, create a
`/api/send-educational-digest` admin-only endpoint instead that
can be triggered manually.

**Tests:**
- POSITIVE: signup form shows the notification toggle checked by default
- POSITIVE: toggling off in Settings writes `false` to the profile
- POSITIVE: toggling on writes `true`
- POSITIVE: `sendEducationalDigest` silently returns for opted-out users
- POSITIVE: `NOTES_NOTIFICATION_PREFERENCES.sql` file created
- NEGATIVE: `verify:pii` passes — preference stored server-side only
- NEGATIVE: no email actually sent during tests (mock Resend)
- EDGE: user with no preference set (NULL) → treated as opted-in
  (DEFAULT true handles this at DB level)

---

## TASK 11 — content-cron Sep 14 run: verify and fix

Check whether the content-cron.yml scheduled run on September 14,
2026 at 02:00 UTC ran successfully.

```bash
gh run list --workflow=content-cron.yml --limit=10
```

- If a run is present and succeeded: report its status and whether
  it opened a PR. Note the PR number in PROJECT_CONTEXT.md.
- If a run failed: get the error with `gh run view <id> --log-failed`
  and fix the root cause. The earlier finding was a package-lock
  drift (`npm ci EUSAGE`) — check if this was resolved.
- If no run is present: check whether the schedule definition is
  correct in the workflow file and fix if needed.

**Emit:** `[11/11 DONE] Task 11 — content-cron check — 0 tests — commit <sha>`

---

## FINAL VERIFICATION

1. Full unit suite. Compare against `BASELINE_NIGHT6.md`. Any
   regression — fix it, do not log and move on.
2. `verify:pii`, `verify:content`, `verify:seo` — report all three
   with numbers. Report the new total page count.
3. Full E2E regression: `e2e/full-regression.spec.ts`, both viewports.
4. Write `e2e/night6-regression.spec.ts` covering:
   - `/hi/parameters` accordion renders and expands on click
   - `/ar/parameters` accordion is RTL
   - Results page in Malayalam — triage signal in Malayalam script
   - Meera responds in Bengali when `rmr_lang_pref = 'bn'`
   - Signup form shows notification toggle checked by default
   - Settings page shows notification toggle
   - Print layout on `/parameters/hemoglobin` — nav hidden, content visible
   - Combination rule 82 (Homocysteine + B12 + Folate) fires in Part B
   - Both viewports, free and Pro
5. Run everything once more from clean. Report final numbers.
6. Update PROJECT_CONTEXT.md: dated entry covering all 11 tasks,
   combination rule count (100), page counts, the notification
   preference DDL note, and baseline-vs-final comparison.
7. Open a PR to `develop`. Report PR URL, CI status, test delta.
   **DO NOT MERGE.**

---

## RISK POINTS — REVIEW BEFORE MERGING

- **Task 3 (PDF fonts):** Telugu, Tamil, Kannada fonts must render
  correctly in the Cloudflare Worker environment — this can only be
  confirmed after deploy. Flag for post-deploy smoke test.
- **Task 5 (Arabic results RTL):** confirm RTL direction switching
  works in the existing i18n system. Screenshot the Arabic results
  page specifically.
- **Task 8 (rule 92 autoimmune):** this rule sits closest to the T2
  line of all 20 new rules. Read every sentence before merging.
  No rule may imply a diagnosis.
- **Task 10 (notification default ON):** confirm `verify:pii` passes.
  The preference must never appear in any client log, localStorage,
  or URL parameter. Server-side only.
- **Task 11 (content-cron):** if the cron opened a PR, do not merge
  it automatically — flag it for manual review.
- **NOTES_NOTIFICATION_PREFERENCES.sql:** must be executed manually
  in Supabase Studio before the notification feature activates. Note
  this clearly in the PR description.
