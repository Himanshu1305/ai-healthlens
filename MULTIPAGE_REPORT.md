# MULTIPAGE_REPORT — Multi-page uploads + extraction review (Part B)

Session driving doc: `prompts/MULTIPAGE.md` (Part B, Phases 7–12). Part A (the
document-type gate) is in `DOCGATE_REPORT.md`. Rollback tags: `pre-docgate`
(whole session), `pre-multipageb` (before Part B).

## Why

The founder, on the live product: *"Did we implement the feature of uploading
multiple pics for a report?"* It was never built — a real lab report (the
founder's Medplus report is 14–18 pages) can't be a single photo. And the more
valuable half, per InsideTracker: *"you'll have a chance to review the information
for accuracy before hitting submit"* — the human check against a vision
hallucination.

## What shipped

**Multi-image capture (Phase 7).** A report is now a SET of ordered pages. Images
are stored under zero-padded `page-NN__` keys in the intake folder — the key
records order, so no separate table is needed (intake files are transient, deleted
after extraction). A cap of **10 pages** (a cost + latency ceiling — one vision
call per image) with a **50MB total** ceiling on top of the per-image 10MB cap.
The upload form gained a thumbnail strip with add / reorder / remove, and a plain
multi-page hint. **PDFs and single images are unchanged** — a single file is just
page 1.

**Merged extraction (Phase 8).** One vision call per image; rows merged into one
candidate set; deduped across the WHOLE set; **one analysis call** for the whole
report; metadata taken from whichever page carries it; each image deleted right
after its transcription. The two-call PII architecture is intact — no name / lab
from any page reaches the analysis payload.

**Extraction review (Phase 9) — the valuable half.** After extraction an IMAGE
report PAUSES at `status='review'`; the user sees every value with its unit,
printed range and source PAGE, and can correct any before analysis. The corrected
value is what gets analysed (9.3); the flag is ALWAYS recomputed in code by the
frozen flagging (9.4) — a user can never set a flag; a non-numeric correction is
ignored. Shown by default but skippable ("these look right"). **PDFs skip review**
(deterministic unpdf — no safety gain, only friction, 9.5). On confirm, the
`/confirm-review` route applies corrections and re-triggers the Edge `analyze`
stage; `review_candidates` is cleared on completion.

**Messaging + gating (Phase 10).** The upload page explains multi-page capture. A
multi-page upload is ONE report (one row per POST → free-tier count +1, not +N)
and ONE upload for the rate limiter (one check per POST).

## Combined regression matrix (Phase 12.2)

| Area | Check | Result |
|---|---|---|
| PDF gate | Rejects non-lab-reports, zero Gemini calls | PASS — docgate-pdf |
| Image gate tier 1 | Obvious non-documents rejected free | PASS — docgate-image |
| Image gate tier 2 | Wrong-type rejected after one call, not two | PASS — docgate-image |
| Free tier | Gate rejection never counts | PASS — docgate-rejection |
| Multi-image | Three pages, order preserved | PASS — multipage-capture + journey e2e |
| Single image | Unchanged (now review→complete) | PASS — camera-pipeline (two-stage) |
| PDF path | Unchanged, no review | PASS — multipage-review 9.5 + regression e2e |
| Dedupe | Works across merged pages | PASS — multipage-extraction |
| PII | No name in the analysis payload from any page | PASS — multipage-extraction (real allowlist) |
| Analysis | One call for the whole report, not per page | PASS — multipage-extraction |
| Images deleted | After extraction, every page | PASS — multipage-extraction + downstream |
| Review step | Renders; corrections change what is analysed | PASS — multipage-review + journey e2e |
| Flags | Still computed in code after correction | PASS — multipage-review (frozen computeFlag) |
| Free tier | Multi-page counts as ONE report | PASS — multipage-gating + journey e2e (count +1) |
| Rate limit | Multi-page counts as ONE upload | PASS — multipage-gating (one check/POST) |
| Ten pages | Completes within the time limit — duration | See below |
| pii-strip | 22/22 + canary | PASS |

## Ten-page duration (Phase 8 edge / 12.2)

Measured **pipeline overhead for 10 pages < 1ms** with mocked vision — the loop
itself is trivial. Real latency is dominated by Gemini: ≈ 10 × a typical
few-second vision call ≈ 30–60s, which is why the cap is **10** — it keeps ten
sequential vision calls inside the Edge Function's time budget. The founder's
manual proof (real photographs) is the true measurement; if a real 10-page run
approaches the limit, LOWER the cap rather than ship a timeout.

## Gates (Phase 12.1, all green)

lint · typecheck · **vitest 2538/2543** (the SAME 5 pre-existing live-DB env
failures as the baseline — 3 batch2-phase1 + 2 sessionA invoice-counter tests the
founder's real `RMR/26-27/0001` advanced past; `sessionA-refunds` passes in
isolation, a parallel live-DB state race) · verify:pii 22/22 + canary ·
verify:content 0/0 · verify:seo 100% · verify:rls 7/7 · **e2e** docgate-journey +
multipage-capture + multipage-review + multipage-journey + multipage-regression +
site-coverage (0 orphans), all green both viewports · production cf:build clean.

New vitest this half: multipage-capture 8 · multipage-extraction 7 ·
multipage-review 10 · multipage-gating 6 · multipage-downstream 5. New e2e:
multipage-capture, multipage-review, multipage-journey, multipage-regression.

## Deploy (Phase 12.3)

- Worker `aihealthlens`, **Version `fdd5929f-7024-468a-aa6d-cafaac6ee23f`**.
- **Edge Function `process-report` → version 10** (the split pipeline lives here).
- Migrations applied live: `0025_report_rejected_usage.sql` (Part A),
  `0026_extraction_review.sql` (status `review` + `reports.review_candidates`).
- `public/llms.txt` + `search-index.json` reverted post-build. Live pages 200.

## Manual proof — founder checklist (Phase 12.4)

Automated tests mock vision; only real photographs prove the pipeline end to end:
1. Photograph **three pages** of a real printed report and upload them as one.
2. Confirm the thumbnails appear and can be **reordered**.
3. Confirm the **review step** shows values from all three pages.
4. **Correct one value deliberately** and confirm the corrected value is what
   appears in the results.
5. Confirm the report completes as **ONE** report, not three.
6. Confirm the **free-tier count went up by one**, not three.
7. Upload an **unrelated document** — confirm the calm rejection (Part A).
8. Upload a **normal single-page** report — confirm nothing regressed.
9. Watch `wrangler tail` on a 10-page run and note the **real duration**; if it
   approaches the Edge time limit, lower the cap.

## UNPROVEN / accepted

- The real Gemini/unpdf pipeline can't run in Playwright, so the journey seeds the
  pipeline OUTCOMES (`review` then `complete`) and drives the capture UI + review
  UI for real; the extraction/merge/dedupe/PII and the two-stage flow are
  exhaustively unit-tested.
- **Single images now pause at review by default** (9.6). This is an intended
  behaviour change; the camera-session image tests were updated to drive the
  two-stage flow (extract → confirm → analyze) with every assertion preserved.
- The 10-page real duration is unmeasured here (mocked vision); the founder's run
  is the measurement, with the cap as the backstop.
