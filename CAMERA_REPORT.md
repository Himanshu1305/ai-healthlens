# CAMERA_REPORT.md — Camera uploads (Gemini vision, patient name, third-party consent)

**Session date:** 2026-08-29 · **Branch:** develop · **Rollback tag:** `pre-camera`

## What shipped

The upload form invited people to photograph their report, but the pipeline only
read **embedded PDF text** (`unpdf`) — a photograph has no text layer, so every
camera upload silently failed. This session made photographs work, end to end,
**without breaking the privacy guarantee the product rests on.**

1. **Gemini vision extraction for images**, PII stripped before analysis.
2. **Patient name** extracted from images *and* PDFs, stored **encrypted**.
3. Patient name **displayed** on results, the doctor PDF and the comparison view;
   **never** sent to the AI for analysis.
4. **Original image deleted immediately** after extraction (same rule as PDFs).
5. **Third-party upload consent** — two checkboxes + a typed signature.
6. **Deletion consent** — confirmation, plus an authority attestation for someone
   else's data.
7. **`/privacy-first`** rewritten to describe the image path honestly.

## The privacy architecture (the central constraint)

An image upload is **two Gemini calls with PII stripping between them**:

```
1. Download the image from Storage
2. CALL 1 — Gemini vision, EXTRACTION ONLY (transcribe rows; no interpretation)
3. Delete the original image from Storage immediately
4. Parse rows → CandidateRows            ← the image path and PDF path CONVERGE here
5. Canonicalise against the dictionary
6. Compute flags IN CODE (frozen flagging.ts)
7. Store patient_name ENCRYPTED (lib/crypto/fields.ts)
8. Build the AI payload via the FROZEN pii-strip.ts allowlist (age band, sex,
   allowlisted conditions, {canonicalName,value,unit,refLow,refHigh,flag} only)
9. CALL 2 — Gemini analysis, on the sanitised payload only
10. Validate, store, complete
```

- **Call 1 receives** the image (contains PII). **Call 2 receives** anonymous
  numbers only. **The analysis never sees a name** — proven by a test that inspects
  the outbound request body of the real `analyzeReport` (`tests/camera-pipeline.test.ts`).
- **The AI never decides a flag** — vision transcribes; `flagging.ts` computes the
  flag from the printed range.
- **No frozen file was modified.** `verify:pii` stays 22/22 + canary; the
  frozen-parity test stays green.

## Regression matrix — every row green

| Area | Check | Result |
|---|---|---|
| PII | Name absent from the analysis payload | ✅ spy + real `analyzeReport` (`camera-pipeline`) |
| PII | `verify:pii` 22/22 + canary | ✅ |
| Frozen parity | `_shared` copies byte-identical | ✅ `day9-frozen-parity` |
| PDF path | Unchanged, still completes | ✅ `day9-edge-pipeline` + `camera-pipeline` regression |
| Image path | Completes end to end | ✅ `camera-pipeline` (vision mocked) |
| Flags | Computed in code, not by vision | ✅ `flagFromBounds` / `flagging.ts` (frozen) |
| Vision | No invented values; unreadable flagged | ✅ `camera-vision` validation |
| Deletion | Image deleted after extraction | ✅ `camera-pipeline` (removeSpy on the image path) |
| Name | Encrypted at rest, displayed on results + PDF | ✅ `camera-schema` + `camera-display` + e2e |
| Consent | Two checkboxes, nothing pre-ticked, signature required | ✅ `camera-consent` + e2e |
| Deletion consent | Confirmation + attestation | ✅ `camera-deletion` + e2e |
| Privacy page | Both paths described honestly | ✅ `camera-privacy` + live |
| HEIC | Handled or clearly rejected | ✅ rejected client + server, with a how-to-convert message |
| Cost | Vision token delta reported | ✅ (below; folded into `reports.tokens_in`) |
| Free tier | Image counts toward the 2-report limit | ✅ `camera-pipeline` (the gate is mime-agnostic) |
| Size limit | Enforced with a clear message | ✅ 10MB (client `validateUpload` + pipeline backstop) |
| Dedupe | Works on the image path | ✅ `camera-dedupe` |
| Current column | No previous-visit values attributed to today | ✅ prompt contract + `camera-dedupe` |
| Metering | `usage_events` once, source distinguishable | ✅ `reports.input_kind` ('pdf'/'image') |

## Gates (all green)

- `lint` ✅ · `typecheck` ✅ · `build` (production OpenNext) ✅
- `vitest`: **1922 passed**, 3 failed — the pre-existing `batch2-phase1` live-DB
  founder-row assertions (lesson #35), unrelated to this session.
- `verify:pii` 22/22 + canary ✅ · `verify:content` 0/0 ✅ · `verify:seo` 200 /
  100% ✅ · `verify:rls` 7/7 ✅
- Playwright: camera specs + upload/results/mobile-density regressions **30/30**,
  `site-coverage` **22/22 (0 orphans)**, density within budget.

## Deploy (both halves, live)

- **Edge Function** `process-report` → **version 4, ACTIVE** (carries the vision
  code). Deployed via the now-fixed `npm run deploy:edge` (`npx supabase`).
- **Worker** `aihealthlens` → **Version `8a244e8e-db78-4d02-81c0-44e608f5eb81`**,
  live on `readmyreport.com` + `www` + `*.workers.dev`.
- Live-verified: apex/www/`/privacy-first`/`/upload` all 200; the two-path
  disclosure renders (PDF / photo / Gemini / "deleted within seconds"); publish
  gating intact (`/parameters/psa` 404, `/parameters/hba1c` 200).
- Staging `llms.txt` / `search-index.json` restored after the production build
  (lesson #27) — no committed artifact drift.

## Cost / token delta (#13)

A PDF report costs **0 extraction tokens** (local `unpdf`, no API). An image
report adds **one Gemini vision call (call 1)** on top of the identical analysis
call (call 2). The pipeline folds the vision tokens into `reports.tokens_in/out`
and adds a flash-rate cost estimate, so real per-image cost is attributable in the
DB (join on `reports.input_kind = 'image'`).

**Estimated marginal cost of an image report** (to be confirmed by the founder's
real-photo test, which records the actual usage): a lab-report image at
`gemini-flash-latest` is on the order of **~1,300–1,800 input tokens** (image tiles
+ the transcription prompt) and **~150–400 output tokens** for the JSON rows —
roughly **≈ ₹0.02–0.03 per image report** above a PDF report. The analysis call is
unchanged from a PDF report.

**Abuse exposure (unchanged, stated plainly):** there is still **no rate limiting
on upload** (a pre-existing open item). Vision calls cost more than free local
extraction, so a script uploading images repeatedly would drain Gemini credits
faster than one uploading PDFs. Rate limiting was **not** built this session (out
of scope) — the founder should weigh whether the image path now makes it worth
prioritising.

## Downstream sweep (#8.4b)

- **`usage_events`** — one `report_analysis` row per report; the source is
  distinguishable via `reports.input_kind` (no duplicate rows).
- **`audit_log`** — `recordThirdPartyConsent` writes exactly one entry per consent
  action (`consent_third_party_upload` / `consent_third_party_deletion`).
- **Search index / `llms.txt`** — regenerated after the privacy change; the body
  text isn't part of either artifact, so there was no diff; staging versions
  restored.
- **Results assistant** (`explain_simpler`) — operates on the stored
  `report_parameters` (deterministic), which are identical whichever path produced
  them; unchanged.
- **Comparison view** — reads `report_parameters` + `report_date` + `patient_name`;
  renders reports from both paths together (and now names the person per column).

## MANUAL PROOF — the founder checklist (the real gate)

Automated tests **mock** the vision API. Only a real photograph proves the
feature. Please:

1. **Photograph a real printed lab report** on a phone and upload it (Camera tab).
2. **Confirm the report completes** — reaches `complete`, not `failed` at `ocr`.
3. **Check the extracted values match the paper exactly** — verify **at least five
   values** and **both bounds of a printed range**. *Any* mismatch is a correctness
   failure, **not** a rounding difference.
4. **Confirm the patient name appears** on the results page ("Report for …").
5. **Confirm the original image is gone** from the `intake` storage bucket.
6. **Query the analysis payload / logs** and confirm **no name** was sent to the AI.
7. **Upload the same report as a PDF** and confirm **both produce the same values**.
8. **Upload for a family member** and confirm the **attestation** appears (two
   checkboxes, nothing pre-ticked, signature required) and the report is attributed
   to that person.
9. **Try an iPhone HEIC photo** and confirm it is **clearly rejected** with the
   how-to-convert message (we reject HEIC rather than risk an unreliable read).

**If Gemini vision proves unreliable at transcription** (step 3 fails), the honest
outcome is to **stop accepting images** rather than ship a feature that invents lab
values — a hallucinated value on a health report is the worst failure this product
can produce. Removing the camera input is a legitimate result. The `pre-camera`
tag is the rollback.

## Rollback

```bash
git reset --hard pre-camera
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
```
The migrations (0017 patient_name, 0018 input_kind, 0019 third-party consent) are
additive and safe to leave.
