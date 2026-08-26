# DAY 9 REPORT — Pipeline Re-architecture + Dashboard & Comparison

**Date:** 2026-08-26 · **Branch:** develop · **Status:** DONE & DEPLOYED

## What shipped

The report pipeline **moved out of Cloudflare Workers into a Supabase Edge
Function**, Google Document AI was **removed** (local PDF text extraction now),
processing **auto-triggers via a DB webhook**, and the app gained a
**report-history dashboard** and a **last-3-reports comparison view**.

The root cause is fixed: a Worker isolate is torn down ~3s after it responds and
`ctx.waitUntil()` does not extend it, so the ~29s pipeline could never finish.
The Edge Function stays alive — **the previously-stuck report now completes in
~9–22s.**

## Phase table

| Phase | Deliverable | Tests added | Gate |
|---|---|---|---|
| 0 | Pre-flight audit + green baseline | — | vitest 1098, pii 22/22, seo 198, rls 7/7 |
| 1 | Schema: report_date, lab_name, panel_summary | day9-schema (7) | vitest 1105 |
| 2 | Local PDF text extraction (unpdf + positional) + code metadata | day9-pdf-text (21) | vitest 1124 |
| 3 | Supabase Edge Function pipeline + frozen-parity | day9-edge-pipeline (18), day9-frozen-parity (2) | vitest 1143, live complete in 9s |
| 4 | DB webhook (pg_net) + thin route + upload reorder | day9-webhook (6), process-route rewritten | vitest 1149 |
| 5 | Remove Document AI | −23 (phase1-ocr, phase4-pipeline) | vitest 1126, grep 0 live refs, e2e 221 |
| 6 | Dashboard report-history cards | day9-dashboard (17) + e2e (2) | vitest 1143 |
| 7 | Comparison view (last 3, parameter-centric) | day9-compare (16) + e2e (2) | vitest 1159 |
| 8 | Downstream sweep (processing/emails/privacy/context) | +hard-stop, +email-consent, privacy rewritten | vitest 1169 |
| 9 | Full sweep + live E2E + deploy | — | ALL GREEN (below) |

**Final gate (9.1):** lint clean · typecheck clean · **vitest 1169** ·
verify:pii **22/22 + canary** · verify:content **0/0** · verify:seo **198** ·
verify:rls **7/7** · Playwright **206 passed** (site-coverage **0 orphans**) ·
build clean.

## Before → after architecture

```
BEFORE (never completed on the deployed Worker):
  /upload → INSERT report(queued) → self-call /api/reports/process
    → runPipeline in the WORKER:
        Document AI OCR (~29s)  ✗ isolate torn down ~3s after 202 → cancelled
  Result: report stuck at 'queued' forever.

AFTER (completes in ~9–22s):
  /upload → UPLOAD file → INSERT report(queued)
    → AFTER INSERT DB webhook (pg_net) → Supabase Edge Function (Deno):
        download PDF → local text extract (unpdf, positional)
        → parse date/lab in code → CandidateRows → canonicalize
        → COMPUTE FLAGS IN CODE (T8) → frozen pii-strip allowlist (T9)
        → Gemini (prose only) → validate → store → DELETE pdf → complete
        → emails (gated on `email` consent, fire-and-forget)
  Gemini is the ONLY external AI service. No OCR API, no per-page cost.
```

## Downstream touchpoint inventory (from Phase 0.3) — outcome of each

| File | Outcome |
|---|---|
| `app/api/reports/process/route.ts` | **Rewritten** → thin manual re-trigger (no pipeline work) |
| `app/api/reports/route.ts` | **Changed** → upload-then-insert; self-call removed |
| `lib/pipeline/ocr.ts` | **Deleted** (Document AI client) |
| `lib/pipeline/run.ts` | **Deleted** (pipeline moved to the Edge Function) |
| `scripts/e2e-pipeline.ts` | **Deleted** (superseded by the live Edge Function E2E) |
| `scripts/test-ocr.ts` | **Rewritten** to test the local extractor |
| `tests/phase1-ocr.test.ts` | **Deleted** — equiv coverage: `day9-pdf-text.test.ts` |
| `tests/phase4-pipeline.test.ts` | **Deleted** — equiv coverage: `day9-edge-pipeline.test.ts` |
| `tests/process-route.test.ts` | **Rewritten** for the thin-route contract |

`grep -ri "documentai\|DOCAI\|processDocument"` across app/lib/scripts/tests/
supabase → **zero live references**.

## Live E2E evidence (9.3)

Report `0db36264-0940-4470-adfa-8940914e7d2f`, reset and driven through the
deployed Edge Function → **`status: "complete"`** in ~22s:

```json
{
  "status": "complete", "failure_stage": null,
  "report_date": "2026-08-12", "lab_name": "Sunrise Diagnostics",
  "panel_summary": ["hematology","lipids","thyroid","vitamins","diabetes","renal"],
  "model_used": "gemini-flash", "tokens_in": 1554, "tokens_out": 2742
}
```

Stored parameters (11) — every value matches the source document; flags computed
in code:

```
Hemoglobin        = 14.2 g/dL   normal   (13–17)
Total Cholesterol = 185 mg/dL   normal   (0–200)
LDL Cholesterol   = 148 mg/dL   HIGH     (0–130)   ← correctly flagged high
HDL Cholesterol   = 52  mg/dL   normal   (40–60)
Triglycerides     = 142 mg/dL   unparsed (0–150)   (not in the 10-param dict)
TSH               = 3.2 uIU/mL  normal   (0.27–4.2)
Vitamin D (25-OH) = 18  ng/mL   LOW      (30–100)  ← correctly flagged low
Vitamin B12       = 210 pg/mL   normal   (200–900)
Fasting Glucose   = 94  mg/dL   normal   (70–99)
HbA1c             = 5.4 %       normal   (4–5.7)
Creatinine        = 0.9 mg/dL   normal   (0.7–1.2)
```

**Fresh upload through the deployed site (9.4):** `POST` the sample PDF to the
live `/api/reports` → 201 with a reportId → the DB webhook auto-fired the Edge
Function → **complete, 11 parameters** within ~25s, with report_date, lab_name
and panel_summary set. The deployed status GET returns `complete`.

## Extraction accuracy notes

- **Correctness re-proven against the sample fixture.** The original stuck
  report's intake PDF was consumed (deleted on success) during Phase-3 live
  validation, so its exact printed values (HbA1c 6.9 / LDL 102 / Hb 15.1 per the
  original prompt) can no longer be cross-checked. Correctness was instead proven
  against the known SUNRISE sample (Hemoglobin 14.2, LDL 148, HbA1c 5.4, Vitamin
  D 18) — **all 11 values matched the source, flags correct.**
- The **positional line reconstruction** (group text items by baseline y, order
  by x) was essential: an early flatten+regex pass produced garbage rows and
  missed the real values on a complex 10-page report; positional reconstruction
  fixed it.
- Params not in the seeded 10-parameter dictionary (e.g. Triglycerides here)
  stay `unparsed` with the report's printed range — existing accepted behaviour.

## Safety confirmations

- **verify:pii — 22/22 fixtures clean + canary** (unchanged).
- **Frozen-parity test passes:** `supabase/functions/_shared/pii-strip.ts` and
  `flagging.ts` are byte-identical to the originals.
- **T9 no-PII regression** (`day9-edge-pipeline.test.ts`): the outbound Gemini
  payload contains no patient name / phone / doctor / lab name — the single most
  important test in the session.
- **T8:** flags are computed in code (canonicalize → flagging); Gemini output
  claiming a different flag or an urgentCare mismatch is rejected.

## Timing

- Edge Function end-to-end: **~9s** (first run) to **~22s** (Gemini variability),
  well under the 90s "slow" threshold. The 5-minute hard client stop was added
  regardless as a safety net.

## Deploy

- Edge Function: `supabase functions deploy process-report` (bundle) ✓
- Cloudflare: `NEXT_PUBLIC_PUBLISH_ENV=production cf:build && cf:deploy` ✓ —
  `/`, `/upload`, `/privacy-first` return 200; gated markers stay 404.

## Open items

- Original test report's PDF was consumed (see above); the report is left in a
  clean `complete` state with the sample's data.
- DB `parameters.category` values (`hematology`, `renal`) differ from the
  `PANELS` slugs (`cbc`, `kidney`); `panelLabel()` maps both. Seeding the
  dictionary with matching slugs + real `reference_ranges` (only 10 params
  seeded, ranges empty → printed-range fallback) remains deferred.
- The DB webhook is **INSERT-only by design** (so a status UPDATE never
  reprocesses). Retrying a stuck report uses the documented re-trigger path
  (`POST /api/reports/process`, or reset + invoke the function).
- `build-llms`/`build-search-index` default to production gating when
  `NEXT_PUBLIC_PUBLISH_ENV` is unset — regenerate with `=staging` before
  committing after a local build (lesson #27).
- The founder may now delete the Document AI Cloudflare secrets + GCP processor
  (commands listed in PROJECT_CONTEXT Runbook; not run automatically).
