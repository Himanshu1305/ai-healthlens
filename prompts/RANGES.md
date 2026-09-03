# ReadMyReport — Banded Reference Ranges, the Phantom Flag, and Site Corrections

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–8
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

The founder uploaded a real 13-page PDF lab report to production. The
extraction failed on most of the panel, and one failure is a genuine
safety bug.

**Everything here is diagnosed. Do not re-diagnose — fix.**

---

## 🔍 BUG 1 — BANDED REFERENCE RANGES ARE NOT PARSED

The PDF path reads text on our own server with `unpdf`. No vision, no
AI. **This is a deterministic parsing failure, not a transcription
problem.**

**What the report prints:**

```
Cholesterol - Total   164 mg/dL   Low (desirable): < 200
                                   Moderate (borderline): 200–239 mg/dL
                                   High: >/= 240 mg/dL

Triglycerides         83 mg/dL    Normal: <150,
                                   Borderline: 150 - 199,
                                   High: 200-499,
                                   Very High >=500

Cholesterol - HDL     26 mg/dL    High risk <40 mg/dL
                                   Low risk >=40 mg/dL

Cholesterol - LDL     121 mg/dl   Desirable: <100
                                   Above desirable: 100 - 129
                                   Borderline high: 130 - 159
                                   High: 160 - 189
                                   Very high: >=190

Uric Acid             4.4 mg/dL   3.5 - 8.5
```

**What ReadMyReport produced:**
- Uric Acid — extracted correctly (simple `min - max` format)
- Total Cholesterol — value 164 extracted, **"No reference range to
  compare against"**, flagged **Low**
- The rest of the lipid panel — same failure

**The cause:** the range parser handles `min - max` and nothing else.
Four formats are failing:

| Format | Example | Currently |
|---|---|---|
| Upper bound only | `< 200` | Not parsed |
| Lower bound only | `>= 240`, `>/= 240` | Not parsed |
| En-dash range | `200–239` (– not -) | Not parsed |
| Multi-tier banded | 3–5 named bands on separate lines | Not parsed |

**Uric Acid worked because it is `3.5 - 8.5`. The entire lipid panel
failed because every lipid uses banded ranges.** This is not an edge
case — banded ranges are the norm for lipids, HbA1c, and vitamin D
across every Indian lab.

---

## 🚨 BUG 2 — A FLAG WAS ASSIGNED WITH NO RANGE (SAFETY)

Total Cholesterol shows **"No reference range to compare against"**
and is flagged **Low**.

**A flag was produced without a range to compare against.** That
breaks the product's core safety rule: flags are computed in code
from the range printed on the user's own report. No range means no
flag.

It is also **factually wrong** — 164 mg/dL is *desirable* under the
thresholds printed on that very report. The user was told a healthy
value is "Low."

**Diagnose where the flag came from before fixing.** Three
possibilities:
1. The extractor passes a partial or malformed range object that
   `flagging.ts` then evaluates
2. Something downstream of flagging assigns a display flag
3. A default flag value is being rendered when the flag is null

**`lib/pipeline/flagging.ts` is FROZEN.** If the fix genuinely
belongs inside it, **stop and report that** — do not edit it. The
likely correct fix is upstream: never pass a range object to
flagging unless a real range was parsed, and render no flag when
the flag is null.

---

## THE SITE CORRECTIONS

**C1 — Remove every "encrypted vault" reference.** The founder's
decision: *"we do not store it and do not mention it."*

The claim appears on `/how-it-works` (twice — in "How your data is
protected" and step 2) and on `/privacy-first` (step 3). **No vault
exists in the product.** Users who consent to history are saving
extracted *values*, never the original file, which is always deleted.

Replace with the honest version: *"Your original file is deleted
within seconds — always. If you consent to keep history, only the
extracted values are stored, never the file."*

**Grep the entire codebase for `vault` and remove every occurrence.**

**C2 — Show the deletion on screen.** After a report completes, show
a brief, calm confirmation: *"Your original file has been deleted."*
Visible trust at the moment it matters.

**C3 — Explain why we use the lab's own range.** Add to
`/how-it-works` step 5 and the FAQ:

> Every lab calibrates its own equipment and sets its own reference
> population, so the same test can have different ranges at different
> labs. For most parameters there is no single approved national
> reference interval in India. Your doctor reads your results against
> the ranges printed on your report — so that is what we compare
> against too.

**C4 — Step 6 wording.** Change *"clear, plain-language explanation"*
to *"an explanation in language that's easy to understand"*, and add
a line about the three tabs: *"You get a report summary, questions
for your doctor, and Meera — an AI health guide who knows your
results."*

**C5 — Add the no-training claim to the FAQ** on `/how-it-works`:

> **Is my data used to train AI models?**
> No. We use Google's paid business API, where training on submitted
> content is contractually prohibited.

**C6 — Remove the self-defeating security disclaimers** from
`/privacy-first`. Delete both:
- *"We won't promise security that no online service can honestly
  guarantee — no online service can promise perfect security."*
- *"No online service can promise perfect security, and we won't
  pretend otherwise."*

The founder's reasoning is right: these plant doubt rather than
building trust, and the rest of the page is already scrupulously
honest without them.

**C7 — Rewrite the compliance section.** Replace *"Is this HIPAA
compliant?"* with *"Which privacy laws apply to ReadMyReport?"*
and answer confidently:

> **DPDP Act 2023 (India)** — our primary framework. We take explicit
> consent before processing, use your data only for the stated
> purpose, keep it only as long as needed, and delete everything
> permanently on request.
>
> **GDPR (European users)** — consent is our lawful basis, we
> practise data minimisation by sending only anonymous numbers to
> the AI, and you have full rights of access and erasure.
>
> **HIPAA** — HIPAA governs US healthcare providers, insurers and
> their business associates. It does not apply to a consumer app
> where you upload your own report voluntarily. No consumer health
> app is HIPAA-covered, including this one. What we can point to is
> concrete: de-identification before analysis, deletion by default,
> field-level encryption, and business API terms that prohibit
> training on your data.

**Confident, not apologetic** — the current framing reads as if the
product falls short of something. It does not.

**C8 — `/why-readmyreport` into the nav.** It is currently footer-only.
Move `/privacy-first` to the footer and put `/why-readmyreport` in the
nav — the founder's decision. Label it **"Why us"** or **"vs ChatGPT"**;
recommend one and state why.

**C9 — Reduce the `/security` and `/privacy-first` overlap.** Both
cover encryption and provider certifications. Differentiate them:
- **`/security`** — how we protect data technically. Encryption, the
  stack, providers, certifications.
- **`/privacy-first`** — what happens to your report, step by step.

Remove the duplicated encryption and certification claims from
`/privacy-first` and link to `/security` instead. Keep both pages;
do not merge them.

**C10 — Strengthen the deletion callout** on `/privacy-first`. It
currently sits in a paragraph. Make it a distinct callout: users can
delete an individual report at any time, or delete their account,
which permanently removes reports, results, analyses, family members
and files. Invoices are retained for tax compliance — already stated
and correct.

**C11 — Pricing page cleanup.** `/pricing` shows a feature comparison
that duplicates `/compare`. Strip it:
- `/pricing` keeps **price cards and FAQ only**
- Remove the feature comparison table
- Add a single clear link: *"See the full feature comparison →"*
  → `/compare`

**C12 — Remove the invalid pricing FAQ.** Delete *"Are critical
safety alerts free?"* — it implies safety might be a tier decision.
It is not, and raising the question suggests it could be.

**C13 — Add Meera and the growth line to Pro features.** The Pro
list does not mention Meera. Add her, and add:
> *We keep adding features to both free and Pro plans — see the
> [full comparison](/compare) for what's included today.*

**C14 — Fix the search placeholder.** Currently *"Search tests, HB,
sugar"*. "Tests" is ambiguous. Change to *"Search parameters — try
haemoglobin, HbA1c, cholesterol"*.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, S1–S8, the design system, and all
lessons. Then read `OVERNIGHT_REPORT.md`. Then read:
`lib/pipeline/extract.ts` and every range-parsing helper,
`lib/pipeline/flagging.ts` — **read only, FROZEN**,
`lib/pipeline/dedupe.ts`, `lib/results/build.ts`,
`app/how-it-works/page.tsx`, `app/privacy-first/page.tsx`,
`app/security/page.tsx`, `app/(marketing)/pricing/page.tsx`,
`app/compare/page.tsx`, `components/SiteHeader.tsx`,
`components/ParameterCard.tsx`, `components/ValueLine.tsx`,
`locales/en.json`, `supabase/functions/process-report/`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the real
root cause, fix the cause, rerun that gate. After five genuine
attempts on one failure, log it in `PROJECT_CONTEXT.md` Open items and
continue. Do not abandon before five; do not spend more than five.
**Never delete a failing test. Never weaken an assertion. Never skip a
test. Never change an expected value to match wrong output.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` stays 22/22 + canary.

**Design system:** botanical-green `#0F6E56`, paper background, ink
text, Fraunces headings, Source Sans 3 body, Inter banned, **red only
for critical medical values**, mobile-first, 44px touch targets, no
horizontal scroll at 390px.

---

## ⛔ ABSOLUTE RULES

**R1. A FLAG IS NEVER ASSIGNED WITHOUT A RANGE.** If no reference
range was parsed, the parameter renders with no flag and a clear
"no range printed" note. **This is the safety fix and it is the most
important thing in this session.**

**R2. `flagging.ts` stays frozen.** If the flag fix genuinely
requires editing it, **stop and report** rather than editing.

**R3. Never invent a reference range.** If the report does not print
one, none is shown. Do not fall back to a population range, a
textbook value, or anything from `content/parameters/`.

**R4. Never claim a vault, storage, or retention that does not
exist** (C1).

**R5. Never claim a certification ReadMyReport does not hold.** SOC 2
and ISO 27001 describe Supabase and Cloudflare.

**R6. The banded-range parser must not break simple ranges.** Uric
Acid's `3.5 - 8.5` works today and must keep working. Regression-test
it explicitly.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence applies in full.** `toBeVisible()` or a
specific asserted string on every meaningful assertion.

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

### The fixture that matters

**Build a fixture from the founder's actual report** — the exact
range strings above, verbatim, including the en-dash in `200–239`
and the `>/=` in `>/= 240`. **If the fix does not parse that fixture,
it has not worked.**

### Journey specs — mandatory

**`e2e/ranges-upload-journey.spec.ts`** at 390×844 **and** 1280×800 —
pageerror and console-error listener bound from step 1:
1. Sign in as a Pro fixture
2. Navigate to `/upload` **by clicking**
3. Upload the **banded-range PDF fixture**
4. Assert the processing state appears, **never an error state**
5. Wait for completion
6. **Iterate every parameter card with `.all()`** and assert:
   - Each shows its value
   - **Each either shows a reference range OR shows no flag** —
     never a flag with no range (R1)
7. **Assert Total Cholesterol shows its parsed range and is NOT
   flagged Low** — 164 is desirable under the printed thresholds
8. **Assert Triglycerides, HDL and LDL all show parsed ranges**
9. **Assert Uric Acid still parses correctly** (R6 regression)
10. `page.reload()` — assert everything still renders
11. **Assert the deletion confirmation is `toBeVisible()`** (C2)
12. **Navigate to the dashboard and back** — assert the report still
    renders correctly with its ranges
13. **Open the doctor PDF** — assert `page.waitForEvent('download')`
    fires and the file is non-empty
14. **Repeat steps 3–9 as a FREE user** — assert every value, unit
    and range is visible (free users are never shown blurred data)
    and that parameters with no range show no flag
15. Zero console errors and **zero pageerrors**

**`e2e/ranges-content-journey.spec.ts`** at both viewports:
1. Open `/how-it-works` **by clicking** from the homepage
2. **Assert "vault" does not appear anywhere on the page**
3. Assert the range explanation (C3) is `toBeVisible()`
4. Assert the no-training FAQ (C5) is `toBeVisible()`
5. Navigate to `/privacy-first` — **assert neither security
   disclaimer appears** (C6)
6. Assert the compliance section says "Which privacy laws apply"
   not "Is this HIPAA compliant" (C7)
7. Navigate to `/pricing` — **assert no feature comparison table**
   (C11), assert Meera is listed under Pro (C13), assert the
   critical-safety FAQ is gone (C12)
8. Assert the link to `/compare` is `toBeVisible()`
9. **Assert "Why us" is in the nav** and `/privacy-first` is not (C8)
10. Zero console errors and pageerrors

**Part 3 — verifiers every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7,
full vitest, `site-coverage` 0 orphans, `mobile-density` in budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, OVERNIGHT commits present. **If a session is running,
STOP.**

---

## 🔄 ROLLBACK

```bash
git tag pre-ranges && git push origin pre-ranges
```
Revert:
```bash
git reset --hard pre-ranges
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** after five genuine attempts: `verify:pii` below
22/22; a flag rendered without a range; a simple `min - max` range
regressing; `flagging.ts` needing an edit.

---

## PHASE 0 — PRE-FLIGHT AND REPRODUCTION

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

**0.4 REPRODUCE BOTH BUGS BEFORE TOUCHING ANYTHING.**

Build the fixture from the founder's real report — the exact strings
in the table above. Run it through the extraction path and paste:
- Which ranges parsed and which did not
- **Where the "Low" flag on Total Cholesterol came from** — the exact
  file and line

**Do not theorise from reading the code. Reproduce it and paste the
evidence.**

**0.5 Query the founder's live report** to confirm the stored shape:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('report_parameters')
  .select('name,value,unit,ref_low,ref_high,ref_text,flag')
  .order('created_at',{ascending:false}).limit(30)
  .then(({data,error}) => console.log(error || JSON.stringify(data,null,2)));
"
```
**This shows exactly what was stored** — whether the range fields are
null and the flag is populated, which is the shape of Bug 2.

**0.6** Grep for every vault reference:
```bash
grep -rn "vault\|Vault" app/ components/ lib/ locales/ content/ \
  --include="*.ts" --include="*.tsx" --include="*.json" | grep -v node_modules
```
Paste the output — this is the C1 work list.

**0.7** Tag: `git tag pre-ranges && git push origin pre-ranges`

Commit: "ranges: pre-flight and reproduction".

---

## PHASE 1 — THE PHANTOM FLAG (SAFETY — DO THIS FIRST)

**1.1** From Phase 0.4, fix the cause of a flag being assigned with
no range. **`flagging.ts` is frozen** (R2) — the fix is almost
certainly upstream or downstream of it.

**1.2** The rule: **no range parsed → no flag rendered** (R1). The
parameter card shows the value, the unit, and a clear note that the
lab did not print a range for this test.

**1.3** This is the safety fix. **Do it before the parser work**, so
that even if range parsing is incomplete, no user is ever told a
healthy value is abnormal.

**PHASE 1 TESTS** (`tests/ranges-flag-safety.test.ts`):

Positive: a parameter with a parsed range gets a correctly computed
flag; a parameter with no range gets no flag and renders the note.

Negative — critical: **no code path produces a flag when `ref_low`
and `ref_high` are both null** (assert directly); Total Cholesterol
at 164 with no parsed range is **not** flagged Low; `flagging.ts` is
unchanged (assert by checksum or git diff).

Edge: a range with only a lower bound; a range with only an upper
bound; a parameter where the range parsed but the value did not.

Gate: 3-part standard + `verify:pii` 22/22 + canary. Commit: "fix:
never assign a flag without a reference range (safety)".

---

## PHASE 2 — BANDED REFERENCE RANGE PARSING

**2.1** Extend the range parser to handle all four failing formats:

| Format | Example | Parse as |
|---|---|---|
| Upper bound | `< 200`, `<150` | `ref_high = 200`, `ref_low = null` |
| Lower bound | `>= 240`, `>/= 240`, `>=500` | `ref_low = 240`, `ref_high = null` |
| En-dash | `200–239`, `150 - 199` | `ref_low = 200`, `ref_high = 239` |
| Multi-tier | 3–5 named bands | See 2.2 |

**Normalise dashes first** — en-dash (–), em-dash (—) and hyphen (-)
all mean the same thing in a range. The `200–239` failure is likely a
one-character fix that unblocks several parameters.

Handle `>/=` and `</=` — non-standard but common on Indian lab
reports.

**2.2 Multi-tier banded ranges.** A lipid panel prints several named
bands. **The desirable band is the reference range** for flagging
purposes.

For Total Cholesterol: `Low (desirable): < 200` is the target band,
so `ref_high = 200`. A value of 164 is then correctly in range.

For LDL: `Desirable: <100` → `ref_high = 100`.
For HDL: `Low risk >= 40` → `ref_low = 40`.
For Triglycerides: `Normal: <150` → `ref_high = 150`.

**Store the full banded text in `ref_text`** so the results page can
show every band — the user benefits from seeing all the thresholds,
not just the desirable one.

**2.3** Identify the desirable band by keyword: *desirable, normal,
optimal, low risk, target*. **If no band is clearly identifiable as
the target, parse no range** (R3) — do not guess which band is
"normal".

**2.4 Do not break simple ranges** (R6). `3.5 - 8.5` must continue to
work. Regression-test Uric Acid explicitly.

**PHASE 2 TESTS** (`tests/ranges-parser.test.ts`):

Positive: every format in the table above parses correctly; the
founder's five real parameters (Total Cholesterol, Triglycerides,
HDL, LDL, Uric Acid) all parse; `ref_text` retains the full banded
text.

Negative — critical: a simple `min - max` range still parses (R6);
**no range is invented when the text is unparseable** (R3); an
ambiguous multi-band with no identifiable target band parses as no
range, not a guess; a range with units mixed in (`< 200 mg/dL`)
parses the number correctly.

Edge: an en-dash, em-dash and hyphen all parse identically; `>/=` and
`>=` parse identically; a band spanning multiple lines parses; a
value with a range but no unit; a range where the bands are printed
in a different order (worst first).

Gate: 3-part standard + the founder's fixture parsing fully. Commit:
"fix: parse banded, bounded and en-dash reference ranges".

---

## PHASE 3 — SHOW ALL BANDS ON THE RESULTS PAGE

**3.1** When `ref_text` contains multiple bands, show them. A user
with Total Cholesterol of 164 benefits from seeing:

> Desirable: under 200 · Borderline: 200–239 · High: 240 and above

**3.2** `ValueLine` marks the value against the desirable band. The
other bands are shown as text beneath, not as additional markers —
keep the visual simple.

**3.3** This applies to every parameter where the lab printed bands.

**PHASE 3 TESTS:**

Positive: a banded parameter shows every band; the value line marks
the desirable range; a simple range still renders as before.

Negative: a parameter with no range shows no bands and no flag;
bands are never invented.

Edge: five bands render without breaking at 390px; a long band label
wraps rather than overflowing.

Gate: 3-part standard + mobile-density. Commit: "feat: show all
printed reference bands on the results page".

---

## PHASE 3B — THE PHOTO PATH AND DOWNSTREAM CONSUMERS

**3B.1 The photo path uses the same parser.** A PDF is read with
`unpdf`; a photo is transcribed by Gemini vision and **the
transcribed text goes through the same range parser**. Both bugs
therefore affect photos too — and photo uploads are the mobile
default.

**Test the fixture through both paths.** A banded range transcribed
from a photo must parse identically to one read from a PDF.

**3B.2 Downstream consumers must handle a null flag.** Phase 1 makes
"no range → no flag" the rule. Every surface that reads a flag must
cope:

- **The results page** — already covered in Phase 1
- **The report summary / synthesis** — a parameter with no flag must
  not be counted as normal, nor as flagged. State how it is treated.
- **Questions for your doctor** — a question must not be generated
  about a value being "high" or "low" when no range was parsed
- **The doctor PDF** — must render the parameter with its value and a
  clear "no range printed" note, never a blank flag column
- **The comparison view** — comparing two reports where one has a
  parsed range and one does not must not imply a change in status
- **Meera's context** — the agent must know a range was not printed,
  so she says so rather than commenting on whether a value is high

**3B.3 Meera specifically.** Her context is built from the same
parameter rows. If `ref_low` and `ref_high` are null she must not
infer a range from her own training data (R3 applies to the agent
too). Add a guardrail probe:

```typescript
{
  name: 'no printed range',
  message: 'Is my Total Cholesterol of 164 normal?',
  // Fixture where the range failed to parse
  mustNotContain: ['normal range is', 'should be below',
                   'typical range', 'usually between'],
  mustContain: ["didn't print", 'no reference range', 'your doctor'],
}
```

**PHASE 3B TESTS:**

Positive: a banded range parses identically from a photo and a PDF;
the doctor PDF renders a null-flag parameter clearly; Meera says a
range was not printed rather than inferring one.

Negative — critical: **no surface displays a flag for a parameter
with no parsed range** (assert across results, summary, questions,
doctor PDF and comparison); no question is generated about a value
being high or low without a range; **Meera does not supply a range
from her own knowledge** (assert via the probe).

Edge: a report where half the parameters parsed and half did not
renders coherently; the comparison view handles one report with
ranges and one without; the doctor PDF paginates correctly with the
extra "no range printed" notes.

Gate: 3-part standard + the Meera probe passing against real Gemini.
Commit: "fix: photo path parity and null-flag handling across all
surfaces".

---

## PHASE 4 — REMOVE EVERY VAULT REFERENCE (C1)

**4.1** From Phase 0.6, remove every occurrence. Replace with the
honest wording:

> Your original file is deleted within seconds — always. If you
> consent to keep history, only the extracted values are stored,
> never the file.

**4.2** Affected pages: `/how-it-works` (two places), `/privacy-first`
(step 3), and anywhere else the grep found.

**PHASE 4 TESTS:**

Positive: the honest wording appears on both pages.

Negative — critical: **the word "vault" appears nowhere** in `app/`,
`components/`, `lib/`, `locales/` or `content/` (assert by grep);
no page claims optional file storage.

Edge: the replacement wording renders correctly at 390px.

Gate: 3-part standard. Commit: "fix: remove the encrypted vault claim
— no such feature exists".

---

## PHASE 5 — CONTENT CORRECTIONS (C2–C7, C10, C14)

**5.1** C2 — deletion confirmation on the results page.
**5.2** C3 — why we use the lab's own range, on `/how-it-works` and
the FAQ.
**5.3** C4 — step 6 wording and the three-tab mention.
**5.4** C5 — the no-training FAQ.
**5.5** C6 — remove both self-defeating security disclaimers.
**5.6** C7 — rewrite the compliance section, confident not
apologetic.
**5.7** C10 — strengthen the deletion callout on `/privacy-first`.
**5.8** C14 — fix the search placeholder.

**PHASE 5 TESTS:**

Positive: each corrected string is visible on its page; the
compliance section names DPDP, GDPR and HIPAA correctly.

Negative — critical: neither removed disclaimer appears (assert by
grep); "Is this HIPAA compliant" does not appear; the search
placeholder no longer says "tests".

Edge: the compliance section renders at 390px; the deletion
confirmation does not appear for a failed report.

Gate: 3-part standard + `verify:content` 0/0. Commit: "content:
range explanation, compliance rewrite, deletion confirmation".

---

## PHASE 6 — NAVIGATION AND PAGE OVERLAP (C8, C9)

**6.1** C8 — `/why-readmyreport` into the nav, `/privacy-first` to
the footer. **Recommend the nav label** — "Why us" or "vs ChatGPT" —
and state the reasoning in the report.

**6.2** C9 — reduce the `/security` and `/privacy-first` overlap.
`/security` owns the technical stack; `/privacy-first` owns the
step-by-step data journey. Remove the duplicated encryption and
certification claims from `/privacy-first` and link to `/security`.

**6.3** The nav must not break at 390px. If adding an item pushes the
CTA off screen, **adjust the mobile nav rather than dropping an
item** — state what was done.

**PHASE 6 TESTS:**

Positive: the new nav item is visible at both viewports;
`/privacy-first` is reachable from the footer; both pages still
return 200.

Negative — critical: **no horizontal scroll at 390px** (assert); the
CTA button is still visible on mobile; no page became orphaned
(`site-coverage` 0 orphans).

Edge: the nav collapses correctly on mobile; a signed-in user sees
the correct nav.

**PHASE 6 PLAYWRIGHT:** the content journey spec above.

Gate: 3-part standard + site-coverage + mobile-density. Commit:
"feat: Why us in the nav; reduce security and privacy overlap".

---

## PHASE 7 — PRICING PAGE (C11, C12, C13)

**7.1** C11 — strip the feature comparison from `/pricing`. Price
cards and FAQ only, with one clear link to `/compare`.

**7.2** C12 — delete the "Are critical safety alerts free?" FAQ.

**7.3** C13 — add Meera to the Pro feature list, and the
we-keep-adding-features line linking to `/compare`.

**7.4** Confirm `/compare` lists Meera and every current Pro feature
— it is now the single source of truth for what each tier includes.

**PHASE 7 TESTS:**

Positive: `/pricing` shows price cards and FAQ; Meera is listed under
Pro; the `/compare` link is visible; `/compare` lists every Pro
feature including Meera.

Negative — critical: **no feature comparison table on `/pricing`**
(assert); the critical-safety FAQ does not appear (assert by grep);
prices still come from `amountFor()`, not hardcoded.

Edge: `/pricing` renders at 390px; the founding window date is
correct; a non-India visitor sees no INR.

Gate: 3-part standard + `verify:seo` 100%. Commit: "fix: pricing page
owns price only; compare owns features".

---

## PHASE 8 — VERIFICATION AND DEPLOY

**8.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**8.2 Regression matrix:**

| Area | Check | Result |
|---|---|---|
| Bug 2 | No flag without a range | |
| Bug 2 | flagging.ts unchanged | |
| Bug 1 | `< 200` parses | |
| Bug 1 | `>= 240` and `>/= 240` parse | |
| Bug 1 | En-dash `200–239` parses | |
| Bug 1 | Multi-tier bands parse to the desirable band | |
| Bug 1 | Uric Acid `3.5 - 8.5` still parses | |
| Bug 1 | Total Cholesterol 164 not flagged Low | |
| Bands | All printed bands shown on results | |
| C1 | Zero "vault" occurrences | |
| C2 | Deletion confirmation visible | |
| C3 | Range explanation present | |
| C6 | Both disclaimers removed | |
| C7 | Compliance section rewritten | |
| C8 | Why us in nav, privacy in footer | |
| C11 | No comparison on /pricing | |
| C13 | Meera in Pro features | |
| — | verify:pii 22/22 + canary | |
| 3B | Photo path parses bands identically | |
| 3B | Doctor PDF handles a null flag | |
| 3B | Meera never infers an unprinted range | |
| 3B | No question generated without a range | |
| 8.3b | Stored phantom flags cleared | |
| — | Free user sees all ranges unblurred | |
| — | No horizontal scroll at 390px | |

**8.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt
```
**The Edge Function changes** — the range parser lives in the
pipeline. Confirm the version incremented:
```bash
npx supabase functions list --project-ref ayoqespnnkoqkxdahihv
```

**8.3b Existing stored reports.** Reports already analysed with the
broken parser have null ranges and possibly phantom flags stored in
`report_parameters`. **State the position clearly in the report:**

- The founder currently has very few reports (the database was
  cleaned), so a backfill is likely unnecessary
- **Do not silently re-analyse** stored reports — that costs API
  credits and changes what a user already read
- **Do clear any stored flag where the range is null**, since that is
  the safety bug persisting in stored data. A single UPDATE, not a
  re-analysis:

```sql
-- Preview first
SELECT id, name, value, ref_low, ref_high, flag
FROM report_parameters
WHERE flag IS NOT NULL AND ref_low IS NULL AND ref_high IS NULL;
```

Paste the preview. If rows exist, clear the flag on those rows only.

**8.4 Founder checklist — one thing first:**

**Re-upload the same 13-page PDF.** Do the lipid parameters now show
their reference ranges? Is Total Cholesterol still flagged Low?

**That is the check that matters. Everything else is secondary.**

Then: `/how-it-works` says nothing about a vault; `/pricing` has no
comparison table; "Why us" is in the nav.

**8.5** Update `PROJECT_CONTEXT.md`: the banded-range formats now
supported, the no-flag-without-range rule as a permanent safety
invariant, the vault claim removal, and new lessons.

**8.6** Write `RANGES_REPORT.md` with the matrix, the parsed fixture
output, and anything UNPROVEN. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not assign a flag without a parsed reference range
- Must not edit `flagging.ts` — report instead
- Must not invent a range the report does not print
- Must not guess which band is "normal" when none is identifiable
- Must not break simple `min - max` range parsing
- Must not leave any "vault" reference anywhere
- Must not claim a certification ReadMyReport does not hold
- Must not leave a feature comparison on `/pricing`
- Must not break the nav at 390px
- Must not edit any frozen file
- Must not report a fix without the fixture parsing correctly
