# ReadMyReport — Camera Uploads: Gemini Vision, Patient Name, Third-Party Consent

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–8
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

**The upload form accepts images that the pipeline cannot read.**

`components/UploadForm.tsx` line 140 accepts `.pdf, image/jpeg,
image/png`. Line 148 is a camera input accepting `image/*`. The
upload page invites the user to photograph their report.

The pipeline uses `unpdf`, which extracts **embedded text from PDFs**.
A photograph has no text layer. Extraction returns nothing and the
report fails.

This matters more than it looks. In India, photographing a printed
report is the default behaviour — many people have the paper the lab
handed them and no PDF at all. The product currently offers a camera
button that silently fails.

Confirmed by grep: zero matches for `image/` in
`supabase/functions/process-report/pipeline.bundle.js`.

---

## WHAT THIS SESSION BUILDS

| # | Item |
|---|---|
| 1 | Gemini vision extraction for images, with PII stripped before analysis |
| 2 | Patient name extracted from images **and** PDFs, stored encrypted |
| 3 | Patient name displayed on results and the doctor PDF, never sent to the AI for analysis |
| 4 | Original image deleted immediately after extraction |
| 5 | Third-party upload consent with two checkboxes and a typed signature |
| 6 | Deletion consent — confirmation, plus authority attestation for someone else's data |
| 7 | `/privacy-first` updated to describe the image path honestly |

---

## 🔒 THE PRIVACY ARCHITECTURE — THE CENTRAL CONSTRAINT

The naive implementation sends the photograph to Gemini and asks it to
explain the results. **That would send the patient's name, contact
number and doctor's name to the AI, breaking the guarantee the whole
product rests on.**

The founder was explicit: *"Privacy must be followed. Add a step to
strip PII and then analyse. Privacy is our main moat that I want to
build on."*

**The required sequence for an image upload — two Gemini calls, with
PII stripping between them:**

```
1.  Download the image from Supabase Storage
2.  CALL 1 — Gemini vision, EXTRACTION ONLY
      Prompt asks for the table rows as structured data:
      parameter name, value, unit, printed reference range.
      Plus report_date, lab_name and patient_name as separate fields.
      NO interpretation. NO analysis. NO commentary.
3.  Delete the original image from Storage immediately
4.  Parse the extracted rows into CandidateRows
5.  Canonicalise against the parameter dictionary
6.  Compute flags IN CODE via the frozen flagging.ts
7.  Store patient_name ENCRYPTED via lib/crypto/fields.ts
8.  Build the AI payload via the frozen pii-strip.ts allowlist —
      age band, sex, allowlisted conditions, and
      {canonicalName, value, unit, refLow, refHigh, flag} only
9.  CALL 2 — Gemini analysis, on the sanitised payload only
10. Validate, store, complete
```

**After step 4 the image path and the PDF path converge.** Everything
downstream is identical.

**Gemini receives in call 1:** the image, which contains PII.
**Gemini receives in call 2:** anonymous numbers only.
**The analysis never sees a name.**

### The honest disclosure this requires

`/privacy-first` currently says text is extracted on our own servers
with no third party involved. **That remains true for PDFs and becomes
false for images.** The page must state both paths accurately:

- **PDF:** text extracted on our own servers. No third party sees the
  document.
- **Photograph:** the image is sent to Google's Gemini under business
  API terms that prohibit training, **solely to read the numbers off
  the page**. It is deleted immediately afterwards. Identifying
  details are removed before any analysis happens.

Still a strong position — stronger than any competitor. But it is a
two-part claim now, and the page must say both parts. **Do not paper
over the difference.**

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, the plain-language standard S1–S8, and
every numbered lesson. Then read:
`components/UploadForm.tsx`, `app/(app)/upload/page.tsx`,
`app/api/reports/route.ts`,
`supabase/functions/process-report/index.ts`,
`scripts/build-edge-function.mjs`,
`supabase/functions/_shared/pdf-text.ts`,
`supabase/functions/_shared/report-meta.ts`,
`supabase/functions/_shared/pii-strip.ts` (READ ONLY — frozen),
`lib/crypto/fields.ts`, `lib/pipeline/extract.ts`,
`lib/pipeline/canonicalize.ts`, `lib/pipeline/dedupe.ts`,
`prompts/analysis-v3.ts`, `lib/ai/validate.ts`,
`app/(app)/results/[id]/page.tsx`,
`app/api/reports/[id]/doctor-summary/route.ts`,
`app/consent/page.tsx`, `app/(app)/family/page.tsx`,
`app/(app)/settings/page.tsx`, `app/privacy-first/page.tsx`,
`supabase/migrations/` (list only), `lib/types.ts`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause (not the symptom), fix the cause,
rerun that gate. Repeat until green. After five genuine attempts on
one failure, log it precisely in `PROJECT_CONTEXT.md` Open items
(file, test name, exact error, what was tried, why it could not be
fixed) and continue. **Never delete a failing test. Never weaken an
assertion. Never skip a test. Never change an expected value to match
wrong output. Never comment out a check to make a build pass.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
This session **calls** `pii-strip.ts` from the image path; it must not
modify it. The frozen-parity test must still pass.
`verify:pii` must stay 22/22 + canary.

**Add NEW migrations only** — never edit an applied one.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, status = colour + icon + text,
**red ONLY for critical medical values**, mobile-first, 44px touch
targets, no horizontal scroll at 390px.

**Plain-language standard S1–S8** applies to every user-facing string,
including consent copy and error messages.

---

## ⛔ TRUTH AND SAFETY RULES (absolute)

**T1. THE ANALYSIS NEVER SEES A NAME.** The frozen allowlist builds
the payload from scratch. The patient name is stored, displayed to the
user, and excluded from the AI analysis payload. Assert this with a
test that inspects the outbound request body.

**T2. THE AI NEVER DECIDES A FLAG.** Gemini vision extracts values and
ranges. `flagging.ts` computes the flag in code from the printed
range. Vision output is never trusted to say a value is high or low.

**T3. NEVER CLAIM DATA DOES NOT GO TO THE INTERNET.** Banned strings
unchanged. The image path makes honest disclosure more important, not
less.

**T4. THE IMAGE IS DELETED IMMEDIATELY** after extraction, exactly as
PDFs are. No exception because it is an image.

**T5. NO INVENTED VALUES.** Gemini vision must be instructed to
transcribe, not interpret. If a value is unreadable, it reports it as
unreadable rather than guessing. A hallucinated lab value on a health
report is the worst failure this product can produce.

**T6. CONSENT IS NOT A CHECKBOX TO RUSH PAST.** The third-party
attestation exists to make the user pause and think. Copy must be
plain, the checkboxes separate, and nothing pre-ticked.

**T7.** No medication names, no doses, no diagnosis language anywhere.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | Edge Function pipeline | New image branch | PDF path must not regress |
| 2 | `verify:pii` | New path calls the allowlist | Must stay 22/22 |
| 3 | Frozen parity test | `_shared` copies | Must stay byte-identical |
| 4 | `reports` table | New `patient_name` column | Encrypted, migration additive |
| 5 | Results page | Displays the name | Must not appear in any AI payload |
| 6 | Doctor-visit PDF | Displays the name | Same |
| 7 | Comparison view | Multiple people's reports | Names must distinguish them |
| 8 | `user_consents` | New consent purposes | Existing consents unaffected |
| 9 | Family page | Attestation on add/upload | Existing members unaffected |
| 10 | Settings / deletion | New confirmation + attestation | Must not break existing cascade |
| 11 | `/privacy-first` | Two-path disclosure | Banned absolutes still enforced |
| 12 | Upload gate | Image counts toward the free limit | Same as a PDF |
| 13 | Gemini cost | Vision call adds tokens | Report the delta |
| 14 | `scripts/build-edge-function.mjs` | Bundle grows | Deploy must still work |
| 15 | `usage_events` | Image reports metered | No duplicate rows |
| 16 | `audit_log` | Consent actions recorded | One entry per action |
| 17 | Upload gate | Images count toward the free limit | Revenue and cost leak |
| 18 | `dedupe.ts` | Vision sees whole page | More duplicates, not fewer |
| 19 | Search index / llms.txt | Privacy page content changed | Regenerate, restore staging |

Before Phase 1, run and paste:
```bash
grep -rln "unpdf\|extractPdfText\|mimeType\|application/pdf\|image/" \
  app/ lib/ components/ supabase/ scripts/ \
  --include="*.ts" --include="*.tsx" --include="*.mjs" 2>/dev/null | sort
```
State for each: verified-unchanged / needs-update / needs-new-test.

---

## 🧪 TESTING STANDARD (every phase — three parts)

**Part 1 — vitest:** positive, negative, edge named cases.

**Part 2 — Playwright at 390×844 AND 1280×800:** HTTP 200, exactly one
`<h1>`, new behaviour *visibly* correct, **zero console errors and
pageerrors**, no horizontal scroll at 390px, interactions work on
click. **The camera flow must be tested at 390px specifically** — it
is a mobile feature and desktop testing proves nothing about it.

**Part 3 — verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans, `e2e/mobile-density.spec.ts`
within budget.

**Vision-specific:** never call the live Gemini vision API from a unit
test. Mock it. The only real calls are the Phase 8 manual verification
with a genuine photograph.

**Test fixtures.** Reuse `tests/fixtures/plans.ts` from Session B.
This session additionally needs a small fixture image of a synthetic
lab report — **synthetic, never a real patient's report, and never a
real lab's branding.**

---

## 🔄 ROLLBACK

```bash
git tag pre-camera && git push origin pre-camera
```
Revert:
```bash
git reset --hard pre-camera
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
```
The migration is additive (a new nullable column) and safe to leave.

**Abandon triggers** — stop and revert after five genuine attempts if:
- The patient name reaches the analysis payload in any test
- `verify:pii` drops below 22/22
- The frozen-parity test cannot be made to pass
- Gemini vision cannot reliably transcribe without inventing values
- The PDF path regresses

**If Gemini vision proves unreliable at transcription**, the honest
outcome is to **stop accepting images** rather than ship a feature
that invents lab values. Removing the camera input is a legitimate
result of this session. Say so plainly if it comes to that.

---

## PHASE 0 — PRE-FLIGHT

**0.1** Confirm the previous session is committed:
```bash
git log --oneline -3 && git status
```
Working tree clean. **If a session is running, STOP.**

**0.2** Perform every read in Global Rules. Paste the downstream
inventory grep with a disposition per file.

**0.3** Baseline — all green before starting:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. The 3 live-DB failures in
`tests/batch2-phase1.test.ts` and the Gemini connectivity timeout are
pre-existing and documented.

**0.4 Fix a known deploy bug while you are here.**
`scripts/build-edge-function.mjs` invokes `supabase` directly rather
than `npx supabase`, so `npm run deploy:edge` fails with
`sh: supabase: command not found` on a machine without a global CLI.
It failed silently in the last deploy, leaving the UI and the pipeline
on different versions. Change it to `npx supabase`.

**0.5** Tag: `git tag pre-camera && git push origin pre-camera`

Commit: "camera: pre-flight baseline and deploy:edge fix".

---

## PHASE 1 — SCHEMA: patient_name

**1.1** New migration adding to `reports`:
```sql
ALTER TABLE reports
  ADD COLUMN IF NOT EXISTS patient_name text;
```
Nullable — many reports will not have a readable name, and inventing
one is worse than leaving it empty.

**Stored encrypted** via `lib/crypto/fields.ts`, exactly as
`report_parameters.raw_value` is. It is personal data.

**1.2** Extend the report type in `lib/types.ts`.

**1.3** Apply and verify against the live database:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('reports').select('id, patient_name').limit(1)
  .then(({ error }) => console.log(error ? 'MISSING: ' + error.message
    : 'column exists'));
"
```

**PHASE 1 TESTS:**

Positive: the column exists and accepts a value; a stored name is
encrypted (assert `isEncrypted(stored) === true`); it decrypts to the
original; a name with Devanagari or accented characters round-trips.

Negative: `patient_name` accepts NULL (assert — reports without a
readable name are normal); the column is not readable by a client
under RLS; an existing report with NULL renders without error.

Edge: a very long name is stored without truncation; a name with
quotes or special characters does not break encryption.

Gate: 3-part standard + `verify:rls` 7/7. Commit: "feat: encrypted
patient_name column".

---

## PHASE 2 — GEMINI VISION EXTRACTION

**2.1** `supabase/functions/_shared/vision-extract.ts`.

```ts
export interface VisionExtraction {
  rows: Array<{
    rawName: string;
    rawValue: string;
    unit: string | null;
    printedRangeLow: number | null;
    printedRangeHigh: number | null;
    unreadable: boolean;      // set when the value cannot be read
  }>;
  reportDate: string | null;
  labName: string | null;
  patientName: string | null;
}

export async function extractFromImage(
  bytes: Uint8Array,
  mimeType: string
): Promise<VisionExtraction>
```

**2.2 The extraction prompt — transcription, never interpretation.**

It must instruct Gemini to:
- Return **only** the table rows as structured JSON
- Transcribe values **exactly as printed** — never round, never
  convert, never infer a missing digit
- Set `unreadable: true` for any value it cannot read confidently
  rather than guessing (T5)
- Return the reference range **exactly as printed**, or null
- Return `report_date`, `lab_name` and `patient_name` as separate
  fields
- **Never** interpret, never say whether a value is high or low, never
  comment on the results

**2.3 Validate the vision output before trusting it:**
- The response is valid JSON matching the schema
- Every `rawValue` is either numeric-parseable or flagged `unreadable`
- No row has a value without a corresponding parameter name
- The row count is plausible (reject an empty extraction as a failure
  rather than completing with zero parameters)

On validation failure: one retry with a corrective instruction, then
fail the report at the `ocr` stage with a user-safe message.

**2.4** Use the same Gemini key and failover the analysis path uses.

**PHASE 2 TESTS** (`tests/camera-vision.test.ts`, Gemini mocked):

Positive: a well-formed vision response parses into rows; report date,
lab name and patient name are extracted into separate fields; a row
with a printed range parses both bounds.

Negative — the critical ones: a response containing an interpretation
("this is high") is rejected by validation; a response with a value
but no parameter name is rejected; an empty extraction fails the
report rather than completing with zero parameters; malformed JSON
triggers one retry then a clean failure.

Edge: a row marked `unreadable` is carried through as unreadable
rather than dropped or guessed; a report with no patient name returns
null rather than an empty string; a value with a `<` or `>` prefix is
preserved as printed; a very large image is handled or fails cleanly
with a size message.

Gate: 3-part standard. Commit: "feat: Gemini vision extraction for
photographed reports".

---

## PHASE 3 — PIPELINE BRANCHING AND PII SEQUENCE

**3.1** In `supabase/functions/process-report/index.ts`, branch on
mime type:
- `application/pdf` → existing `unpdf` path, **unchanged**
- `image/jpeg`, `image/png`, `image/webp`, `image/heic` → vision path
- anything else → fail with a clear message

**HEIC matters** — iPhones photograph in HEIC by default. Either
support it or reject it with a message telling the user how to convert.
Do not accept it silently and fail.

**3.2 The two paths converge after extraction.** Canonicalisation,
flag computation, PII stripping, analysis and storage are identical.
**Do not fork the downstream pipeline.**

**3.3 The PII sequence — this is the phase's whole purpose:**

The patient name is extracted in call 1. It is stored encrypted. It is
**excluded** from the payload built by the frozen `pii-strip.ts`
allowlist for call 2.

The allowlist already guarantees this — it builds the payload from
scratch rather than filtering a document. **Do not modify it.** Verify
by test that the name does not appear in the outbound analysis request.

**3.4 Delete the image immediately** after extraction, before
canonicalisation. Same rule as PDFs.

**3.5 The free-tier limit applies identically.** An image upload counts
toward the 2-report free limit exactly as a PDF does. Verify the 402
gate fires on an image upload at the limit — an image path that
bypasses the limit would be both a revenue leak and a cost leak, since
vision calls are more expensive than text extraction.

**3.6 Cost and abuse exposure.** Vision calls cost meaningfully more
than `unpdf` text extraction, which is free. Record the token delta
per image report versus per PDF report.

There is currently **no rate limiting on upload** (logged as an open
item). An image path makes that gap more expensive — a script
uploading images repeatedly would drain Gemini credits faster than one
uploading PDFs. **Do not build rate limiting in this session**, but
state the exposure plainly in the report so the founder can weigh
whether it now needs prioritising.

**3.7 A hard size limit on images.** A phone photograph can be 10MB or
more, and a very large image costs more tokens and is more likely to
time out. Enforce a sensible maximum with a clear user-facing message
telling the person how to reduce it. State the limit chosen and why.

**3.8** Extract `patient_name` from PDFs too. The founder asked for
this on both paths — someone uploading reports for a parent needs the
name visible either way. Extend
`supabase/functions/_shared/report-meta.ts`, which already extracts
report date and lab name from PDF text.

**PHASE 3 TESTS** (`tests/camera-pipeline.test.ts`):

Positive: a PDF still processes through the `unpdf` path unchanged
(regression); a JPEG routes to the vision path; both converge on
identical downstream handling; the patient name is stored encrypted
from both paths.

Negative — **the most important test in this session**: the outbound
analysis payload contains **no** patient name, contact number, doctor
name or lab name (assert against a fixture whose image contains all
four); an unsupported mime type fails with a clear message rather than
a crash; the image is deleted after extraction (assert the storage
object is gone).

Edge: an image with no readable patient name completes with
`patient_name = null`; a HEIC upload is either handled or rejected
with a helpful message; an image that extracts zero rows fails at
`ocr` rather than completing empty; a PDF with no name in the text
completes with null.

Gate: 3-part standard + `verify:pii` 22/22 + canary + frozen-parity
test green. Commit: "feat: image pipeline branch with PII stripped
before analysis".

---

## PHASE 3B — EXISTING REPORTS AND DEDUPLICATION

**3B.1 Existing reports have no `patient_name`.** They were processed
before this column existed and their source files are deleted.

**Do not attempt a backfill** — the PDFs are gone and inventing a name
would violate T5. Reports without a name simply show none, which
Phase 4.4 already handles. State the count of affected reports so the
founder knows the scale:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('reports').select('id',{count:'exact',head:true})
  .eq('status','complete')
  .then(({count}) => console.log('complete reports without a name:', count));
"
```

**3B.2 Deduplication must work on the image path.** `lib/pipeline/
dedupe.ts` collapses the same parameter extracted twice — a real bug
that shipped once already, when a summary table and a detail page both
yielded HbA1c.

A photograph of a multi-column report is **more** likely to produce
duplicates, not less, because vision reads the whole visible page
including previous-visit columns.

Confirm dedupe runs on the image path with the same rules, and add a
test using a fixture image containing a repeated parameter.

**3B.3 Previous-visit columns.** An earlier real report showed values
extracted from a *previous visit* column with no printed range — they
appeared alongside current values with no indication they were from a
different date. A photograph makes this more likely, since vision sees
the whole page.

Instruct the extraction prompt to return values from the **current
visit column only**, and to ignore historical columns. If the layout
makes that ambiguous, prefer omitting a value over attributing an old
one to today.

**PHASE 3B TESTS:**

Positive: a fixture image with a repeated parameter dedupes to one
row; the more complete copy wins; existing reports render without a
name and without error.

Negative: no value from a previous-visit column is attributed to the
current report (assert against a fixture with two columns); dedupe
does not merge two genuinely different values for the same parameter;
no backfill invents a name for an existing report.

Edge: an image where the current column is ambiguous omits rather than
guesses; a report with three copies of one parameter dedupes to one.

Gate: 3-part standard. Commit: "fix: dedupe and current-column
extraction on the image path".

---

## PHASE 4 — DISPLAYING THE PATIENT NAME

**4.1** Show the name on the results page header — "Report for
Kamlesh Dixit" — so someone managing reports for family members can
tell them apart.

**4.2** Show it on the doctor-visit PDF. A doctor receiving a printed
summary needs to know whose it is.

**4.3** Show it in the comparison view when comparing reports, so
different people's reports are distinguishable.

**4.4** Where `patient_name` is null, show nothing — not a placeholder,
not "Unknown". An absent name is normal.

**4.5** The name is decrypted for display only. It never enters an AI
payload, a log line, or an error message.

**PHASE 4 TESTS:**

Positive: a report with a name shows it on the results page and the
doctor PDF; a report without one shows no name element at all.

Negative: the name does not appear in any AI payload (assert again at
the display layer); the name does not appear in any log output; a
null name does not render "null", "Unknown" or an empty heading.

Edge: a name with non-ASCII characters renders correctly on screen and
in the PDF (system fonts — check the PDF specifically); a very long
name does not break the header at 390px or overflow the PDF.

**PHASE 4 PLAYWRIGHT** at 390×844 and 1280×800: the name renders on
the results page; absent cleanly when null; zero console errors.

Gate: 3-part standard. Commit: "feat: display patient name on results
and the doctor PDF".

---

## PHASE 5 — THIRD-PARTY UPLOAD CONSENT

Uploading someone else's report means processing their health data.
The consent screen covers the account holder's own data only.

The founder's requirement: *"we need to ask for confirmation that the
user has been authorized by the patient to upload his/her report"*,
with **two separate checkboxes** and **a typed-name signature**.

**5.1 When it appears.** Only when the report is for someone other
than the account holder — a family member is selected, or the
extracted `patient_name` differs from the account name.

**Not on every upload.** A consent shown every time becomes noise
people click through without reading, which defeats its purpose.

**5.2 Two separate checkboxes**, neither pre-ticked:

> ☐ I have this person's permission to upload and analyse their report
>
> ☐ This person is under 18 and I am their parent or legal guardian

The second appears **only** when the family member's age band
indicates a minor. Not both at once for an adult.

**5.3 A typed-name signature field.** The user types their own name.
Stronger than a tick alone because it is a deliberate act, and it is
the standard e-signature pattern.

**5.4 Recorded in `user_consents`** with the purpose, the family
member it relates to, the typed signature, and a timestamp. Add a new
consent purpose; do not overload an existing one.

**5.5 Copy in plain language**, not legalese. S1–S8 applies.

**5.6 One honest limitation to accept rather than solve.** An adult who
genuinely cannot give permission — dementia, incapacity — has no clean
answer here. The attestation covers the common case honestly and does
not pretend to solve the hard one. Do not over-engineer it.

**PHASE 5 TESTS** (`tests/camera-consent.test.ts`):

Positive: uploading for a family member shows the attestation;
completing it records a `user_consents` row with purpose, member,
signature and timestamp; uploading for oneself does not show it.

Negative — critical: neither checkbox is pre-ticked (assert); the
upload is blocked until both the required checkbox and the signature
are completed; the minor checkbox appears **only** for a minor age
band; an empty signature is rejected.

Edge: a user with no family members never sees the attestation; a
consent recorded once for a member is not re-requested on every
subsequent upload — decide and document whether it is per-upload or
per-member; a signature with non-ASCII characters is stored correctly.

**PHASE 5 PLAYWRIGHT** at 390×844 and 1280×800: the attestation
renders; the upload button is disabled until complete; checkboxes are
tappable at 44px; zero console errors; no horizontal scroll.

Gate: 3-part standard. Commit: "feat: third-party upload consent with
signature".

---

## PHASE 6 — DELETION CONSENT

The founder asked for **both** forms.

**6.1 Confirmation before any deletion.** Deleting a report or an
account is irreversible. A two-step confirmation, stating plainly what
will be deleted and that it cannot be undone.

**6.2 Authority attestation when deleting someone else's data.** If
consent was needed to upload a family member's report, consent is
needed to destroy it. Same shape as Phase 5 — checkbox plus signature.

**6.3 Revoke the related consent** when the data it covers is deleted,
the same way account deletion already cascades.

**6.4** Do not rebuild the existing account-deletion cascade —
Phase 7 of the previous session verified it with a live orphan audit
and it works. Add the confirmation and attestation around it.

**PHASE 6 TESTS:**

Positive: deleting a report requires confirmation; deleting a family
member's report requires the attestation; the related consent is
revoked on deletion.

Negative: deletion does not proceed without confirmation; deleting
one's own report does not require an attestation; the existing account
deletion cascade still leaves zero personal-data orphans (re-run the
audit from the previous session).

Edge: cancelling a deletion changes nothing; deleting the last report
returns the dashboard to its empty state; deleting a family member
with reports handles both.

Gate: 3-part standard + the orphan audit re-run and pasted. Commit:
"feat: deletion confirmation and authority attestation".

---

## PHASE 7 — /privacy-first HONEST TWO-PATH DISCLOSURE

**7.1** The seven-step data flow currently describes one path. Rewrite
it to describe both, accurately.

For PDFs: text is extracted on our own servers. No third party sees
the document.

For photographs: the image is sent to Google's Gemini under business
API terms that prohibit training on the content, solely to read the
numbers off the page. It is deleted immediately afterwards. Names and
identifying details are removed before any analysis happens.

**7.2 Say plainly which path applies to what the user uploaded.**
A reader should be able to tell which one describes them.

**7.3** The banned absolutes still apply and the verifier enforces
them. The "what we will never claim" section stays.

**7.4** This is an indexed page — all 26 SEO rules apply, and
`verify-seo` must stay at 100%.

**PHASE 7 TESTS:**

Positive: both paths are described; the page states that photographs
go to Gemini for reading; the deletion timing is stated for both.

Negative: no banned absolute (assert); the page does not claim that
images are processed without a third party; `verify-content` 0/0.

Edge: the section renders at 390px without horizontal scroll; the page
stays within its height budget.

Gate: 3-part standard + `verify:seo` 100%. Commit: "content: honest
two-path privacy disclosure for PDFs and photographs".

---

## PHASE 8 — VERIFICATION, DEPLOY, MANUAL PROOF

**8.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary
npm run verify:content    # 0/0
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # 0 orphans, budgets met
npm run build
```

**8.2 Regression matrix — every row green before deploy:**

| Area | Check | Result |
|---|---|---|
| PII | Name absent from the analysis payload | |
| PII | verify:pii 22/22 + canary | |
| Frozen parity | `_shared` copies byte-identical | |
| PDF path | Unchanged, still completes | |
| Image path | Completes end to end | |
| Flags | Computed in code, not by vision | |
| Vision | No invented values; unreadable flagged | |
| Deletion | Image deleted after extraction | |
| Name | Encrypted at rest, displayed on results and PDF | |
| Consent | Two checkboxes, nothing pre-ticked, signature required | |
| Deletion consent | Confirmation plus attestation | |
| Privacy page | Both paths described honestly | |
| HEIC | Handled or clearly rejected | |
| Cost | Vision token delta reported | |
| Free tier | Image counts toward the 2-report limit | |
| Size limit | Enforced with a clear message | |
| Dedupe | Works on the image path | |
| Current column | No previous-visit values attributed to today | |
| Metering | usage_events written once, source distinguishable | |

**8.3** Deploy **both halves** — the Edge Function carries the vision
code and the Worker carries the UI:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt
```
Verify the Edge Function version incremented:
```bash
npx supabase functions list --project-ref ayoqespnnkoqkxdahihv
```

**8.4 MANUAL PROOF — the real gate.** Output a numbered founder
checklist. Automated tests mock the vision API; only a real photograph
proves the feature.

It must cover:
1. Photograph a real printed lab report on a phone and upload it
2. Confirm the report completes — not `failed` at the `ocr` stage
3. Confirm the extracted values **match the paper exactly** — check at
   least five values and both bounds of a printed range. **Any
   mismatch is a correctness failure, not a rounding difference.**
4. Confirm the patient name appears on the results page
5. Confirm the original image is gone from storage
6. Query the analysis payload or logs and confirm no name was sent
7. Upload the same report as a PDF and confirm both produce the same
   values
8. Upload for a family member and confirm the attestation appears
9. Try an iPhone HEIC photo and confirm it is handled or clearly
   rejected

**8.4b Downstream sweep.** Address each of the inventory rows and
state the outcome:
- `usage_events` records an image report exactly once, with the source
  type distinguishable from a PDF so cost can be attributed
- `audit_log` records each consent action exactly once
- The search index and `llms.txt` are regenerated after the privacy
  page change, and the committed staging artefact restored per
  lesson #27
- The results assistant's `explain_simpler` still works on a report
  produced by the image path
- The comparison view renders reports from both paths together

**8.5** Update `PROJECT_CONTEXT.md`: the two-path pipeline, the
two-call vision sequence and why PII stripping sits between them, the
`patient_name` handling, the consent purposes added, the honest
privacy disclosure, and new lessons.

**8.6** Write `CAMERA_REPORT.md` with the regression matrix, the
extraction accuracy comparison from step 3, the token delta, and the
founder checklist. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not send the patient name to the analysis call
- Must not let vision output decide a flag
- Must not accept a guessed value where the image was unreadable
- Must not keep the image after extraction
- Must not pre-tick a consent checkbox
- Must not claim images are processed without a third party
- Must not modify any frozen file
- Must not regress the PDF path
- Must not ship image support if vision proves unreliable at
  transcription — removing the camera input is a legitimate outcome
