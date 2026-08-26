# FLAGFIX — Flagging, Deduplication & Dictionary Coverage

Fix for the confirmed correctness bugs on report
`0700951d-5654-420f-a35c-b37a1404f74a` (32 parameters, only 7 correctly flagged).

## Root causes & fixes

| Bug | Root cause | Fix |
|---|---|---|
| **1 — Flagging gated on dictionary match** | `lib/pipeline/canonicalize.ts` hardcoded `flag:'unparsed'` for every UNMATCHED row even with a usable printed range | New caller-side `flagFromBounds()` computes the flag from the lab's printed range for matched AND unmatched rows, delegating all comparison to the FROZEN `computeFlag`. `flagging.ts` untouched (frozen-parity green). |
| **2 — Duplicate parameters** | Same value read from the page-1 summary table and the detail page; no dedup | `lib/pipeline/dedupe.ts` collapses same-identity + same-value rows before storage; the more complete copy wins, fields merge. |
| **3 — Poor dictionary coverage** | DB dictionary held only 10 of 151 parameters | `lib/parameters/dictionary-seed.ts` derives the seed from the site content (151 params + `aka`) + Indian-lab raw names. Live: 154 params / 647 synonyms. Match rate **32/32**. |
| **4 — Summary omitted parameters** | `computeSummary` didn't count `unparsed` | Added an `uncomparable` bucket; `normal+slightlyOutside+low+high+critical+uncomparable == total`. |
| **5 — Contradictory card message** | An `unparsed` row showed "Couldn't read this value" AND fell through to "within your lab's range" | Distinct copy per reason (`no_range` vs `unreadable`); the within-range blurb is never shown for an unparsed row; range row hidden when no usable range; enrichment gated on `parameter_id`. |

## `unparsed` reserved for exactly two cases (post-fix)
1. the value is not a finite number, or
2. no usable range exists — both bounds null, OR the `0/0` parsing artefact.

## Before → After — all 32 parameters (end-to-end reprocess through the live pipeline)

Note on `borderline_*`: the FROZEN `computeFlag` flags a value within 5% of a bound
as `borderline_low`/`borderline_high` (a threshold this session must not change).
Calcium (8.5 vs 8.8) and LDL (102 vs 100) fall in that band — the prompt's table
labelled them low/high; the authoritative frozen logic makes them the (still
out-of-range) borderline variants. What matters: none is `unparsed` any longer.

| Parameter (raw name) | Value | Range | BEFORE | AFTER |
|---|---|---|---|---|
| Hemoglobin | 15.1 | 13–17 | normal (dup ×2) | **normal** (deduped ×1) |
| RBC COUNT | 5.07 | 4.5–5.5 | unparsed | **normal** |
| Total Leucocyte Count | 6660 | 4000–10000 | unparsed | **normal** |
| Platelet Count | 1.61 | 1.5–4 | unparsed | **normal** |
| Hematocrit | 44.5 | 40–50 | unparsed | **normal** |
| MCV | 87.8 | 83–101 | unparsed | **normal** |
| MCH | 29.8 | 27–32 | unparsed | **normal** |
| MCHC | 33.9 | 31.5–34.5 | unparsed | **normal** |
| RDW-CV | 12.9 | 7.5–15.5 | unparsed | **normal** |
| Neutrophils | 51.7 | 40–80 | unparsed | **normal** |
| Lymphocytes | 32.3 | 20–40 | unparsed | **normal** |
| Monocytes | 9 | 2–10 | unparsed | **normal** |
| Eosinophils | 5.9 | 1–6 | unparsed | **normal** |
| Basophils | 1.1 | 0–1 | unparsed | **high** |
| Mean Platelet Volume | 12.3 | 7–11 | unparsed | **high** |
| Absolute Neutrophil Count | 3450 | 2000–7000 | unparsed | **normal** |
| Absolute Lymphocyte Count | 2150 | 1000–3000 | unparsed | **normal** |
| Absolute Monocyte Count | 600 | 200–1000 | unparsed | **normal** |
| Absolute Eosinophil Count | 390 | 200–500 | unparsed | **normal** |
| Absolute Basophil Count | 70 | 20–100 | unparsed | **normal** |
| Cholesterol - Total | 162 | 0–200 | normal (dup ×2) | **normal** (deduped ×1) |
| Cholesterol - HDL | 31 | 40–60 | unparsed | **low** |
| Cholesterol - LDL | 102 | 0–100 | unparsed | **borderline_high** |
| Cholesterol VLDL | 29 | 5–40 | unparsed | **normal** |
| Triglycerides | 147 | 0–150 | unparsed | **normal** |
| Calcium - Serum | 8.5 | 8.8–10.6 | unparsed | **borderline_low** |
| Creatinine - Serum | 1.01 | (none) | unparsed | **unparsed** (legitimate — no printed range) |
| Hemoglobin A1c | 6.9 | 0–5.7 | high (dup ×2) | **high** (deduped ×1) |
| Vitamin B12 | 311 | 211–911 | unparsed | **normal** |
| Vitamin D (25-OH) | 35 | 30–100 | unparsed | **normal** |
| TSH | 2.1 | 0.4–4 | unparsed | **normal** |
| Fasting Glucose | 92 | 70–100 | unparsed | **normal** |

**Result:** 32 parameters, **0 duplicates**, all matched to the dictionary, and
`unparsed` count is **1** (Creatinine, legitimately) — not 25.

## Existing stored reports (backfill)
`scripts/backfill-flags.ts` (dry-run by default, flag-column only, idempotent) was
run live: 27 unparsed rows scanned → 26 recomputed (21 normal, 2 high, 1 low, 1
borderline_high, 1 borderline_low), 1 left unparsed. 0 non-flag columns changed.
The historical duplicates on old reports remain (backfill is flag-only by design;
they are removed only by re-processing).

## Verification
- `tests/fix-flagging.test.ts`, `fix-dedup.test.ts`, `fix-dictionary.test.ts`,
  `fix-results-messaging.test.ts`, `fix-downstream.test.ts`, `fix-backfill.test.ts`
  + `e2e/fix-results.spec.ts`.
- End-to-end reprocess through the real pipeline against the live DB: **15/15**
  checks passed (`scripts/reprocess-verify.ts`).
- Full gates green: lint, typecheck, 1382 vitest, verify:pii 22/22 + canary,
  verify:content 0/0, verify:seo (198 pages), verify:rls 7/7, `npm run build`,
  frozen-parity byte-identical.

## Deploys
- Edge Function `process-report` → project `cpgopirrlqivkbtyupkl`.
- Cloudflare Worker → https://aihealthlens.usdvisionai.workers.dev
  (`NEXT_PUBLIC_PUBLISH_ENV=production`).
