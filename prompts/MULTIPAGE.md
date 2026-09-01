# ReadMyReport — Multi-Page Uploads, Extraction Review, and the Document-Type Gate

## HOW TO USE
Read this file completely before doing anything. Execute PART A
(phases 0–6) then PART B (phases 7–12) sequentially. Commit after
every numbered milestone. Do not ask for approval.

**These two pieces of work are combined deliberately.** Both change
the upload flow, the pipeline entry point and the storage model.
Running them as separate sessions would mean two sessions editing the
same files in sequence, with the second having to rework the first.

**PART A — the document-type gate.** Reject non-lab-reports before
spending credits.

**PART B — multi-page uploads and extraction review.** A real lab
report runs to several pages; the product currently accepts one photo
and nothing else.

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
Working tree clean. **FIXES4 must be confirmed complete and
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

---

### 🎯 JOURNEY SPECS — MANDATORY

**Every bug the founder has found in this project was found by using
the product, not by the test suite.** Isolated component tests keep
passing while the journey stays broken. These specs follow the path a
real person takes.

**`e2e/multipage-journey.spec.ts`** at **390×844 and 1280×800** — this
is a mobile feature and desktop testing proves nothing about it:
1. **Sign in** as a free fixture with zero reports
2. Navigate to `/upload` **by clicking**, not `goto`
3. Assert the page **explains multi-page capture** (Phase 10.1)
4. Add three fixture images by clicking "Add page" each time
5. Assert `toHaveCount(3)` on the thumbnails, all `toBeVisible()`
6. **Reorder two pages and assert the visible order changed**
7. Remove one, assert `toHaveCount(2)`
8. Submit — assert the **processing state appears and never an error
   state**
9. Assert the **review step renders** with values from both pages
10. **Edit one value and assert the change is visible**
11. Confirm — assert analysis proceeds and results render
12. **Assert the free-tier count went up by ONE, not two**
13. **`page.reload()` on the results page** — assert it still renders
    correctly and the corrected value persisted
14. Assert **zero console errors and pageerrors collected from the
    start of the journey**

**`e2e/docgate-journey.spec.ts`** at both viewports:
1. Sign in, navigate to `/upload` by clicking
2. Upload a fixture that is **not** a lab report
3. Assert the **calm rejection message** is `toBeVisible()` — and that
   it is the document-type message, not the rate-limit message and not
   a generic error
4. **Assert the rejected report is absent from the dashboard**
5. **Assert the free-tier count did NOT increase** — a rejected upload
   gave the user nothing
6. Upload a **valid** report immediately afterwards and assert it
   completes — a rejection must not block the next attempt
7. `page.reload()` and re-assert the dashboard state
8. Zero console errors throughout

**`e2e/multipage-regression.spec.ts`** — the paths that must not break:
1. Sign in, upload a **single image** — assert it completes exactly as
   before this session
2. Upload a **multi-page PDF** — assert it completes unchanged
3. Assert neither shows the multi-page capture UI unnecessarily
4. `page.reload()` on each result and assert correct rendering

**Rules for all three:** collect console errors from page load and
assert the array is empty at the end; use `toHaveCount(n)` for exact
counts; iterate collections with `.all()` and assert **every** item,
never `.first()`; anything a human does with a click is a click, not a
`goto`; **every journey includes a `page.reload()`**.

**If a spec cannot cover something a human must still check, say so
explicitly in the report** rather than leaving the founder to discover
it.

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

# PART B — MULTI-PAGE UPLOADS AND EXTRACTION REVIEW

**Do not begin Part B until Part A is committed and deployed.**

---

## WHY PART B EXISTS

The founder, checking the live product: *"Did we implement the feature
of uploading multiple pics for a report? Checking as I did not see any
message on the page on that."*

It was never built. **A real lab report runs to several pages** — the
founder's own Medplus report is fourteen to eighteen pages. The
product currently accepts a single photo, which cannot represent a
multi-page report, and says nothing to the user about the limitation.

---

## 📚 WHAT THE RESEARCH ESTABLISHED

**Every serious document-capture app treats one photo as one page and
builds a separate multi-page assembly step.** Adobe Scan, Genius Scan
and vFlat all work this way. Nobody expects a single camera shot to
capture a multi-page document; they expect capture-one-page, add
another, repeat, then submit.

**InsideTracker — the closest premium competitor — states it plainly:**
*"If your results are several pages long, no worries. You can send
multiple pages in a single upload."* And critically: *"After we scan
your report, you'll have a chance to review the information for
accuracy before hitting submit."*

**That review step is the more valuable half.** It is the human check
against a vision hallucination — the failure mode the camera session
named as the worst this product could produce.

**Do not try to make Gemini vision read one photo as fifteen pages.**
That is not how any competitor does it and it fights how vision models
work — each image is one visual unit.

---

## PHASE 7 — MULTI-IMAGE CAPTURE AND STORAGE

**7.1 The storage model changes.** Today an upload is one file to one
report. It becomes **a set of images belonging to one report**, ordered.

New migration: a `report_pages` table, or an ordered array on the
report — read the existing schema and choose, stating why. It must
record page order, since a report's pages are not interchangeable.

**7.2 The capture flow**, following the established pattern:
- "Add page" — capture or select one image
- A thumbnail confirms it was captured
- "Add another page" — repeat
- A thumbnail strip of all captured pages, with **retake and reorder**
  on any one
- Submit when done

**7.3 A cap of 10 images per upload.** Frame it honestly in the report
as a **cost and latency ceiling, not a UX best practice** — vision
calls cost meaningfully more than free PDF text extraction, and ten
images is already a long processing wait. Show a clear message when
someone tries to exceed it.

**7.4 The existing 10MB per-image cap stays.** Ten images at 10MB each
is 100MB — state whether a total-size cap is also needed and implement
it if so.

**7.5 PDFs are unaffected.** A multi-page PDF already works; this is
the image path only. **Do not change PDF handling.**

**PHASE 7 TESTS** (`tests/multipage-capture.test.ts`):

Positive: three images upload as one report with order preserved; a
thumbnail renders per page; reordering changes stored order; retaking
replaces the right page.

Negative — critical: a single-image upload still works exactly as
before (regression against the camera session's fixtures); the PDF
path is unchanged (assert); an eleventh image is rejected with a clear
message; page order is never silently lost.

Edge: uploading one image then removing it returns to the empty state;
a report where page 2 fails extraction but 1 and 3 succeed — state the
behaviour and assert it; reordering after capture but before submit
persists correctly.

**PHASE 7 PLAYWRIGHT** at 390×844 AND 1280×800 — **this is a mobile
feature; desktop testing proves nothing about it**:
- Add three images by clicking, assert three thumbnails are
  `toBeVisible()`
- Reorder and assert the visible order changed
- Remove one and assert `toHaveCount(2)`
- Submit and assert the processing state appears, never an error
- Zero console errors; no horizontal scroll at 390px

Gate: 3-part standard + full regression against camera fixtures.
Commit: "feat: multi-image capture with ordered pages".

---

## PHASE 8 — EXTRACTION ACROSS PAGES

**8.1** Each image gets its own vision call — one image, one page,
per the research. Results are merged into a single set of candidate
rows.

**8.2 Deduplicate across pages.** `lib/pipeline/dedupe.ts` already
handles this within a document, and a multi-page report makes
duplicates **more** likely — summary tables repeat values that appear
in detail sections. Confirm dedupe runs across the merged set, not
per page.

**8.3 The current-visit column rule from FIXES2 applies per page.**
Vision sees the whole page including previous-visit columns; that rule
must hold on every page, not just the first.

**8.4 The two-call PII architecture is unchanged and must stay.** Each
image goes to Gemini for transcription. The merged rows are stripped
by the frozen allowlist before the single analysis call. **One
analysis call for the whole report, not one per page.**

**8.5 Report metadata** — date, lab name, patient name, age band, sex
— usually appears on page one. Take it from whichever page yields it;
do not require page one specifically.

**8.6 Delete every image immediately after extraction**, exactly as
the single-image path does.

**PHASE 8 TESTS** (`tests/multipage-extraction.test.ts`):

Positive: three pages produce one merged parameter set; metadata is
found wherever it appears; one analysis call runs, not three.

Negative — critical: the analysis payload contains **no** name,
contact number, doctor name or lab name from any page (assert against
a fixture where page one carries all four); a parameter appearing on
two pages is deduplicated, not doubled; no previous-visit column value
is attributed to the current report from any page; every image is
deleted after extraction.

Edge: a page that extracts nothing does not fail the whole report —
state the behaviour; a report where metadata appears on page three is
handled; ten pages complete within the Edge Function's time limit —
**state the measured duration**, and if it cannot complete, say so and
lower the cap rather than shipping a timeout.

Gate: 3-part standard + `verify:pii` 22/22 + canary + frozen-parity
green. Commit: "feat: merged extraction across pages, one analysis
call".

---

## PHASE 9 — THE EXTRACTION REVIEW STEP

**9.1 This is the most valuable part of Part B.** InsideTracker shows
the user what was extracted and lets them confirm or correct it before
anything is finalised. **It is the human check against a vision
hallucination** — the failure mode the camera session identified as
the worst this product can produce.

**9.2** After extraction, before analysis, show the user:
- Every parameter found, with its value, unit and printed range
- Which page each came from
- An edit affordance on each value
- A clear "these look right" confirmation to proceed

**9.3 Corrections are the user's, and are recorded as such.** If a
user changes a value, store that it was user-corrected. **The
corrected value is what gets analysed** — the user can read their own
report better than vision can.

**9.4 Flags are still computed in code** from the printed range by the
frozen `flagging.ts`, after any correction. **A user correcting a
value must not be able to set a flag directly.**

**9.5 Where this step applies.** Images benefit most, since vision is
the least reliable path. **State whether it also applies to PDFs** —
recommend making it optional there, since `unpdf` extraction is
deterministic and forcing a review step on every PDF upload adds
friction for no safety gain.

**9.6** The step must be skippable for a user who trusts the
extraction — a required review on a correct extraction is friction. But
**it must be shown by default**, not hidden behind a setting.

**PHASE 9 TESTS** (`tests/multipage-review.test.ts`):

Positive: extracted values render for review with their page number;
editing a value changes what is analysed; confirming proceeds to
analysis.

Negative — critical: a user-corrected value does **not** let the user
set a flag — the flag is still computed by the frozen `flagging.ts`
(assert); an unreviewed report does not silently proceed if review is
required; a correction is recorded as user-made, not presented as
extracted.

Edge: a report with 40 parameters renders the review without breaking
at 390px; correcting a value to something non-numeric is rejected;
skipping review proceeds with the extracted values unchanged.

**PHASE 9 PLAYWRIGHT** at both viewports: the review step renders
after upload; **edit a value and assert the change is visible**;
confirm and assert analysis proceeds; zero console errors.

Gate: 3-part standard. Commit: "feat: extraction review before
analysis".

---

## PHASE 10 — TELL THE USER, AND GATE MULTI-PAGE PROPERLY

**10.1 The founder's actual complaint was partly about messaging:**
*"I did not see any message on the page on that."* Even before this
was built, the upload page said nothing about multi-page reports.

The upload page must now say plainly that a multi-page report can be
captured page by page, and that a PDF can be uploaded whole.

**10.2 The free-tier limit counts a multi-page upload as ONE report**,
not one per page. Assert this — counting pages would silently exhaust
someone's two free reports on a single upload.

**10.3 Rate limiting.** The application-level limit is 3 uploads per
60 seconds. A multi-image upload is **one** upload regardless of page
count. Confirm this holds.

**PHASE 10 TESTS:**

Positive: the upload page explains multi-page capture; a three-page
upload counts as one report against the free limit.

Negative — critical: a multi-page upload does **not** consume multiple
free-tier reports (assert directly against the count the upload gate
reads); it does not trip the rate limiter as multiple uploads.

Edge: a free user at one report can still upload a ten-page report; a
user at the limit is gated regardless of page count.

Gate: 3-part standard. Commit: "feat: explain multi-page capture; one
upload counts once".

---

## PHASE 11 — DOWNSTREAM SWEEP

**11.1** The results page renders a multi-page report identically to a
single-page one — the user should not be able to tell.

**11.2** The doctor PDF is unaffected; confirm a real download fires.

**11.3** The comparison view handles a multi-page report normally.

**11.4** Confirm Part A's document-type gate runs correctly on a
multi-image upload — **it should evaluate the merged extraction, not
reject a report because page three happens to be a chart**.

**11.5** Storage: confirm no orphaned images remain after extraction
or after a failed upload.

**11.6** Mobile density budgets with the review step and thumbnail
strip.

Gate: every row addressed + full regression. Commit: "multipage:
downstream sweep".

---

## PHASE 12 — VERIFICATION, DEPLOY, MANUAL PROOF

**12.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**12.2 Combined regression matrix:**

| Area | Check | Result |
|---|---|---|
| PDF gate | Rejects non-lab-reports, zero Gemini calls | |
| Image gate tier 1 | Obvious non-documents rejected free | |
| Image gate tier 2 | Wrong-type rejected after one call, not two | |
| Free tier | Gate rejection never counts | |
| Multi-image | Three pages, order preserved | |
| Single image | Unchanged (regression) | |
| PDF path | Unchanged (regression) | |
| Dedupe | Works across merged pages | |
| PII | No name in the analysis payload from any page | |
| Analysis | One call for the whole report, not per page | |
| Images deleted | After extraction, every page | |
| Review step | Renders; corrections change what is analysed | |
| Flags | Still computed in code after correction | |
| Free tier | Multi-page counts as ONE report | |
| Rate limit | Multi-page counts as ONE upload | |
| Ten pages | Completes within the time limit — state duration | |
| pii-strip | 22/22 + canary | |

**12.3** Deploy both halves:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt
```
Verify the Edge Function version incremented:
```bash
npx supabase functions list --project-ref ayoqespnnkoqkxdahihv
```

**12.4 MANUAL PROOF — automated tests mock vision; only real
photographs prove this.** Output a founder checklist covering:
1. Photograph three pages of a real printed report and upload them as
   one report
2. Confirm the thumbnails appear and can be reordered
3. Confirm the review step shows values from all three pages
4. **Correct one value deliberately and confirm the corrected value is
   what appears in the results**
5. Confirm the report completes as ONE report, not three
6. Confirm the free-tier count went up by one, not three
7. Upload an unrelated document and confirm the calm rejection message
8. Upload a normal single-page report and confirm nothing regressed

**12.5** Update `PROJECT_CONTEXT.md`: the multi-page storage model,
the one-image-one-page principle and its research basis, the review
step and why it matters for vision reliability, the document gate
architecture, the ten-page cost ceiling, and new lessons.

**12.6** Write `MULTIPAGE_REPORT.md` with the matrix, the measured
ten-page duration, and the manual checklist. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

**Part A:**
- Must not reject any real, valid lab report from the existing
  fixtures or the Phase 0.4 calibration samples
- Must not count a gate rejection toward the free-tier limit
- Must not add a Gemini call before the heuristic tier on images
- Must not run the analysis call before the structural gate

**Part B:**
- Must not try to read one photo as multiple pages
- Must not run one analysis call per page — one per report
- Must not let a user-corrected value set a flag directly
- Must not count a multi-page upload as multiple reports
- Must not keep any image after extraction
- Must not change the PDF path
- Must not present a user correction as if it were extracted

**Both:**
- Must not edit any frozen file
- Must not weaken the two-call PII architecture
- Must not ship a ten-page flow that times out — lower the cap instead
