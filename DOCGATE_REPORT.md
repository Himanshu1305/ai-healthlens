# DOCGATE_REPORT — The document-type gate (MULTIPAGE Part A)

Session driving doc: `prompts/MULTIPAGE.md` (Part A, Phases 0–6). Rollback tag:
`pre-docgate`.

## What this adds

Nothing previously checked that an uploaded document was actually a blood/urine
lab report before the pipeline spent money on it. A spine MRI, a prescription or a
discharge summary produced a confusing empty result and burned real cost. This
adds a gate that rejects non-lab-reports as early and as cheaply as possible on
each path, with a calm, honest message — and never counts the rejection toward the
free tier.

## The economic design (applied per path)

- **PDF path — genuinely free.** `checkLabReportStructure` runs on the FREE `unpdf`
  text BEFORE canonicalisation and BEFORE any Gemini call. A rejected PDF costs
  **zero** AI spend.
- **Image path — two tiers.** Tier one is a heuristic on the image bytes
  (dimensions / aspect ratio / near-blank / corrupt) with **no** Gemini call.
  Anything that passes proceeds to the (unavoidable) vision transcription; the
  SAME structural check then runs on the transcription BEFORE the expensive
  analysis call. So the analysis call is always gated; the transcription call is
  gated for the majority of obviously-wrong uploads. This is the accepted, honest
  trade-off — not a flaw.

## The structural check (calibrated, not guessed)

`supabase/functions/_shared/document-gate.ts` — `checkLabReportStructure(rawText)`
returns `{ isLabReport, confidence, signals }`. Calibrated against the real report
text this project's fixtures carry:

- **Units seen** (by count across fixtures): fL 252, g/dL 129, mg/dL 110, % 91,
  pg 23, million/µL 21, mmol/L 15, /µL 14, ng/mL 13, gm/dL 12, pg/mL 7, mIU/L 5,
  µIU/mL 5, U/L 1, mEq/L 1.
- **Range shapes seen**: `13.0 - 17.0`, `4.0 - 5.7`, `12 to 15`, `12–15`, `< 5.7`.

Thresholds:
- **STRONG (high, pass)**: ≥2 unit tokens AND ≥1 range; OR ≥3 units; OR ≥3 ranges
  with numeric density ≥0.18. Every real fixture (single- and multi-panel) lands
  here.
- **WEAK (low, pass — logged)**: thin-but-plausible combinations. Per rule 1.3 a
  borderline case defaults to PASS — the gate is a rejector of obvious
  non-lab-reports, not a strict validator.
- **REJECT (high)**: no lab signature — empty/near-empty, or prose with an
  incidental number.

An unusual-unit real report (e.g. µkat/L, not in the unit list) passes on range
density — the unit list was deliberately NOT extended.

## Rejection handling

- New terminal `failure_stage = 'document_type'`, distinct from
  ocr/extraction/analysis.
- Calm, honest, document-specific message (S1–S8): *"This doesn't look like a
  blood or urine test report. ReadMyReport currently explains lab test results —
  it can't yet help with imaging reports, prescriptions, or other medical
  documents."* Rendered on both the processing screen and the results page with
  its own title, `data-testid=failed-document-type` / `failed-message`.
- **Free-tier exclusion**: the upload gate counts `reports` with
  `.neq('status','failed')`; a `failed('document_type')` report is excluded — a
  rejection consumes nothing. (The precedent was already wired in; confirmed.)
- **Founder visibility**: one PII-free `report_rejected` usage_event
  (`0025_report_rejected_usage.sql` widens the kind CHECK — applied live). No
  name, no value, no health data.
- The intake file is deleted on rejection — a rejected upload keeps nothing.

## Regression matrix (Phase 6.2)

| Area | Check | Result |
|---|---|---|
| PDF valid reports | All existing fixtures still complete | PASS — docgate-pdf + day9-edge-pipeline + camera-pipeline green |
| PDF invalid docs | Rejected with zero Gemini calls | PASS — canonicalize + analyze spied, never called |
| Image valid reports | All camera-session fixtures still complete | PASS — camera-pipeline + camera-dedupe green (37 tests) |
| Image tier 1 | Obviously-wrong images rejected, zero Gemini | PASS — extreme aspect / blank / corrupt; vision spy 0 calls |
| Image tier 2 | Document-but-wrong-type rejected after ONE call, not two | PASS — prescription: 1 vision, 0 analyze |
| Free tier | Rejection never counts toward the 2-report limit | PASS — billableCount mirrors the route's `.neq(status,failed)` |
| Pregnancy reports | Not misclassified | PASS — mIU/mL + ng/mL + µIU/mL panel passes at high confidence |
| Message | Calm, distinct from OCR/rate-limit, non-blaming | PASS — docgate-rejection assertions |
| pii-strip | 22/22 + canary unchanged | PASS — frozen files untouched |

## Gates (all green)

lint · typecheck · **vitest 2502/2507** (the SAME 5 pre-existing live-DB env
failures as the baseline — 3 batch2-phase1 + 2 sessionA invoice-counter tests the
founder's real `RMR/26-27/0001` advanced past; not regressions) · verify:pii 22/22
+ canary · verify:content 0/0 · verify:seo 100% (203 pages) · verify:rls 7/7 ·
**e2e docgate-journey 2/2** (both viewports) · **site-coverage 0 orphans** ·
production cf:build clean.

35 new vitest cases: docgate-structure 12 · docgate-pdf 4 · docgate-image 11 ·
docgate-rejection 5 · docgate-sweep 3.

## Deploy (Phase 6.3)

- Worker `aihealthlens`, **Version `d85d02da-3add-436e-b854-c2d286f1a866`**
  (`NEXT_PUBLIC_PUBLISH_ENV=production`, `NEXT_PUBLIC_APP_URL=https://readmyreport.com`).
- **Edge Function `process-report` → version 9** (the gate lives here; incremented
  from 8).
- `0025_report_rejected_usage.sql` applied live (idempotent constraint widening).
- `public/llms.txt` + `search-index.json` reverted post-build.
- Live public pages 200: `/`, `/pricing`, `/privacy-first`.

## Manual proof — founder checklist (Phase 6.4)

The classifier is exhaustively unit-tested and the rendered message is proven by
e2e; only real documents prove the end-to-end pipeline:

1. Upload a real, valid lab report **(PDF)** — confirm it still processes normally.
2. Upload a real, valid lab report **(photo)** — confirm it still processes.
3. Upload an **unrelated PDF** (a non-lab document) — confirm the calm rejection
   message appears, not a confusing empty result.
4. Confirm the rejected attempt did **not** consume a free-tier slot — upload two
   more valid reports afterwards and confirm both are accepted.
5. `wrangler tail` during an **image-path rejection** — confirm only **one** Gemini
   call was logged (transcription), not two.

## UNPROVEN / accepted

- The real Gemini/unpdf pipeline cannot run in Playwright, so `docgate-journey`
  seeds the pipeline OUTCOME (`failed('document_type')`) and proves the browser
  experience; the classifier decision itself is unit-tested across four suites.
- Tier one gates the majority of obviously-wrong image uploads, not all — a
  document-but-not-lab-report photo still costs one transcription before tier two
  rejects it. This is the accepted economic trade-off, stated in the design.
- The admin "reports by status" card shows a rejection under the **Failed** bucket;
  the distinct `report_rejected` usage_event gives the precise count. A dedicated
  "rejected" admin card is a small optional follow-up.
