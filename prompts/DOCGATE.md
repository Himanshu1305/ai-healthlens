# ReadMyReport — Document-Type Gate: Reject Non-Lab-Reports Before Spending Credits

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–6
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

Nothing currently checks that an uploaded document is actually a
blood/urine lab report before the pipeline runs the expensive parts.
If someone uploads a spine MRI report, a prescription, a discharge
summary, or any other medical document, the pipeline today either:

- extracts nothing meaningful and produces a confusing "0 of 0
  results" page, or
- for images specifically, spends a full Gemini vision transcription
  call before discovering there was nothing to extract, or
- worse, has the model attempt to force-fit narrative text into a
  parameter/value/range shape it was never designed for

**Every misrouted upload currently costs real money and gives the
user nothing.** This session adds a gate that rejects non-lab-report
documents as early and as cheaply as possible on each path, with a
calm, honest message — not a confusing empty result.

---

## THE ECONOMIC DESIGN — RESEARCHED, NOT GUESSED

Industry practice for document pipelines is unambiguous: classify
before extraction, never after, because extraction — not the final
analysis call — is what dominates cost and latency in a document
pipeline. Classification and extraction should be decoupled stages,
with classification gating everything downstream.

**This session applies that principle differently per path, because
the two paths have different cost structures:**

**PDF path — the gate is genuinely free.** `unpdf` text extraction
costs nothing. Run a structural check on the extracted text —
BEFORE canonicalization, BEFORE any Gemini call — looking for the
signature of a lab report: units (mg/dL, g/dL, µL, IU/L, mmol/L,
etc.), reference-range patterns ("12–15", "Normal: X to Y"),
table-like parameter/value structure. If none of this is present, stop
here. **Zero AI cost incurred for a rejected PDF.**

**Image path — a two-tier gate, because full rejection cannot be free
here.** First, a heuristic pre-check on the image itself (dimensions,
aspect ratio, text-density estimate) with NO Gemini call, catching
obviously-wrong uploads (a photo of a person, an X-ray film, a
handwritten note) for free. Anything that passes this heuristic still
proceeds to vision transcription (unavoidable — you cannot know what
is IN an image without looking at it), but the SAME structural check
used for PDFs then runs on the transcription output before the
(expensive) analysis call. **The analysis call is always gated. The
transcription call is gated for the majority of obviously-wrong
uploads, not all of them — this is the accepted, economically honest
trade-off, not a flaw to engineer away further.**

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, the RESULTSFIX session's outcome (read
its report first — this session must not reopen anything it fixed),
the camera session's two-call PII architecture, and every numbered
lesson. Then read:
`supabase/functions/process-report/index.ts`,
`supabase/functions/_shared/pdf-text.ts`,
`supabase/functions/_shared/vision-extract.ts`,
`supabase/functions/_shared/report-meta.ts`,
`lib/pipeline/extract.ts`, `lib/pipeline/canonicalize.ts`,
`lib/entitlements.ts`, `lib/pricing.ts` (the free-tier count logic),
`locales/en.json`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error,
diagnose the real root cause, fix the cause, rerun that gate. Repeat
until green. After five genuine attempts on one failure, log it
precisely in `PROJECT_CONTEXT.md` Open items and continue. Do not
abandon a phase before five attempts, and do not spend more than five
on one failure. **Never delete a failing test. Never weaken an
assertion. Never skip a test.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` must stay 22/22 + canary.

**Plain-language standard S1–S8** applies to the rejection message —
calm, honest about the current limitation, never technical, never
implying the document is invalid or the user did something wrong.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Working tree clean. **RESULTSFIX must be confirmed complete and
deployed before this session starts** — this session touches the same
pipeline files the camera session built and RESULTSFIX may have
touched adjacent code. Confirm both are committed.

**This session must not touch:** `content/parameters/`, the results
page rendering, the doctor-visit PDF, or anything already fixed by
RESULTSFIX. It adds one new gate stage before extraction/analysis
proceeds — it does not change how a valid lab report is processed
once it passes the gate.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | PDF pipeline | New gate after text extraction | Must not reject valid reports |
| 2 | Image pipeline | Two-tier gate | Must not add cost to valid uploads |
| 3 | Free-tier count | Rejected uploads | Must NOT count toward the 2-report limit |
| 4 | Upload page | New failure message | Distinct from OCR-failure and rate-limit messages |
| 5 | `usage_events` | Rejected uploads | Should record for founder visibility, distinct type |
| 6 | Existing valid-report tests | Regression risk | Every existing fixture must still pass the gate |
| 7 | Pregnancy reports | Different but valid structure | Must not be misclassified as invalid |
| 8 | Multi-panel reports | CBC + Lipid + Thyroid in one PDF | Structural check must handle this shape |

Before Phase 1, run and paste:
```bash
grep -rln "unpdf\|extractPdfText\|extractFromImage\|canonicalize" \
  supabase/functions/ lib/ --include="*.ts" 2>/dev/null | sort
```
State for each: verified-unchanged / needs-update / needs-new-test.

---

## 🧪 TESTING STANDARD (every phase — three parts)

**Part 1 — vitest:** positive, negative, edge named cases. **Every
existing valid-report fixture in the test suite must still pass the
new gate without rejection** — this is the single most important
regression check in this session.

**Part 2 — Playwright at 390×844 AND 1280×800:** HTTP 200, exactly
one `<h1>`, the rejection message *visibly* rendered when triggered,
zero console errors and pageerrors, no horizontal scroll at 390px.

**Part 3 — verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans.

**Never call the live Gemini API from a unit test.** Mock vision
calls. The only real API call in this session's verification is the
Phase 6 manual check.

**Fixtures needed** — construct these explicitly, do not skip:
- A real lab report's extracted text (reuse from existing fixtures)
- A synthetic non-lab-report text sample (narrative radiology-style
  prose, no units, no table structure)
- A synthetic image that is obviously not a document (solid colour,
  or a photo-of-a-person style test image)
- A synthetic image that IS a document but not a lab report (a
  prescription-style layout: drug names, dosages, no reference ranges)

---

## 🔄 ROLLBACK

```bash
git tag pre-docgate && git push origin pre-docgate
```
Revert:
```bash
git reset --hard pre-docgate
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
```

**Abandon triggers** — stop and revert after five genuine attempts if:
- Any existing valid-report fixture is rejected by the new gate
- The gate cannot distinguish a multi-panel valid report (CBC + Lipid
  + Thyroid in one PDF) from an invalid document
- `verify:pii` drops below 22/22
- A rejected upload is found to count toward the free-tier limit

---

## PHASE 0 — PRE-FLIGHT

**0.1** Confirm RESULTSFIX is complete:
```bash
git log --oneline -5 && git status
```
Working tree clean, RESULTSFIX commits present.

**0.2** Perform every read. Paste the downstream inventory grep with
a disposition per file.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

**0.4** Gather 3–5 real extracted-text samples from existing valid
reports in the live database (via the existing test fixtures or a
direct query) to calibrate the structural check against real data,
not assumptions. Paste representative excerpts (units, range patterns
actually seen).

**0.4b Existing reports are unaffected by design — state this
explicitly rather than leaving it implicit.** This gate only runs at
UPLOAD time, before a new report is created. It has no mechanism to
retroactively evaluate reports already stored in the database, and it
must not gain one in this session — a report that already reached
`complete` before this gate existed stays exactly as it is. Confirm
this by reading the pipeline entry point and stating plainly that the
gate is only reachable via the upload code path, not any existing-data
migration or backfill script.

**0.5** Tag: `git tag pre-docgate && git push origin pre-docgate`

Commit: "docgate: pre-flight baseline and real-fixture calibration".

---

## PHASE 1 — THE STRUCTURAL CHECK (shared by both paths)

**1.1** `supabase/functions/_shared/document-gate.ts`:
```ts
export interface GateResult {
  isLabReport: boolean;
  confidence: 'high' | 'low';   // low = borderline, log for review
  signals: string[];            // what was found/missing, for debugging
}

export function checkLabReportStructure(rawText: string): GateResult
```

**1.2** The check looks for, calibrated against the Phase 0.4 real
samples:
- At least N unit tokens matching common lab units (mg/dL, g/dL, %,
  µL, mmol/L, IU/L, ng/mL, pg/mL, mIU/L, and others found in the real
  samples)
- At least one reference-range-shaped pattern (a dash-separated
  number pair, or "Normal:"/"Reference:" language)
- A minimum density of numeric tokens relative to total text — a lab
  report is number-dense; narrative medical text is not

**Do not require ALL signals — require a reasonable combination**,
since real reports vary in format. State the exact threshold chosen
and why, calibrated against the Phase 0.4 samples, not an arbitrary
guess.

**1.3** A `low` confidence result (some signals present, ambiguous) is
treated as a PASS, not a rejection — **the gate exists to catch
obviously-wrong documents, not to be a strict validator.** When in
doubt, let it through; a borderline case failing further downstream
(0 parameters matched) is an acceptable and already-handled outcome.
Being too aggressive here would reject legitimate reports in
unfamiliar formats, which is a worse failure than occasionally letting
a wrong document through to be caught later.

**PHASE 1 TESTS** (`tests/docgate-structure.test.ts`):

Positive: every real report sample from Phase 0.4 passes with `high`
confidence; a synthetic multi-panel report (CBC + Lipid + Thyroid
combined) passes; a report with unusual but valid formatting passes
with at least `low` confidence, not a hard rejection.

Negative — critical: the synthetic non-lab-report narrative text
(no units, no ranges) is rejected; an empty or near-empty text input
is rejected; a document that is mostly prose with one incidental
number is rejected.

Edge: a report with only one parameter (minimal but valid) still
passes; a report using an unusual unit not in the initial list is
handled — state whether it passes on other signals or requires the
unit list to be extended, and which was chosen; a borderline case
(some signals, not all) defaults to PASS per 1.3.

Gate: 3-part standard. Commit: "feat: shared structural lab-report
detector, calibrated against real report samples".

---

## PHASE 2 — PDF PATH GATE (free, zero added cost)

**2.1** In the PDF branch of the pipeline, after `unpdf` text
extraction and BEFORE canonicalization or any Gemini call, run
`checkLabReportStructure`. If `isLabReport: false`, stop the pipeline
here and set the report to a new failure state (see Phase 4).

**2.2** No Gemini call has been made at this point. Confirm this
explicitly with a test asserting zero API calls occur on the
rejection path.

**PHASE 2 TESTS** (`tests/docgate-pdf.test.ts`):

Positive: a valid PDF report proceeds past the gate to
canonicalization as before (regression); every existing PDF test
fixture in the suite still passes end to end.

Negative — critical: a non-lab-report PDF is rejected before any
Gemini call is made (assert zero calls); the rejection happens before
canonicalization runs, not after (assert ordering).

Edge: a PDF with extractable text but very short/sparse content
(a single-page summary sheet) is evaluated fairly, not auto-rejected
for brevity alone.

Gate: 3-part standard + full regression (all existing PDF fixtures
still pass). Commit: "feat: PDF path document gate, zero added cost".

---

## PHASE 3 — IMAGE PATH GATE (two-tier)

**3.1 Tier one — heuristic, no Gemini call.** Before the vision
transcription call, check basic image properties: reasonable
dimensions for a document photo (reject extreme aspect ratios
suggesting a portrait/landscape photo of a person or object rather
than a document page), file size sanity (already capped from the
camera session), and — if a cheap, non-AI signal is available — basic
brightness/contrast suggesting printed text on paper versus a natural
photograph. **Be conservative here: this tier only rejects the
obviously wrong case (not a document at all). Anything ambiguous
proceeds to tier two.**

**3.2 Tier two — after vision transcription, before analysis.** The
vision call has already happened (unavoidable — see the economic
design above). Run the SAME `checkLabReportStructure` function from
Phase 1 on the transcribed text output, before the analysis call
proceeds. If `isLabReport: false`, stop here — the transcription cost
was spent, but the more expensive analysis call is still avoided.

**3.3** Confirm the vision extraction prompt itself is unchanged from
the camera session — this phase adds a check AFTER extraction, it
does not change what the extraction prompt asks for.

**PHASE 3 TESTS** (`tests/docgate-image.test.ts`):

Positive: a valid lab report photo proceeds through both tiers to
analysis as before (regression against the camera session's existing
fixtures); tier one does not reject a valid, slightly skewed or
imperfectly framed document photo.

Negative — critical: the synthetic non-document image is rejected at
tier one with ZERO Gemini calls (assert); the synthetic
document-but-not-lab-report image (prescription-style) passes tier one
(it IS a document) but is rejected at tier two after transcription,
before the analysis call (assert exactly one Gemini call was made, not
two); a blank/corrupt image is rejected at tier one.

Edge: an image that is borderline at tier one (unusual but plausible
document proportions) proceeds to tier two rather than being rejected
outright, per the conservative-tier-one principle; a report photo with
significant glare or shadow that still contains readable structure
passes tier two if the transcription succeeded.

Gate: 3-part standard + full regression against camera session
fixtures. Commit: "feat: two-tier image path document gate".

---

## PHASE 4 — REJECTION HANDLING, MESSAGING, AND FREE-TIER EXCLUSION

**4.1** New failure state, distinct from `failed('ocr')`,
`failed('extraction')`, and `failed('analysis')` — call it
`failed('document_type')` or similar, matching the existing pattern.

**4.2** User-facing message (S1–S8, calm, honest about a real
limitation, not blaming the user):
> "This doesn't look like a blood or urine test report. ReadMyReport
> currently explains lab test results — it can't yet help with
> imaging reports, prescriptions, or other medical documents."

**4.3 CRITICAL: a document-gate rejection must NOT count toward the
free-tier 2-report limit.** The user got zero value; charging them a
report is wrong, exactly per the existing precedent that a failed
report does not count (confirm this precedent is actually implemented
— if Session B's recommendation was never wired in, fix that here
too, since it is the same principle).

**4.4** Record the rejection in `usage_events` with a distinct type,
for founder visibility (feeds the admin dashboard's "reports by
status" card from the infrastructure session) — but with NO PII, same
discipline as everywhere else.

**PHASE 4 TESTS** (`tests/docgate-rejection.test.ts`):

Positive: a rejected upload shows the calm message; the message is
distinct from the OCR-failure and rate-limit messages; the rejection
is recorded in `usage_events`.

Negative — critical: a document-gate rejection does NOT increment the
user's free-tier report count (assert directly against the count used
by the upload gate — this is the most important test in this phase);
a failed-for-other-reasons report (genuine OCR failure) is unaffected
by this change; the rejection message does not blame or embarrass the
user.

Edge: a user who is rejected twice in a row can still upload a
legitimate report afterwards without being blocked by the free-tier
gate; the message renders correctly at 390px.

**PHASE 4 PLAYWRIGHT** at 390×844 and 1280×800: uploading the
synthetic non-lab-report fixture shows the calm message; the user can
immediately try uploading a real report afterwards without being
blocked; zero console errors; no horizontal scroll.

Gate: 3-part standard + the free-tier-exclusion test passing
explicitly. Commit: "feat: calm rejection message, excluded from
free-tier count".

---

## PHASE 5 — DOWNSTREAM SWEEP

**5.1** Confirm the pregnancy report flow (if it uses a different
extraction path or expects different structure) is not misclassified
by the shared gate — pregnancy panels may have different units or
fewer canonical parameters matched. Test explicitly with a pregnancy
report fixture.

**5.2** Confirm the admin dashboard's "reports by status" card
(infrastructure session) can represent this new rejection type
sensibly, or state it as a small follow-up if that session already
shipped without this category.

**5.3** Confirm the doctor-visit PDF and results page are unaffected
— a rejected upload never reaches either.

Gate: every row addressed + full regression. Commit: "docgate:
downstream sweep".

---

## PHASE 6 — VERIFICATION, DEPLOY, MANUAL PROOF

**6.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary
npm run verify:content    # 0/0
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # 0 orphans
npm run build
```

**6.2 Regression matrix:**

| Area | Check | Result |
|---|---|---|
| PDF valid reports | All existing fixtures still pass, zero regressions | |
| PDF invalid docs | Rejected with zero Gemini calls | |
| Image valid reports | All camera-session fixtures still pass | |
| Image tier 1 | Obviously-wrong images rejected, zero Gemini calls | |
| Image tier 2 | Document-but-wrong-type rejected after ONE call, not two | |
| Free tier | Rejection never counts toward the 2-report limit | |
| Pregnancy reports | Not misclassified | |
| Message | Calm, distinct from other failure states | |
| pii-strip | 22/22 + canary unchanged | |

**6.3** Deploy both halves:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt
```
Verify the Edge Function version incremented:
```bash
npx supabase functions list --project-ref ayoqespnnkoqkxdahihv
```

**6.4 MANUAL PROOF — output a founder checklist:**
1. Upload a real, valid lab report (PDF) — confirm it still processes
   normally end to end
2. Upload a real, valid lab report (photo) — confirm it still
   processes normally end to end
3. Upload an unrelated PDF (anything non-medical, or a different kind
   of medical document if available) — confirm the calm rejection
   message appears, not a confusing empty result
4. Confirm the rejected attempt did NOT count toward the free-tier
   limit — upload two more valid reports afterwards and confirm both
   are accepted
5. Check `wrangler tail` during an image-path rejection to confirm
   only one Gemini call was logged, not two

**6.5** Update `PROJECT_CONTEXT.md` with the gate architecture, the
free-tier exclusion, the calibration data from Phase 0.4, and new
lessons.

**6.6** Write `DOCGATE_REPORT.md` with the regression matrix and the
manual proof results. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not reject any real, valid lab report from the existing test
  fixtures or the Phase 0.4 calibration samples
- Must not count a document-gate rejection toward the free-tier limit
- Must not add a Gemini call before the heuristic tier on the image
  path
- Must not run the analysis (expensive) call before the structural
  gate on either path
- Must not touch content, the results page, or anything RESULTSFIX
  already fixed
- Must not edit any frozen file
