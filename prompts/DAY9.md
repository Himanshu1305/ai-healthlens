# ReadMyReport — Day 9: Pipeline Re-architecture + Dashboard & Comparison

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–9
sequentially. Commit after every numbered milestone. Do not ask for approval.

---

## WHY THIS SESSION EXISTS — THE CONFIRMED ROOT CAUSE

The report pipeline has never completed on the deployed Worker. Diagnosis
is complete and evidenced:

**Cloudflare Observability data for `POST /api/reports/process`:**
| CPU Time | Wall Time | Outcome |
|---|---|---|
| 115ms | 233ms | pipeline killed |
| 137ms | 2.79s | pipeline killed |
| 84ms | 89ms | pipeline killed |

**Measured Document AI OCR time (local, direct API call):** 29.076 seconds
for the 14-page test PDF.

**Root cause:** `ctx.waitUntil()` does NOT extend the Worker isolate
lifetime. When the handler returns the 202 response, the isolate begins
shutting down and the pending OCR promise is cancelled within ~3 seconds.
The OCR call needs ~29 seconds. It can never complete inside a Worker on
the free plan. This is a platform constraint, not a bug in our code.

**The fix:** move the entire pipeline out of Cloudflare Workers and into
a Supabase Edge Function, and replace Google Document AI with Gemini
(which we already pay for and which handles PDFs natively).

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully first. Then read:
`lib/pipeline/ocr.ts`, `lib/pipeline/run.ts`, `lib/pipeline/extract.ts`,
`lib/pipeline/canonicalize.ts`, `lib/pipeline/store.ts`,
`lib/pipeline/pii-strip.ts` (READ ONLY — frozen),
`app/api/reports/route.ts`, `app/api/reports/process/route.ts`,
`app/(app)/results/[id]/page.tsx`, `app/(app)/results/[id]/processing.tsx`,
`app/(app)/dashboard/page.tsx`, `lib/ai/index.ts`, `prompts/analysis-v2.ts`,
`lib/types.ts`, `wrangler.toml`, `supabase/migrations/` (list only),
`app/privacy-first/page.tsx`.

**Commit after every numbered milestone.**

**Test-fix-retest.** Run tests after every phase. Diagnose from the real
error, fix, rerun. After 5 genuine attempts on one failure, log it in
`PROJECT_CONTEXT.md` Open items with file, test name, error and attempts,
then continue. **Never delete a failing test. Never weaken an assertion.
Never skip a test. Never change an expected value to match wrong output.**

**FROZEN — never edit:**
- `lib/pipeline/pii-strip.ts` — the allowlist constructor. This session
  CALLS it from a new location; it must not be modified. `verify:pii`
  must remain 22/22 + canary at the end.
- `lib/pipeline/scrub.ts`, `lib/pipeline/flagging.ts`
- `app/legal/*`, `app/layout.tsx`
- Existing migrations (add NEW migrations only, never edit old ones)

**Tailwind v4:** tokens are CSS variables in `app/globals.css` under
`@theme`. Never create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, Inter banned, status = colour +
icon + text label, **red ONLY for critical medical values**, mobile-first,
44px touch targets, no horizontal page scroll at 390px.

**Plain-language standard S1–S8** (from PROJECT_CONTEXT) applies to every
user-facing string written today: max 25 words per sentence, average ≤18,
everyday words, active voice, second person, calm register.

---

## ⛔ TRUTH & SAFETY RULES (unchanged, still absolute)

**T1.** NEVER claim data does not go to the internet. Banned strings:
"never leaves your device", "never goes online", "fully offline",
"we never see your data", "zero-knowledge", "end-to-end encrypted".

**T2.** The IMA does not publish reference ranges. Banned: "IMA range".

**T3.** Every number in user-facing content needs a real inline citation.

**T4.** Approved bodies: WHO, ADA, RSSDI, ATA, NCEP/ATP III, AHA/ACC,
KDIGO, CLSI, ICMR, NIN, FOGSI, ACOG, named peer-reviewed studies.

**T5.** Say "understand / track / prepare / explain / check / analyse".
NEVER "diagnose / detect disease / screen for / medically reviewed /
AI doctor / cure / treat".

**T6.** No medical reviewer exists. Never imply one.

**T7.** No medication names, no dosages, no treatment protocols.

**T8. THE AI NEVER DECIDES A FLAG.** Flags are computed in code by
`lib/pipeline/flagging.ts` against the lab's own printed reference range.
Gemini may only explain a flag that code has already determined. This is
the single most important safety property of the product and must survive
this re-architecture intact.

**T9. PII NEVER REACHES THE AI.** The allowlist in `pii-strip.ts` builds
the AI payload from scratch — age band, sex, allowlisted conditions, and
numeric values only. Names, addresses, phone numbers, doctor names,
hospital IDs and dates are never included. **This session must PRESERVE
this guarantee — see Phase 3 for the critical detail.**

---

## 🔒 PRIVACY ARCHITECTURE — THE CRITICAL DESIGN CONSTRAINT

The naive implementation of "send the PDF to Gemini" would send the raw
document — including the patient's name, contact number, and doctor name
— to the AI. **That would break T9 and make the `/privacy-first` page
false.** It is not acceptable.

**The required sequence inside the Edge Function:**

```
1. Download PDF from Supabase Storage
2. Extract raw text locally (no external API — see Phase 2 for library)
3. Parse text into CandidateRows (parameter, value, unit, printed range)
4. Extract report_date and lab_name from the raw text (locally, in code)
5. Canonicalize rows against the parameter dictionary
6. Compute flags in code via flagging.ts (FROZEN)
7. Build the AI payload via pii-strip.ts (FROZEN) — allowlist only
8. Send ONLY the sanitised payload to Gemini for explanation text
9. Validate Gemini output (no invented values, no drug names, no diagnosis)
10. Store results; delete the original PDF
```

**Gemini receives:** age band, sex, conditions from the allowlist, and a
list of `{canonicalName, value, unit, refLow, refHigh, flag}`.
**Gemini never receives:** the PDF, the raw text, the patient name, the
contact number, the doctor name, or the lab name.

This makes the privacy posture **stronger** than today, because Document
AI currently receives the raw PDF with full PII and is being removed.

---

## 🧪 TESTING STANDARD (every phase — three parts, no exceptions)

A phase is not done until all three parts are green.

**Part 1 — vitest: positive, negative, edge.** Named cases in all three
categories. Where a phase below lists them, use those; where it does not,
write them.

**Part 2 — Playwright at 390×844 AND 1280×800.** Mandatory for every
phase that creates or changes a page or an API route. Assert:
- HTTP 200 and exactly one `<h1>`
- The new content is *visibly* rendered (visibility assertions, not just
  DOM presence)
- **Zero console errors and zero pageerrors on load**
- No horizontal page scroll at 390px
- Interactive elements actually work when clicked
- At least one representative page per type is reached by CLICKING from
  the dashboard or nav — never by typing a URL

**Part 3 — verifiers.** `verify:content`, `verify:seo`, `verify:pii`
green. `verify:pii` must stay at 22/22 + canary in every single phase —
if it ever drops, stop and fix immediately, because it means the frozen
PII allowlist has been touched.

**Plus, in every phase gate:** re-run the FULL vitest suite and
`e2e/site-coverage.spec.ts`. A phase that breaks an earlier phase is not
done. Orphan count must remain 0.

**Fix-and-retest protocol.** Read the actual error, diagnose the real
cause, fix, rerun that gate. Repeat until green. After 5 genuine attempts
on one failure, log it precisely in `PROJECT_CONTEXT.md` Open items and
continue. Never delete a failing test, never weaken an assertion, never
skip a test, never change an expected value to match wrong output.

---

## 🔄 ROLLBACK PLAN (read before starting — this is a high-risk change)

This session replaces the entire processing pipeline. If it fails
mid-way, the product must not be left in a worse state than it is now.

**Before Phase 5 (the point of no return — Document AI deletion):**
- Tag the current commit: `git tag pre-day9-rearchitecture`
- Confirm the tag is pushed: `git push origin pre-day9-rearchitecture`

**Rollback triggers — abandon and revert if any of these are true after
5 genuine fix attempts:**
- The chosen PDF library cannot extract text in Deno (Phase 2 spike fails)
- The Edge Function cannot be deployed or reach Supabase Storage
- `verify:pii` drops below 22/22 and cannot be restored
- The frozen-parity test cannot be made to pass
- Extracted numbers do not match the source document (Phase 9.3)

**How to revert:**
```bash
git reset --hard pre-day9-rearchitecture
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```
The DB migration from Phase 1 is additive (new nullable columns) and does
NOT need reverting — it is harmless if unused.

**Important:** do NOT delete the Document AI Cloudflare secrets or the
Google Cloud processor during this session. Phase 5 removes the *code*
references only. The founder deletes the cloud resources later, once the
new pipeline has processed real reports successfully for some days.

---

## PHASE 0 — PRE-FLIGHT AUDIT AND BASELINE

**0.1** Perform every read listed under Global Rules. Do not skip any.

**0.2** Establish the green baseline BEFORE changing anything:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record the exact counts (vitest N passing, pii 22/22, seo N pages).
If anything is red, fix it first — a pre-existing failure must not be
attributed to this session's work.

**0.3 Downstream impact audit.** Produce and paste a written inventory of
every file that references the current pipeline, so nothing is missed:
```bash
grep -rl "documentai\|DOCAI\|processDocument\|runOcr\|runPipeline" \
  app/ lib/ scripts/ tests/ e2e/ \
  --include="*.ts" --include="*.tsx" 2>/dev/null | sort
```
For each file found, state in one line what will happen to it:
rewritten / deleted / unchanged / moved to Edge Function.

**0.4** Confirm the Supabase CLI is available and the project is linked:
```bash
npx supabase --version
npx supabase projects list 2>/dev/null | head -5
```
If not linked, link it to the staging project (ref `cpgopirrlqivkbtyupkl`).

Commit: "day9: pre-flight audit and baseline". Begin Phase 1.

---

## PHASE 1 — SCHEMA: report_date, lab_name, panel_summary

**1.1** Create a NEW migration (never edit an existing one) adding to
the `reports` table:
```sql
ALTER TABLE reports
  ADD COLUMN IF NOT EXISTS report_date DATE,
  ADD COLUMN IF NOT EXISTS lab_name TEXT,
  ADD COLUMN IF NOT EXISTS panel_summary TEXT[];
```
- `report_date` — the date the sample was drawn, parsed from the report.
  Distinct from `created_at` (upload time). Nullable: some reports do not
  print a date, and we must not invent one.
- `lab_name` — the laboratory's business name (e.g. "MedPlus", "SRL").
  This is a business name, NOT personal data, so it is stored in plain
  text. The existing `lab_name_hash` column stays for backward
  compatibility but is no longer written.
- `panel_summary` — array of panel keys present in the report
  (e.g. `{cbc,lipid,thyroid}`), derived in code from the matched
  parameter IDs. Not extracted by AI.

**1.2** Apply the migration to staging and verify the columns exist:
```bash
npx tsx scripts/apply-migrations.ts
```
Then confirm:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('reports').select('id, report_date, lab_name, panel_summary').limit(1)
  .then(({ data, error }) => console.log(error || 'columns exist', data));
"
```

**1.3** Extend the report type in `lib/types.ts` with the three fields.

**PHASE 1 TESTS** (`tests/day9-schema.test.ts`):

Positive: the three columns exist and accept values; `report_date` accepts
a valid ISO date; `panel_summary` accepts a string array; a report row can
be inserted with all three populated.

Negative: `report_date` rejects a non-date string; existing rows with NULL
in all three columns still read correctly (backward compatibility —
assert the one existing complete report still loads).

Edge: `report_date` accepts NULL (reports without a printed date);
`panel_summary` accepts an empty array; `lab_name` accepts a name with
non-ASCII characters (Indian lab names may contain them).

**PHASE 1 PLAYWRIGHT:** the existing dashboard and results pages still
render at both viewports after the migration (schema changes must not
break rendering); zero console errors; site-coverage 0 orphans.

Gate: 3-part standard + `verify:rls` still 7/7 + full regression. Commit.

---

## PHASE 2 — LOCAL PDF TEXT EXTRACTION (replaces Document AI)

**2.1 Choose the library.** The Edge Function runs on Deno. Evaluate in
this order and use the first that works in Deno without Node built-ins:
1. `unpdf` (Deno/edge-friendly, built for serverless)
2. `pdfjs-dist` (Mozilla's parser, works in Deno with the legacy build)
3. `pdf-lib` (structure only — use for page count; pair with another for text)

Write a tiny spike script first and run it against the real sample to
prove the chosen library extracts text in Deno **before** building the
rest of the phase. Paste the first 500 characters of extracted text as
evidence.

**2.2** `supabase/functions/_shared/pdf-text.ts`:
```ts
export interface ExtractedPdf {
  rawText: string;
  pageCount: number;
  perPageText: string[];
}
export async function extractPdfText(bytes: Uint8Array): Promise<ExtractedPdf>
```
- Pure function, no network calls, no external API, no cost.
- Never throws on a malformed PDF — returns `{ rawText: "", pageCount: 0,
  perPageText: [] }` so the pipeline can fail cleanly with a real reason.

**2.3** `supabase/functions/_shared/report-meta.ts` — extract the two
metadata fields **in code, not by AI**:
```ts
export function extractReportDate(rawText: string): string | null
export function extractLabName(rawText: string): string | null
```
- `extractReportDate` — match common Indian lab date labels: "Sample
  Drawn", "Sample Collected", "Collection Date", "Sample Accepted",
  "Reported On", "Date". Handle formats `10-Oct-24`, `10/10/2024`,
  `2024-10-10`, `10-10-2024`. Prefer the *drawn/collected* date over the
  *reported* date when both exist. **Return null if no date is found —
  never guess, never default to today.**
- `extractLabName` — match against a known-labs list (MedPlus, SRL,
  Thyrocare, Metropolis, Dr Lal PathLabs, Apollo, Redcliffe, Agilus,
  Vijaya, Lucid, Tata 1mg) plus a generic heuristic for a line containing
  "Diagnostics"/"Laboratory"/"Labs"/"Pathology" near the top of page 1.
  **Return null when unsure.**

**PHASE 2 TESTS** (`tests/day9-pdf-text.test.ts`):

Positive: extracting from the sample PDF fixture returns non-empty
rawText and correct pageCount; `extractReportDate` parses `10-Oct-24`,
`10/10/2024`, `2024-10-10` to the same ISO date; `extractLabName`
returns "MedPlus" from the sample text; "Sample Drawn" is preferred over
"Sample Reported" when both are present.

Negative: `extractPdfText` on a corrupt/empty buffer returns the empty
shape and does NOT throw; `extractReportDate` returns null when no date
label is present; `extractReportDate` returns null for an unparseable
date string; `extractLabName` returns null for a report with no
recognisable lab name — it must never return a patient's name.

Edge: a 1-page PDF; a 40-page PDF (pageCount correct, no crash); a PDF
with Devanagari text (rawText preserves it); a date written as
`10-Oct-2024` (4-digit year) parses correctly; two different dates on the
page (drawn vs reported) → drawn wins; a lab name in mixed case or with
extra whitespace still matches.

**PHASE 2 PLAYWRIGHT:** no UI change in this phase, so run the full
existing e2e suite as a regression check only — all specs must still
pass, site-coverage 0 orphans, zero console errors on the dashboard and
results pages.

Gate: 3-part standard + full regression. Commit.

---

## PHASE 3 — THE SUPABASE EDGE FUNCTION (the pipeline moves here)

**3.1** `supabase/functions/process-report/index.ts`.

Responsibilities, in this exact order:
1. Verify the caller: require a shared secret header
   (`x-internal-secret`) matching an Edge Function env var. Reject with
   401 otherwise. The DB webhook will send it.
2. Read `reportId` from the request body.
3. **Idempotency guard:** load the report; if `status` is not `queued`,
   return `{ skipped: true, status }` and do nothing. This prevents
   double-processing on webhook retries.
4. Set `status = 'ocr'`.
5. Download the PDF from Supabase Storage (service-role client).
6. Extract text locally via `extractPdfText` (Phase 2).
7. Extract `report_date` and `lab_name` via `report-meta.ts` (Phase 2).
8. Set `status = 'extracting'`. Parse text into `CandidateRow[]` —
   port the existing table/form-field/regex strategy from
   `lib/pipeline/extract.ts`. Do not invent a new strategy.
9. Canonicalize against the parameter dictionary (port
   `lib/pipeline/canonicalize.ts`), including region-aware range lookup.
10. **Compute flags in code** via the frozen `flagging.ts` logic (T8).
11. Derive `panel_summary` from the matched parameter IDs.
12. Set `status = 'analyzing'`. Build the AI payload via the frozen
    `pii-strip.ts` allowlist (T9) — **only** age band, sex, allowlisted
    conditions, and `{canonicalName, value, unit, refLow, refHigh, flag}`.
13. Call Gemini with `prompts/analysis-v2.ts` for explanation text only.
14. Validate the response: valid JSON; matches the schema; every returned
    `canonicalName` exists in the input set (no invented parameters); no
    value appears that is not in the input; no drug names; no diagnosis
    phrasing; `urgentCare` true if and only if a critical flag exists.
    One retry with a corrective instruction, then fail closed.
15. Store `report_parameters` (raw_value encrypted, canonical_value
    plaintext for trends), `analyses`, and update `reports` with
    `report_date`, `lab_name`, `panel_summary`, `model_used`,
    `tokens_in`, `tokens_out`, `cost_usd`.
16. Delete the original PDF from Storage.
17. Set `status = 'complete'`.
18. Fire post-completion emails (fire-and-forget; an email failure must
    never fail the pipeline or change the status).

**Failure handling per stage:** on any error set `status = 'failed'`,
`failure_stage` to the current stage, store a user-safe message, refund
any usage credit, and return 200 (so the webhook does not retry
indefinitely). Log the real error server-side.

**3.2 Shared code strategy.** The Edge Function runs on Deno; the app
runs on Workers. Do **not** fork the safety-critical logic. Copy
`pii-strip.ts` and `flagging.ts` into `supabase/functions/_shared/`
**verbatim, byte-identical**, and add a test that asserts the copies are
identical to the originals:
```
tests/day9-frozen-parity.test.ts
- reads lib/pipeline/pii-strip.ts and
  supabase/functions/_shared/pii-strip.ts
- asserts the files are byte-identical (ignoring only a leading
  auto-generated header comment if present)
- same for flagging.ts
```
If they ever drift, the test fails. This is how we keep one source of
truth for the two most safety-critical files.

**3.3 Secrets.** Set on the Supabase project (not in the repo):
`GEMINI_API_KEY`, `INTERNAL_API_SECRET`, `FIELD_ENCRYPTION_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `RESEND_API_KEY`.
```bash
npx supabase secrets set GEMINI_API_KEY=... --project-ref cpgopirrlqivkbtyupkl
```
Document the full list in `PROJECT_CONTEXT.md`. Never print secret values.

**3.4 Deploy:**
```bash
npx supabase functions deploy process-report --project-ref cpgopirrlqivkbtyupkl
```

**PHASE 3 TESTS** (`tests/day9-edge-pipeline.test.ts` — unit-test the
extracted modules with the Gemini and Storage clients mocked):

Positive: a queued report runs through queued→ocr→extracting→analyzing→
complete; `report_date` and `lab_name` are written; `panel_summary` is
derived correctly from matched parameters; `report_parameters` rows are
created with `canonical_value` plaintext and `raw_value` encrypted;
`analyses` row created with model and prompt_version.

Negative: **the Gemini payload contains no PII** — assert the outbound
request body does not contain the patient name, contact number, doctor
name, or lab name present in the fixture (this is the T9 regression
test and is the most important test in this session); a request without
the internal secret returns 401; a report whose status is not `queued`
returns `{skipped:true}` and does not reprocess; Gemini output
containing an invented parameter fails validation; Gemini output
containing a drug name fails validation; Gemini output claiming a
different flag than the code-computed flag is rejected (T8).

Edge: a PDF with zero extractable text fails at the `ocr` stage with a
user-safe message, not a crash; a report with one parameter completes;
a report with 40 parameters completes; a report with no printed date
completes with `report_date = null`; a report from an unknown lab
completes with `lab_name = null`; an email send failure does not change
the report status from `complete`; a duplicate webhook delivery for the
same report is a no-op.

**PHASE 3 PLAYWRIGHT:** upload flow still renders and accepts a file at
both viewports; the processing screen still appears after upload and
polls without console errors; the results page for the one existing
complete report still renders correctly (regression — the new pipeline
must not break already-stored reports).

Gate: 3-part standard + `verify:pii` 22/22 + canary + frozen-parity test
green + full regression. Commit.

---

## PHASE 4 — DATABASE WEBHOOK (auto-trigger, replaces the self-call)

**4.1** New migration creating a trigger that fires the Edge Function
when a report is inserted with `status = 'queued'`:
```sql
-- Uses pg_net (async, non-blocking) so the INSERT never waits.
CREATE OR REPLACE FUNCTION trigger_process_report()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.status = 'queued' THEN
    PERFORM net.http_post(
      url := '<EDGE_FUNCTION_URL>',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-internal-secret', '<SECRET>'
      ),
      body := jsonb_build_object('reportId', NEW.id)
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_report_queued
  AFTER INSERT ON reports
  FOR EACH ROW
  EXECUTE FUNCTION trigger_process_report();
```
Read the Supabase docs pattern before writing this. Confirm `pg_net` is
enabled on the project; enable it if not. Do NOT hardcode the secret in
a committed migration — read it from a Postgres setting or Vault, and
document the setup step in `PROJECT_CONTEXT.md`.

**4.2** Add a manual re-trigger path for operations: keep
`app/api/reports/process/route.ts` but reduce it to a **thin trigger**
that calls the Edge Function and returns immediately. It no longer runs
any pipeline work. This is the "reset and retry a stuck report" tool.

**4.3** Remove the pipeline self-call from `app/api/reports/route.ts`.
The upload route now: validates, stores the file, inserts the report row
with `status='queued'`, and returns. The trigger does the rest.

**PHASE 4 TESTS:**

Positive: inserting a report with `status='queued'` fires the webhook
(assert `net._http_response` receives an entry, or assert the report
transitions out of `queued` within a timeout in a live test); the thin
process route returns 202 and does not itself do pipeline work.

Negative: inserting a report with a status other than `queued` does NOT
fire the webhook; the webhook is not fired on UPDATE (only INSERT), so
a status change does not cause reprocessing; the thin route without the
secret returns 401.

Edge: two rapid inserts fire two independent webhooks and do not
interfere; a webhook delivery to an unreachable function does not block
or roll back the INSERT (pg_net is async — assert the row is still
committed).

**PHASE 4 PLAYWRIGHT:** the upload page still works end to end at both
viewports and returns to the processing screen; zero console errors;
site-coverage 0 orphans.

Gate: 3-part standard + full regression. Commit.

---

## PHASE 5 — REMOVE DOCUMENT AI AND CLEAN UP

**5.1** Delete Document AI entirely:
- Remove `@google-cloud/documentai` from `package.json` and run install
- Delete or fully rewrite `lib/pipeline/ocr.ts` (Document AI client,
  credential parsing, processor config)
- Delete `scripts/test-ocr.ts` or rewrite it to test the new local
  extractor instead
- Remove `DOCAI_PROCESSOR_ID`, `DOCAI_PROCESSOR_LOCATION`,
  `GOOGLE_CLOUD_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS_JSON`
  from `.dev.vars.example` and from `wrangler.toml` if referenced
- Note in `PROJECT_CONTEXT.md` that the Cloudflare secrets can be
  deleted manually (list the exact `wrangler secret delete` commands
  but do NOT run them — the founder decides when)

**5.2** Update `lib/pipeline/run.ts`: either delete it (if fully moved)
or reduce it to a thin client that calls the Edge Function. Whichever
you choose, no Document AI reference may remain.

**5.3** Update every test that referenced Document AI. Rewrite, do not
delete coverage — the equivalent behaviour is now tested against the
local extractor.

**5.4 Verify nothing references the removed code:**
```bash
grep -ri "documentai\|DOCAI\|processDocument" \
  app/ lib/ scripts/ tests/ e2e/ supabase/ \
  --include="*.ts" --include="*.tsx" --include="*.toml" 2>/dev/null
```
Expected: zero hits outside of comments/PROJECT_CONTEXT history notes.

**PHASE 5 TESTS:** the grep above returns no live code references;
`npm run build` is clean; the full vitest suite passes with the rewritten
tests; no test was deleted without an equivalent replacement (state the
before/after test count and explain any decrease).

**PHASE 5 PLAYWRIGHT:** full e2e suite as a regression check after the
Document AI removal — every page still 200s, zero console errors,
site-coverage 0 orphans. A removed dependency must not break any bundle.

Gate: 3-part standard + full regression + the grep in 5.4 returning zero
live references. Commit.

---

## PHASE 6 — DASHBOARD: REPORT HISTORY

**6.1** Rewrite `app/(app)/dashboard/page.tsx` report list. Each report
card shows, in this priority order:
1. **Test date** — `report_date` formatted as "10 Oct 2024". If
   `report_date` is null, show "Uploaded 15 Aug 2026" and label it
   clearly as the upload date — never present an upload date as a test
   date.
2. **Lab name** — or "Lab not identified" when null. Never blank.
3. **Panel summary** — human labels from `panel_summary`, e.g.
   "CBC · Lipid Profile · Thyroid". Cap at 3 with "+2 more".
4. **Flag count** — "2 flagged" / "All within range". Colour + icon +
   text label. Amber for flagged; **red only when a critical flag
   exists**; green tick for all-normal.
5. **Headline value** — the single most clinically relevant flagged
   value, e.g. "LDL Cholesterol 148 mg/dL (High)". Show exactly one, or
   nothing when all normal. Choose by: critical first, then the
   parameter furthest outside its range as a proportion of the range.

Sort by `report_date` descending, falling back to `created_at` for rows
where `report_date` is null.

**6.2** Empty state: a calm prompt to upload the first report, with the
existing CTA styling. No guilt language.

**6.3** If the user has family members, show each member's most recent
report date. Factual only — no completeness score, no gamification.

**PHASE 6 TESTS** (`tests/day9-dashboard.test.ts`):

Positive: a report with `report_date` shows the test date; panel summary
renders human labels; flag count is correct; the headline value picks
the most out-of-range parameter; all-normal shows the green state; sort
order is by `report_date` descending.

Negative: a report with `report_date = null` shows the upload date
**explicitly labelled as upload date** (assert the label text); a report
with `lab_name = null` shows "Lab not identified" and not an empty
string; an all-normal report does NOT render a headline value; the red
token is not used for a non-critical flag (assert).

Edge: zero reports renders the empty state; one report renders without
comparison affordances; a report with no matched parameters shows
"No results could be read" rather than "0 flagged"; a very long lab name
truncates without breaking the card at 390px; mixed rows (some with
`report_date`, some without) sort sensibly.

**PHASE 6 PLAYWRIGHT** (`e2e/day9-dashboard.spec.ts`) at 390×844 and
1280×800: dashboard returns 200 and renders; report cards visible; no
console errors; no horizontal scroll at 390px; tap targets ≥44px;
clicking a card navigates to that report's results page.

Gate: 3-part standard + full regression + site-coverage 0 orphans. Commit.

---

## PHASE 7 — COMPARISON VIEW (last 3 reports, parameter-centric)

**7.1** `app/(app)/dashboard/compare/page.tsx` — compares the user's
**last 3 reports** (fixed; no selector this session).

Layout — parameter-centric, exact numbers:
```
Parameter (unit)   | 10 Oct 2024 | 12 May 2024 | 03 Jan 2024
-------------------|-------------|-------------|-------------
HbA1c (%)          | 7.5  ↓      | 7.6         | 7.9  ↑
LDL Cholesterol    | 148  ↑      | 130         | 142
(mg/dL)            |             |             |
Vitamin D (ng/mL)  | 18   ↓      | 22          | —
```

Rules:
- **One row per parameter**, one column per report, newest column first.
- **Exact `canonical_value`** in each cell — never rounded, never
  reformatted, never a percentage change.
- **Unit shown once**, in the parameter column.
- **Trend arrow** ↑/↓ compares the cell to the **next older column**
  that has a value. Arrow indicates direction only. **The arrow is
  never coloured red or green** — direction is not inherently good or
  bad (lower HbA1c is good; lower HDL is not). Where the parameter has
  a Day-7 `direction` of `higher_is_better` or `lower_is_better`, a
  neutral text label may say "moving toward range" / "moving away from
  range"; where `direction` is `balance`, show the arrow only.
- **Flag styling on the cell**, using the existing colour+icon+label
  system. **Red only for critical.**
- **Missing value** renders as `—` with an accessible label
  ("not tested in this report").
- **Only parameters present in at least one of the three reports** are
  shown. No empty rows.
- **Grouped by panel** (CBC, Lipid, Liver, Kidney, Thyroid, Diabetes,
  Vitamins, Iron, …), each group collapsible. Groups containing a
  flagged value are expanded by default; all-normal groups collapsed.
- **Mobile:** the table scrolls horizontally **inside its own
  container** with the parameter column sticky. The page itself must
  not scroll horizontally at 390px.
- A short plain-language note above the table: values come from each
  lab's own report, and ranges can differ between labs, so compare with
  your doctor [CLSI, C28-A3].

**7.2** Entry points: a "Compare last 3 reports" action on the dashboard
(visible only when the user has ≥2 reports) and a link from any results
page. **The page must be reachable from the nav/dashboard within two
clicks** — site-coverage must show 0 orphans.

**7.3** Access control: only the owner's reports. Reuse the existing RLS
patterns. A user with fewer than 2 reports sees a calm explanation
instead of an empty table.

**7.4 Page metadata (app page, not marketing).** The compare page is
authenticated so it must be `noindex, nofollow` and excluded from
`sitemap.ts` and `llms.txt`. It still needs: exactly one `<h1>`
("Compare your last 3 reports"), a `<title>` using `brand.name`, and a
meta description for browser/tab clarity — but no JSON-LD, no
`FAQPage`, no keyword targeting, because it is not an SEO surface.
Confirm the same for the dashboard changes in Phase 6: `noindex`, absent
from sitemap, but **reachable in the signed-in nav so site-coverage
counts zero orphans**.

**PHASE 7 TESTS** (`tests/day9-compare.test.ts`):

Positive: three reports produce three columns, newest first; a parameter
present in all three shows three values; exact values are rendered
unmodified (assert "7.5" renders as "7.5", not "7.50" or "8"); the trend
arrow points down when the newer value is lower; grouping by panel is
correct; a group containing a flagged value is expanded by default.

Negative: a parameter missing from one report shows `—` in that column
and does not shift other columns; the arrow carries no red/green token
(assert); a non-critical flag does not use the critical-red token; a
user cannot see another user's reports (RLS assertion); percentage
change is never rendered (assert the string "%" appears only as a unit,
never as a delta).

Edge: exactly 2 reports renders 2 columns without breaking layout;
1 report shows the "need at least two reports" state; more than 3
reports uses only the newest 3; two reports with the **same**
`report_date` both render with a distinguishing label; a parameter whose
value is identical across reports shows no arrow; a report with
`report_date = null` is labelled by upload date in the column header;
40+ parameters render grouped without the page scrolling horizontally
at 390px.

**PHASE 7 PLAYWRIGHT** (`e2e/day9-compare.spec.ts`) at 390×844 and
1280×800: the page returns 200; exactly one h1; the table renders as a
real `<table>` with `<th>`; the parameter column is sticky while the
table scrolls horizontally on mobile; **the page has no horizontal
scroll at 390px**; group expand/collapse works on click; no console
errors; the page is reachable by clicking from the dashboard (navigate
by clicking, not by URL).

Gate: 3-part standard + full regression + site-coverage 0 orphans. Commit.

---

## PHASE 8 — DOWNSTREAM TOUCHPOINTS SWEEP

Every one of these must be checked and fixed. State the outcome of each
in the final report.

**8.1 Processing screen** (`app/(app)/results/[id]/processing.tsx`) —
the stage names still map to the same statuses (`queued`, `ocr`,
`extracting`, `analyzing`). Verify explicitly:
- The narration still matches each status
- Polling continues to work (Supabase Realtime obeys RLS and cannot
  deliver anon reports — the polling GET is the backstop and must stay)
- The DB webhook adds a small delay before `status` leaves `queued`;
  confirm the screen does not show an error during that window
- The 90-second "taking longer than usual" state still appears and its
  copy is still accurate. **Do not remove it.** If the Edge Function
  routinely takes longer than 90 seconds in the Phase 9 live test,
  raise the threshold to match reality rather than leaving copy that
  fires on every successful run
- Add a hard client-side stop: after 5 minutes, stop polling and show
  the "check back later" state with a link to the dashboard, so the
  page does not poll forever on a genuinely failed report

**8.2 Results page** — reads from the DB, so it should be unchanged.
Verify it renders correctly for a report produced by the new pipeline,
including the Day-7 `inPlainWords`, direction chip and grouped questions.

**8.3 Emails** — the post-analysis emails now fire from the Edge
Function. Confirm: the analysis-ready email is sent only for
authenticated users with email consent; a send failure does not change
the report status; the sender uses `brand.emailSender`.

**8.4 Cost tracking** — `tokens_in`/`tokens_out`/`cost_usd` still
recorded. Note in PROJECT_CONTEXT that Document AI per-page cost is
gone and token counts now reflect Gemini only.

**8.5 `/privacy-first` page** — the 7-step data-flow section names
Document AI. It must be rewritten to describe the new flow accurately:
the PDF is stored in Supabase (Mumbai), text is extracted **on our own
server with no third-party service**, identifiers are removed before
anything is sent to the AI, and only anonymous numbers go to Gemini
under business API terms. This is a **stronger** privacy claim than
before — state it plainly and honestly, without any banned absolute.
Keep the "what we will never claim" section intact.

**8.6 PROJECT_CONTEXT.md** — rewrite the architecture section:
- The pipeline now runs in a Supabase Edge Function, not a Worker
- Why: `ctx.waitUntil()` does not extend Worker lifetime (evidence:
  CPU 84–137ms, wall 89ms–2.79s vs 29s OCR requirement)
- Document AI removed; Gemini is the only AI service
- Text extraction is local and free
- The frozen-parity rule for `pii-strip.ts` and `flagging.ts`
- The DB webhook trigger and how to re-trigger a stuck report
- New env/secret list for the Edge Function
- New numbered lessons

**8.7 llms.txt / sitemap** — add the new `/dashboard/compare` route if
it should be indexed (it should NOT — it is an authenticated app page;
confirm it is `noindex` and excluded from the sitemap, but still
reachable in the nav for logged-in users and therefore not an orphan).

Gate: every item above addressed and stated. Commit.

---

## PHASE 9 — FULL SWEEP, LIVE END-TO-END, DEPLOY

**9.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary — MUST NOT REGRESS
npm run verify:content    # 0/0
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # all specs incl. site-coverage 0 orphans
npm run build
```

**9.2 Deploy both halves:**
```bash
npx supabase functions deploy process-report --project-ref cpgopirrlqivkbtyupkl
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**9.3 LIVE END-TO-END TEST — the real gate for this session.**

Reset the known stuck report and let the webhook drive it:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('reports').update({ status: 'queued', failure_stage: null })
  .eq('id', '0db36264-0940-4470-adfa-8940914e7d2f')
  .then(({ error }) => console.log(error || 'reset'));
"
```
Wait 90 seconds, then:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('reports')
  .select('id,status,failure_stage,report_date,lab_name,panel_summary,model_used,tokens_in,tokens_out')
  .eq('id','0db36264-0940-4470-adfa-8940914e7d2f').single()
  .then(({ data, error }) => console.log(error || JSON.stringify(data, null, 2)));
"
```
**Required result: `status: "complete"`.** Paste the full row as
evidence. If it is not complete, read the Edge Function logs
(`npx supabase functions logs process-report`), diagnose the real error,
fix, redeploy, and retry. Do not proceed until it completes.

Then verify the stored parameters:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('report_parameters')
  .select('raw_name,canonical_value,unit,flag,ref_low,ref_high')
  .eq('report_id','0db36264-0940-4470-adfa-8940914e7d2f')
  .then(({ data, error }) => console.log(error || JSON.stringify(data, null, 2)));
"
```
Paste the output. Cross-check at least three values against the known
sample report (HbA1c 6.9, LDL 102, Haemoglobin 15.1). **If the extracted
numbers do not match the source document, that is a correctness failure
and must be fixed before this session is considered done.**

**9.4 Fresh upload test through the browser** at
`https://aihealthlens.usdvisionai.workers.dev/upload`:
upload a real report, confirm the processing screen advances through the
stages and the results page renders real values. Paste the resulting
report id and status.

**9.5** Write `DAY9_REPORT.md`:
- Phase table with test counts
- Before/after architecture diagram (text)
- The downstream touchpoint inventory from Phase 0.3 with the outcome
  of each
- Live E2E evidence: the complete report row and the parameter values
- Confirmation that `verify:pii` is still 22/22 and the frozen-parity
  test passes
- Extraction accuracy notes: which values matched the source document
  and any that did not
- Timing: how long the Edge Function took end to end
- Open items

**9.6** Commit and push to develop.

---

## LAUNCH

```bash
cd ~/Development/ai-healthlens
caffeinate -is claude --dangerously-skip-permissions
```
Paste:
```
Read prompts/DAY9.md carefully and execute it completely, PHASE 0
through PHASE 9. Do not ask for approval.
```
