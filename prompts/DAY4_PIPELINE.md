# AI HealthLens — Day 4 Pipeline Prompt

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–8
sequentially. Do not skip ahead. Do not ask for approval at any point.

---

## GLOBAL RULES (apply to every single action)

**Read PROJECT_CONTEXT.md first** — every decision. Read `lib/types.ts`,
`app/globals.css`, `locales/en.json`, `lib/pipeline/pii-strip.ts` (to
understand the allowlist — DO NOT edit it).

**Commit after every numbered milestone.**

**Test-fix-retest protocol.** Run tests after every phase. On failure:
diagnose from the actual error, fix, rerun. After 5 genuine attempts, log
in PROJECT_CONTEXT.md Open items and continue. Never delete or weaken a test.

**FROZEN files — never edit:**
- `lib/pipeline/pii-strip.ts` — allowlist constructor, human-reviewed
- `lib/pipeline/scrub.ts` — narrative scrubber
- `lib/pipeline/flagging.ts` — deterministic flagging
- `supabase/migrations/` — all migrations
- `app/(marketing)/page.tsx` and all marketing/legal pages

**Workers filesystem rule (Lesson #7):** Never use `readFileSync` or
any Node filesystem API in pages/routes/components.

**Medical safety rules (absolute):**
- No diagnosis — never "you have", "you are suffering from"
- No treatment or medication recommendations — no drugs, no doses
- No alarmist language — calm, informational, "worth discussing with your doctor"
- No invented parameter names or ranges
- Critical values (`critical_low/critical_high`) → urgent-care callout leads,
  lifestyle sections suppressed for that parameter
- Safety information is never paywalled

**Gemini model aliases (Lesson #4):** use `gemini-flash-latest` and
`gemini-pro-latest` — the `1.5-*-latest` ids are retired on v1beta.

---

## PHASE 0 — PRE-SETUP

**0.1** Read `PROJECT_CONTEXT.md` fully. Read `lib/types.ts`. Read
`lib/pipeline/pii-strip.ts` (understand the allowlist shape — do not edit).
Read `lib/ai/index.ts`, `lib/ai/providers/gemini.ts`, `lib/ai/router.ts`.
Read `app/(app)/results/[id]/page.tsx`. Read `app/(app)/results/[id]/processing.tsx`.
These reads are mandatory before writing a single line.

**0.2** Verify `@google-cloud/documentai` is installed:
```bash
node -e "require('@google-cloud/documentai')" 2>/dev/null && echo "installed" || echo "missing"
```
If missing: `npm install @google-cloud/documentai`.

**0.3** Verify the service account JSON is in `.dev.vars`:
```bash
grep -c "GOOGLE_APPLICATION_CREDENTIALS_JSON" .dev.vars && echo "present" || echo "MISSING"
```
If missing: the pipeline cannot run. Do not proceed until it is present.

**0.4** Verify all required env vars are present in `.dev.vars`:
```bash
for key in GOOGLE_APPLICATION_CREDENTIALS_JSON DOCAI_PROCESSOR_ID DOCAI_PROCESSOR_LOCATION GOOGLE_CLOUD_PROJECT_ID GEMINI_API_KEY FIELD_ENCRYPTION_KEY; do
  grep -q "^$key=" .dev.vars && echo "✓ $key" || echo "✗ MISSING: $key"
done
```
All must show ✓ before proceeding.

**0.5** Add these to `.dev.vars.example` (key names only):
```
GOOGLE_APPLICATION_CREDENTIALS_JSON=
DOCAI_PROCESSOR_ID=
DOCAI_PROCESSOR_LOCATION=
GOOGLE_CLOUD_PROJECT_ID=
```

Commit setup. Begin Phase 1.

---

## PHASE 1 — DOCUMENT AI OCR MODULE

**1.1 `lib/pipeline/ocr.ts`** — real Document AI integration.

```ts
// Authenticates using the service account JSON from
// GOOGLE_APPLICATION_CREDENTIALS_JSON env var.
// Sends the document to the Form Parser processor.
// Returns structured OCR output with confidence scores.
// Never logs the document content or any health data.
// Deletes the intake file from Supabase Storage immediately after
// successful extraction (belt-and-suspenders with the TTL).
```

Implementation:
- Parse `GOOGLE_APPLICATION_CREDENTIALS_JSON` from env (it's a JSON string —
  parse it, use as credentials). Never write it to disk (Workers rule).
- Use `@google-cloud/documentai` `DocumentProcessorServiceClient` with the
  parsed credentials object directly (not from a file path).
- Processor name format:
  `projects/${GOOGLE_CLOUD_PROJECT_ID}/locations/${DOCAI_PROCESSOR_LOCATION}/processors/${DOCAI_PROCESSOR_ID}`
- Accept: `{ fileBuffer: Buffer, mimeType: string, reportId: string }`
- Send to Document AI via `processDocument`
- Return: `OcrResult` type:
```ts
interface OcrResult {
  rawText: string;           // full document text
  pages: OcrPage[];
  avgConfidence: number;     // average across all tokens
}
interface OcrPage {
  pageNumber: number;
  tables: OcrTable[];
  formFields: OcrFormField[];
}
interface OcrTable {
  headers: string[];
  rows: string[][];
  confidence: number;
}
interface OcrFormField {
  name: string;
  value: string;
  confidence: number;
  boundingBox?: string;      // source location for audit
}
```
- After successful extraction: delete the file from the intake bucket using
  the service-role Supabase client. Log deletion success/failure but do not
  crash the pipeline on deletion failure (TTL is the backstop).
- On Document AI error: throw with the report ID in the message so the
  pipeline can set `failure_stage = 'ocr'` and `status = 'failed'`.
- Store an encrypted snapshot in `ocr_snapshots` table:
  `encrypted_text = encrypt(ocrResult.rawText)` using `lib/crypto/fields.ts`;
  `purge_after = now() + 30 days`. This is for reproducibility only.

**1.2 `scripts/test-ocr.ts`** (tsx-runnable, manual test only):
Takes a PDF file path as argument, runs it through OCR, prints the
extracted form fields and tables. Used to verify the processor works
before running the full pipeline. Run it with one of your sample reports.

**PHASE 1 TESTS** (`tests/phase1-ocr.test.ts`):

Positive:
- `parseCredentials(validJsonString)` returns an object with `client_email`
- OCR result type has correct shape (mock the Document AI client)
- `avgConfidence` computed correctly from mocked token confidences
- Snapshot encryption: `encrypt(decrypt(x)) === x` for the raw text

Negative:
- `parseCredentials("")` throws a clear error
- `parseCredentials("not json")` throws a clear error
- OCR module with missing `GOOGLE_APPLICATION_CREDENTIALS_JSON` throws on init
- Document AI API error sets `failure_stage = 'ocr'`, does not expose internal error

Edge:
- Empty document returns `avgConfidence = 0` and empty arrays (no crash)
- Document with no form fields but with tables → tables extracted correctly
- Very long rawText (50KB) encrypts and stores correctly

Gate: tests green. Run `scripts/test-ocr.ts` with a real PDF sample and
paste the output as evidence — confirm form fields and tables are extracted.
Commit.

---

## PHASE 2 — EXTRACTION + CANONICALIZATION

**2.1 `lib/pipeline/extract.ts`** — converts OCR output to CandidateRows.

Lab reports have two structural patterns:
- **Table pattern**: parameter name in column 1, value in column 2, unit
  in column 3, range in column 4 (most SRL/Thyrocare/Apollo reports)
- **Form field pattern**: "Hemoglobin: 14.2 g/dL" as a key-value pair

Strategy:
1. Try table extraction first (most reliable for structured lab reports)
2. Fall back to form field extraction
3. Fall back to regex extraction from rawText as last resort

```ts
export function extractCandidateRows(ocrResult: OcrResult): CandidateRow[]
```

For each extracted row:
- `rawName`: parameter name as printed
- `rawValue`: value string as printed
- `unit`: unit as printed (may be empty)
- `printedRangeLow/High`: parsed from the printed range column/field
- `confidence`: from the OCR token confidence
- `sourceLocation`: `"page:${n}, table:${t}, row:${r}"` or `"formField:${name}"`
- `qualityFlags`: array of issues found e.g. `["low_confidence", "missing_unit",
  "missing_range", "value_not_numeric"]`

Quality checker (inline, not a separate module):
- If `confidence < 0.6`: add `"low_confidence"` to qualityFlags
- If unit is empty: add `"missing_unit"`
- If range couldn't be parsed: add `"missing_range"`
- If value doesn't parse to a number: add `"value_not_numeric"`
- Rows with `"value_not_numeric"` are returned but marked — the PII stripper
  will drop them (it only passes numeric values)

**2.2 `lib/pipeline/canonicalize.ts`** — matches raw names to the
parameter dictionary.

```ts
export async function canonicalizeRows(
  rows: CandidateRow[],
  supabase: SupabaseClient
): Promise<ParameterMatch[]>
```

Where `ParameterMatch` extends `CandidateRow` with:
```ts
interface ParameterMatch extends CandidateRow {
  parameterId: string | null;     // null = unmatched
  canonicalName: string | null;
  category: string | null;
  canonicalUnit: string | null;
  conversionFactor: number | null;
  canonicalValue: number | null;  // after unit conversion
  refLow: number | null;
  refHigh: number | null;
  criticalLow: number | null;
  criticalHigh: number | null;
  refSource: string;              // 'printed_range' | 'ICMR' | 'WHO' | 'none'
  flag: Flag;
  matchMethod: 'exact' | 'synonym' | 'fuzzy' | 'unmatched';
}
```

Match ladder (in order):
1. **Exact synonym match**: normalize rawName (lowercase, strip punctuation,
   collapse spaces), check against `parameter_synonyms` table
2. **Fuzzy match**: use `fastest-levenshtein` distance ≤ 2 on normalized names
3. **Unmatched**: `parameterId = null`, `matchMethod = 'unmatched'`

For matched rows:
- Look up `reference_ranges` for this parameter (region-aware: India user →
  ICMR first; global → WHO/US-standard first; fallback to printed range)
- Apply `computeFlag` from `lib/pipeline/flagging.ts` (FROZEN — import only)
- Apply unit conversion from `unit_conversions` table if needed

For unmatched rows:
- Still include in the result with `flag = 'unparsed'`
- Use the printed range if available
- These display to the user with the raw name and the lab's own printed range

**PHASE 2 TESTS** (`tests/phase2-extraction.test.ts`):

Positive:
- Table extraction from mock OCR output with standard lab report structure
  returns correct CandidateRows
- Form field extraction from mock OCR output returns correct rows
- "Hemoglobin" rawName matches `Hemoglobin` canonical exactly
- "Hb" matches `Hemoglobin` via synonym
- "haemoglobin" (normalized) matches via synonym
- Fuzzy match: "Haemoglob1n" (typo) matches `Hemoglobin` with distance ≤ 2
- Unit conversion: mmol/L → mg/dL for glucose applies correctly
- ICMR range used for Indian region user
- WHO range used for global user

Negative:
- "XYZ123" rawName returns `matchMethod = 'unmatched'`
- Row with non-numeric value gets `"value_not_numeric"` quality flag
- Row with confidence < 0.6 gets `"low_confidence"` quality flag
- Missing printed range → `refSource = 'none'`

Edge:
- Empty rawName → dropped (not in output)
- rawValue of "0" (valid zero) → accepted, not treated as empty
- rawValue of "< 0.5" (less-than prefix common in labs) → parsed as 0.5
- rawValue of ">200" (greater-than prefix) → parsed as 200
- Duplicate parameter names in same report → both kept (user had two tests)

Gate: all tests green. Commit.

---

## PHASE 3 — GEMINI ANALYSIS PROMPT

This is the most important phase. The prompt determines the quality of every
analysis. Read the existing `lib/ai/providers/gemini.ts` and `lib/ai/index.ts`
before writing anything.

**3.1 `prompts/analysis-v1.ts`** — the versioned system prompt.

The prompt must be structured for **prompt caching** (the static system
prompt is the bulk of tokens; the dynamic part is only the parameter data).

```ts
export const ANALYSIS_SYSTEM_PROMPT = `...` // static, cache-eligible
export const ANALYSIS_PROMPT_VERSION = 'v1'
```

System prompt design (write this carefully — it governs every analysis):

```
You are a health information assistant helping people understand their lab
report results. You provide clear, calm, plain-language explanations that
help people prepare better questions for their doctor.

WHAT YOU DO:
- Explain what each measured parameter is and what it does in the body
- Describe what the result value suggests in the context of the lab's
  printed reference range
- Provide lifestyle context (diet, exercise, sleep) relevant to the parameter
- Generate specific, useful questions the person can bring to their doctor

WHAT YOU NEVER DO:
- Never diagnose a medical condition
- Never recommend a specific medication, supplement dose, or treatment
- Never use alarming language — stay calm and informational
- Never say "you have [disease]" or "this indicates [condition]"
- Never invent reference ranges — you receive them as input
- Never contradict the flag (high/low/normal) computed from the reference range

TONE: Calm, clear, encouraging. Like a knowledgeable friend explaining a
report — not a doctor giving a diagnosis, not a frightening alert system.
A slightly-high result is "worth a conversation with your doctor", not an
emergency.

OUTPUT: Respond ONLY with valid JSON matching this exact schema:
{
  "summary": "string — 2-3 calm sentences summarizing the overall picture",
  "urgentCare": boolean,
  "parameters": [
    {
      "canonicalName": "string — exactly matching the input name",
      "whatItMeasures": "string — 1-2 sentences: what this parameter is",
      "whatYourValueMeans": "string — calm explanation of this specific value in context of the range",
      "lifestyle": {
        "diet": ["string"],
        "exercise": ["string"],
        "sleep": ["string"],
        "other": ["string"]
      },
      "questionsForDoctor": ["string — specific, actionable question"]
    }
  ],
  "overallLifestyle": {
    "diet": ["string"],
    "exercise": ["string"],
    "sleep": ["string"]
  },
  "doctorDiscussionPoints": ["string — overall questions based on the full report"]
}

CRITICAL: urgentCare must be true ONLY if any parameter has flag
critical_low or critical_high. For all other flags, urgentCare is false.
```

**3.2 User prompt template** (the dynamic part sent per report):

```ts
export function buildUserPrompt(params: {
  ageRange: string;
  sex: string;
  knownConditions: string[];
  region: string;  // "IN" | "GLOBAL"
  parameters: Array<{
    canonicalName: string;
    value: number;
    unit: string;
    refLow: number;
    refHigh: number;
    refSource: string;
    flag: string;
    criticalLow?: number;
    criticalHigh?: number;
  }>;
}): string
```

The user prompt includes:
- Age range and sex (from SanitizedContext — no raw DOB or name)
- Known conditions (from the allowlist only)
- Region (for dietary context: India → include Indian food/lifestyle context;
  Global → general/Mediterranean context)
- Each parameter: name, value with unit, "Lab's reference range: X–Y (source)",
  flag, and critical bounds if present

Include this instruction in the user prompt:
```
For Indian users: include India-specific dietary context where relevant
(e.g. dal, sabzi, roti portions for fiber; ghee moderation for lipids).
For global users: use general/Mediterranean dietary context.
Region: ${region}
```

**3.3 Update `lib/ai/index.ts`** — replace the mock `analyzeReport` with
the real implementation:

```ts
export async function analyzeReport(
  matches: ParameterMatch[],
  ctx: SanitizeInput,
  avgConfidence: number,
  region: string
): Promise<AnalysisOutput>
```

Steps:
1. Build `SanitizedContext` using `buildSanitizedContext` from
   `lib/pipeline/pii-strip.ts` (FROZEN — import and use, never edit)
2. Route model using `routeModel(avgConfidence)` from `lib/ai/router.ts`
3. Build the user prompt using `buildUserPrompt`
4. Call Gemini with system prompt + user prompt
5. Parse and validate the JSON response:
   - Must be valid JSON
   - Must match `AnalysisOutput` schema
   - Parameter names must match the input set (no invented names)
   - Banned patterns: scan for diagnosis phrases ("you have", "you are
     suffering from", "this indicates you have", disease-name assertions),
     medication/dosage patterns (drug-name + mg/IU regex), alarmist language
   - `urgentCare` must be true if and only if any parameter has
     `critical_low` or `critical_high` flag
   - If validation fails: one retry with corrective instruction; if still
     fails: mark analysis as failed (status = 'failed',
     failure_stage = 'analysis'), never show invalid output
6. Record `model_used`, `tokens_in`, `tokens_out`, `cost_usd` on the
   `reports` row (estimate cost: flash ~₹0.15/1K tokens, pro ~₹0.75/1K)

**PHASE 3 TESTS** (`tests/phase3-analysis.test.ts`):

Positive:
- `buildUserPrompt` with Indian region includes Indian food context
- `buildUserPrompt` with global region includes Mediterranean context
- Valid Gemini response passes validation
- `urgentCare: true` when a `critical_high` parameter is present
- `urgentCare: false` when all parameters are `normal` or `borderline`
- All returned parameter names match the input canonical names exactly

Negative:
- Response with invented parameter name ("MadeUpMarker") fails validation
- Response containing "you have diabetes" fails banned-pattern scan
- Response containing "take metformin 500mg" fails dosage scan
- Response with `urgentCare: false` but a `critical_high` parameter fails
- Invalid JSON response triggers one retry then marks failed

Edge:
- Empty parameters list returns a valid summary-only response
- All-normal parameters → summary is encouraging not clinical
- Single parameter report → valid response with one parameter entry
- Very long conditions list is truncated to allowlist safely
- Gemini returns extra fields in JSON → ignored gracefully (not a crash)

Gate: all tests green. Commit.

---

## PHASE 4 — PIPELINE ORCHESTRATOR

**4.1 `lib/pipeline/run.ts`** — the main pipeline function that wires all
stages together. This is called by the API route / Cloudflare Queue consumer.

```ts
export async function runPipeline(reportId: string): Promise<void>
```

Stages and status transitions:
```
queued → ocr → extracting → analyzing → complete | failed
```

Each stage:
1. Read current report status — if not the expected previous status, it's
   a retry of a completed stage → skip (idempotency)
2. Update status to the new stage
3. Execute the stage
4. On success: continue to next stage
5. On failure: set `status = 'failed'`, `failure_stage = <stage>`,
   write a user-safe error message; refund any usage credit; stop

Full flow:
```
1. Fetch report row (owner_id, report_type, member_id)
2. Download file from intake bucket
3. Update status → 'ocr'
4. Run OCR (lib/pipeline/ocr.ts) → OcrResult
5. Delete original file from intake bucket
6. Store encrypted OCR snapshot
7. Update status → 'extracting'
8. Extract CandidateRows (lib/pipeline/extract.ts)
9. Canonicalize (lib/pipeline/canonicalize.ts) → ParameterMatch[]
10. Build SanitizedContext (lib/pipeline/pii-strip.ts — FROZEN)
11. Determine region (lib/region.ts)
12. Update status → 'analyzing'
13. Run analysis (lib/ai/index.ts) → AnalysisOutput
14. Validate output (inline validation from Phase 3)
15. Write results to DB (Phase 7 handles this)
16. Update status → 'complete'
17. Trigger post-completion actions (Phase 7)
```

Error handling per stage:
- OCR failure: `failure_stage = 'ocr'`; user message: "We had trouble
  reading this report. Please try uploading a clearer image."
- Extraction failure: `failure_stage = 'extraction'`; user message: "We
  couldn't extract results from this report format."
- Analysis failure: `failure_stage = 'analysis'`; user message: "We had
  trouble analyzing this report. Please try again."
- All failures: refund the usage_event credit if one was created.

**4.2 `app/api/reports/process/route.ts`** — POST endpoint that triggers
the pipeline for a report. Called by the Queue consumer (or directly for
local testing without a Queue).

Validates:
- `INTERNAL_API_SECRET` header
- Report exists and status is 'queued'
- Calls `runPipeline(reportId)`

Also update `app/api/reports/route.ts` POST handler: after creating the
report row, call the process endpoint (self-call with the internal secret)
rather than waiting for a Queue message. This makes the pipeline work
without provisioning a real Cloudflare Queue in development.

Add `// TODO: replace self-call with Queue message when Cloudflare Queue
is provisioned (see wrangler.toml commented placeholder)`

**PHASE 4 TESTS** (`tests/phase4-pipeline.test.ts`):

Positive:
- Pipeline with all stages mocked runs through queued→complete
- Idempotency: running the pipeline on a 'complete' report is a no-op
- Usage credit refunded on analysis failure
- OCR snapshot created and encrypted

Negative:
- Pipeline on a non-existent report ID throws early (no DB write)
- OCR stage failure sets `failure_stage = 'ocr'`, not a crash
- Analysis validation failure sets `failure_stage = 'analysis'`
- Internal process route without the secret header returns 401

Edge:
- Pipeline interrupted mid-run (mock stage failure at each point) →
  correct `failure_stage` in each case
- Duplicate pipeline trigger for same report → second call is no-op
  (idempotency check at the top)

Gate: all tests green. Run a real end-to-end test with a sample PDF:
```bash
# In one terminal:
npm run dev
# In another:
curl -X POST http://localhost:3000/api/reports \
  -F "file=@/path/to/sample-report.pdf"
```
Paste the response and then the report status after 30 seconds.
Commit.

---

## PHASE 5 — RESULTS PAGE: REAL DATA

Read `app/(app)/results/[id]/page.tsx` fully before editing.

**5.1** Replace the mock data import with real data from the database:

```ts
// Remove: import { MOCK_REPORT_PARAMETERS, MOCK_SUMMARY } from '@/fixtures/mock-report'
// Replace with: fetch from reports + report_parameters + analyses tables
```

The results page server component:
1. Fetch the `reports` row for this ID
2. If `status !== 'complete'`: show processing screen (already built)
3. If `status === 'failed'`: show the failure message from the report row
4. Fetch `report_parameters` for this report (all rows)
5. Fetch the latest `analyses` row for this report
6. Decrypt any encrypted fields using `lib/crypto/fields.ts`
7. Build the display using real data

Keep `fixtures/mock-report.ts` — it's still used by tests. The results
page no longer imports it for display; it fetches from DB. Add a comment:
`// fixtures/mock-report.ts is used by tests only — not imported here`

RLS: authenticated users see their own reports; anon users can see reports
where `owner_id IS NULL` (session-only mode). The existing RLS handles this.

**5.2** If the `analyses` output JSON contains a `parameters` array from
Gemini, merge it with the `report_parameters` rows (match on `canonicalName`)
to get the full display:
- Flag and range: from `report_parameters` (deterministic, trusted)
- Explanation text: from `analyses.output` (AI-generated)
- Doctor questions: from `analyses.output`

This separation is important: the AI never determines the flag or range —
only the explanatory text.

**PHASE 5 TESTS** (`tests/phase5-results.test.ts`):

Positive:
- Results page with real DB data renders correctly (mock the DB calls)
- Deterministic flag from `report_parameters` overrides any AI flag
- `urgentCare: true` in analysis output triggers urgent callout
- Unmatched parameters (no canonical name) display with raw name + printed range

Negative:
- Results page for another user's report returns 403
- Results page for non-existent report returns 404
- Corrupted/invalid `analyses.output` JSON shows error state gracefully

Edge:
- Report with mix of matched and unmatched parameters renders both
- Report with all unmatched parameters renders gracefully
- Report where analysis failed shows failure state, not crash

Gate: all tests green. Commit.

---

## PHASE 6 — PROCESSING SCREEN: REAL STATUS

Read `app/(app)/results/[id]/processing.tsx` fully before editing.

**6.1** Remove the mock completion:
```ts
// REMOVE THIS ENTIRE BLOCK:
// if (pollCount >= 5) {
//   await supabase.from('reports').update({ status: 'complete' })...
//   // TODO: remove mock completion...
// }
```

**6.2** Replace with real Supabase Realtime subscription:
```ts
// Subscribe to the reports row for this ID
// On status change → update the UI stage
// On 'complete' → navigate to /results/<id>
// On 'failed' → show the failure message
```

Stage mapping (drive the narrated stages from real status):
- `queued` → "Preparing your report…"
- `ocr` → "Reading your report…"
- `extracting` → "Finding your results…"
- `analyzing` → "Checking against your lab's reference ranges… Preparing your explanation…"
- `complete` → fade out, navigate
- `failed` → show calm error with user-safe message from the report row

Keep the 90-second timeout: if still processing after 90s, show "Taking
longer than usual — you can leave this page and check back later."

**PHASE 6 TESTS** (`tests/phase6-processing.test.ts`):

Positive:
- Status `ocr` shows "Reading your report…"
- Status `analyzing` shows the analysis stage message
- Status `complete` triggers navigation
- Status `failed` shows the user-safe message

Negative:
- No mock completion block exists (grep for "TODO: remove mock" → zero hits)
- Realtime subscription cleaned up on unmount (no memory leak)

Edge:
- 90-second timeout shows the "check back later" state
- Network reconnect after disconnect re-subscribes correctly

Gate: tests green. Commit.

---

## PHASE 7 — POST-ANALYSIS: STORE + ENCRYPT + EMAIL

**7.1 `lib/pipeline/store.ts`** — writes the analysis results to the DB.

```ts
export async function storeResults(params: {
  reportId: string;
  ownerId: string | null;
  matches: ParameterMatch[];
  analysisOutput: AnalysisOutput;
  modelUsed: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  promptVersion: string;
}): Promise<void>
```

Steps:
1. For each `ParameterMatch`, insert into `report_parameters`:
   - **Encrypt** `raw_value` using `lib/crypto/fields.ts` `encrypt()`
   - Store both `raw_value` (encrypted) and `canonical_value` (plaintext
     numeric — needed for trend calculations)
   - Store all other fields as-is (canonical name, flag, ranges are not PII)
2. Insert into `analyses`:
   - `output`: the full `AnalysisOutput` JSON
   - `model`: modelUsed
   - `prompt_version`: promptVersion
3. Update `reports` row: `model_used`, `tokens_in`, `tokens_out`, `cost_usd`
4. If `ownerId` is not null and the user has `longitudinal_storage` consent:
   - Create a `usage_events` row (`kind = 'report_analysis'`)
5. Write to `audit_log`: `action = 'report_analyzed'`, `target_table = 'reports'`

**7.2** Wire the post-analysis emails (fire-and-forget, never await in
the pipeline critical path):

After storing results:
- If authenticated user: send `analysis-ready` email via the internal
  `/api/email/send` endpoint. Pass the overall summary and a link to the
  results page. Never include individual parameter values in the email.
- If user has `longitudinal_storage` consent AND this is their first report
  with that consent: send `report-saved` email.

**7.3 Update `lib/pipeline/run.ts`** to call `storeResults` after the
analysis step (wire Phase 7 into the Phase 4 orchestrator).

**PHASE 7 TESTS** (`tests/phase7-store.test.ts`):

Positive:
- `storeResults` inserts correct number of `report_parameters` rows
- `raw_value` is stored encrypted (`isEncrypted(stored_value) === true`)
- `canonical_value` is stored as plaintext number (for trends)
- `analyses` row created with correct `model` and `prompt_version`
- `usage_events` row created for authenticated user with consent
- Audit log entry created

Negative:
- `storeResults` with `ownerId = null` does not create `usage_events`
- User without `longitudinal_storage` consent does not get `usage_events`
- Email failure does not crash the pipeline (fire-and-forget confirmed)

Edge:
- Unmatched parameters (no `parameterId`) stored with `parameter_id = null`
- Zero parameters → `analyses` row still created (with empty parameters array)
- Duplicate store call (idempotent) → upsert, not duplicate rows

Gate: all tests green. Commit.

---

## PHASE 8 — FULL SWEEP + DEPLOY

**8.1** Run the complete test sequence. Fix any regression before proceeding:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii
npm run verify:content
npm run verify:rls
npm run test:e2e
npm run build
```

`verify:pii` must still show 22/22 + canary — nothing in today's pipeline
work should affect it since we only called (never edited) `pii-strip.ts`.
`verify:content` must show 0/0 — no banned medical terms in any output.

**8.2 End-to-end test with a real PDF** (the most important gate of Day 4):
```bash
npm run dev
```
Then upload a real lab report PDF through the UI at `http://localhost:3000/upload`.
Watch the processing screen cycle through stages. When complete:
- Verify the results page shows real extracted values (not mock data)
- Verify the parameter names match what's on the PDF
- Verify the overall summary count is correct
- Verify at least one non-mock explanation from Gemini is present
- Verify no diagnosis language appears in the output

Paste the results page URL and a screenshot description of what rendered.

If extraction is poor (low recall): check `scripts/test-ocr.ts` output to
understand what Document AI extracted. Log issues in PROJECT_CONTEXT.md as
numbered lessons for the accuracy harness to address later.

**8.3** Update `PROJECT_CONTEXT.md`:
- Day 4 architectural decisions: Document AI integration (service account
  auth from env, not file), extraction strategy (table-first, form-field
  fallback, regex last resort), Gemini prompt version v1, pipeline
  orchestrator pattern, field encryption on raw_value
- New numbered lessons from real failures today
- Updated runbook: add `npm run dev` + curl test command
- Updated open items: accuracy harness (pending ground truth labels),
  Cloudflare Queue provisioning, OpenAI fallback key

**8.4** Deploy:
```bash
npm run cf:build && npm run cf:deploy
```
Verify on the deployed URL:
- Upload a PDF → processing screen shows real stages
- Results page shows real data
- No 500 errors

**8.5** Write `DAY4_PIPELINE_REPORT.md`:
```
# AI HealthLens — Day 4 Pipeline Report

Deployed: https://aihealthlens.usdvisionai.workers.dev
Branch: develop · Date: today

## Phases
| Phase | Built | Tests | Result |
...

## End-to-end test results
- PDF uploaded: [filename]
- Parameters extracted: [n]
- Parameters matched to dictionary: [n]
- Parameters unmatched: [n]
- Gemini model used: [flash/pro]
- Analysis quality: [notes on what worked well, what needs improvement]
- Processing time: [seconds]

## Test summary
- Vitest: n/n
- verify:pii: 22/22 + canary (unchanged)
- verify:content: 0/0
- verify:rls: 7/7 (unchanged)
- Playwright: n/n
- Build: clean

## Lessons (new today)
...

## Open items
- Accuracy harness: needs ground-truth labeled reports (manual task)
- Cloudflare Queue: provision R2 + Queue when on paid Workers plan
- OpenAI fallback: add OPENAI_API_KEY when available
- Prompt iteration: based on real report results, improve analysis quality
```

**8.6** Final commit and push. Print the report as last output.

---

## LAUNCH COMMAND

```bash
cd ~/Development/ai-healthlens
caffeinate -is claude --dangerously-skip-permissions
```

Paste:
```
Read prompts/DAY4_PIPELINE.md carefully and execute it completely,
starting from PHASE 0 through PHASE 8. Do not ask for approval.
```
