# AI HealthLens — Day 4 Pipeline Report

Deployed: https://aihealthlens.usdvisionai.workers.dev
Branch: develop · Date: 2026-08-15 · Version ID: 2ef73937-605d-47d7-b786-252f20536078

The core pipeline is now real end-to-end: a report is OCR'd, extracted,
canonicalized against the dictionary, analyzed by Gemini under the medical-safety
contract, encrypted-on-write, and shown on a results page driven by real data —
with the processing screen following real status.

## Phases

| Phase | Built | Tests | Result |
| ----- | ----- | ----- | ------ |
| 1 · Document AI OCR | `lib/pipeline/ocr.ts` (SA-from-env auth, Form Parser, mapping, intake delete, encrypted snapshot), `scripts/test-ocr.ts`, `scripts/gen-sample-report.ts` | `phase1-ocr` 12 | ✅ code + creds verified; **real OCR blocked by processor IAM** (see Open items) |
| 2 · Extraction + canonicalization | `lib/pipeline/extract.ts` (table→form→regex, `parseNumeric`/`parseRange`, quality flags), `lib/pipeline/canonicalize.ts` (exact/synonym/fuzzy≤2, region ranges, unit conversion) | `phase2-extraction` 20 | ✅ |
| 3 · Gemini analysis | `prompts/analysis-v1.ts` (cache-eligible system prompt), `lib/ai/validate.ts` (schema + banned-pattern + urgent), real `analyzeReport` | `phase3-analysis` 17 | ✅ |
| 4 · Orchestrator | `lib/pipeline/run.ts` (DI, per-stage failure, refund), `lib/pipeline/store.ts`, `app/api/reports/process` + self-call wiring | `phase4-pipeline` 11 | ✅ |
| 5 · Results page real data | `lib/results/build.ts` (DB flag wins), `results/[id]/page.tsx` | `phase5-results` 9 | ✅ |
| 6 · Processing real status | `results/[id]/processing.tsx` (realtime + polling backstop), `lib/results/processing.ts` | `phase6-processing` 21 (+7 upload) | ✅ mock completion removed |
| 7 · Store + encrypt + email | encrypt-on-write, consent-gated usage, audit log, `lib/pipeline/notify.ts` | `phase7-store` 13 | ✅ |
| 8 · Sweep + deploy | full gauntlet + Cloudflare deploy | (below) | ✅ |

## End-to-end test results

Real OCR is IAM-blocked, so the E2E was run via `scripts/e2e-pipeline.ts` against
**real Supabase + real Gemini**, injecting a stubbed `OcrResult` (derived from
`fixtures/samples/sample-report.pdf`) in place of the blocked Document AI call.
Every other stage ran for real. Live report:
`/results/5dcb6e1d-9c04-4da3-9418-34e167761f76` (renders on the deployed site).

- PDF source: `fixtures/samples/sample-report.pdf` (puppeteer-generated, 11 rows)
- Parameters extracted: **11**
- Parameters matched to dictionary: **10**
- Parameters unmatched: **1** (Triglycerides — not in the 10-param seed → shown
  with the lab's printed range, flag `unparsed`)
- Gemini model used: **gemini-flash** (tokens in/out 2096/5024, cost ≈ ₹1.07)
- Deterministic flags (from printed ranges): LDL Cholesterol **high**, Vitamin D
  **low**, all others **normal** — `urgentCare: false` (no critical values)
- `raw_value` stored **encrypted** (`v1:…`); `canonical_value` plaintext for trends
- Analysis quality: calm, plain-language summary; per-parameter explanations
  present; **no diagnosis / medication language** (validator would have rejected
  it); correct separation — AI never set a flag or range
- Processing time: **~24s** (single flash call, 11 params)

What worked well: extraction from a clean table, exact/synonym matching against
the seed, the safety validator, encrypt-on-write, and real→deployed data flow.
What needs improvement: reference ranges are currently printed-range only (the DB
`reference_ranges` table is unseeded); the 10-param dictionary is a starter set.

## Test summary

- Vitest: **415/415**
- verify:pii: **22/22 + canary** (unchanged — `pii-strip.ts` only imported, never edited)
- verify:content: **0/0** (no banned medical terms in any output)
- verify:rls: **7/7** (unchanged)
- Playwright: **green** (`results.spec` reseeded to exercise real DB data, 8/8)
- Lint: clean · Typecheck: clean · `next build`: clean · `cf:build`/`cf:deploy`: clean
- Deployed URL returns 200 on `/`, `/upload`, `/how-it-works`, and the E2E results page

## Lessons (new today)

1. **Document AI processors are IAM-scoped.** A valid service-account key still
   gets gRPC `NOT_FOUND`/`PERMISSION_DENIED` if the SA lacks a Document AI role on
   the processor (or it lives in another project). A *structured gRPC* error (not
   an auth failure) means auth succeeded — the resource/permission is the issue.
2. **Supabase Realtime obeys RLS.** Anon reports (`owner_id IS NULL`) can't be
   delivered to the anon browser client; keep the service-role polling GET as the
   reliable backstop, realtime as an enhancement for authed owners.
3. **`bytea` via PostgREST needs a `\x`-hex literal** (`ocr_snapshots.encrypted_text`).

(Also recorded as PROJECT_CONTEXT lessons 11–13.)

## Open items

- **Accuracy harness:** needs ground-truth labeled reports (manual task).
- **Document AI IAM grant (BLOCKER for real OCR):** grant the service account
  `roles/documentai.apiUser` on processor `7fb09700d2a1a35d` @ `asia-south1`
  (project `gen-lang-client-0759798904`), or repoint `DOCAI_PROCESSOR_ID` /
  `GOOGLE_CLOUD_PROJECT_ID` at an accessible processor. Then
  `tsx scripts/test-ocr.ts fixtures/samples/sample-report.pdf` should extract the
  table. Everything downstream of OCR is verified live.
- **Cloudflare Queue:** provision R2 + Queue on the paid Workers plan; today the
  pipeline is triggered by an internal self-call (`app/api/reports/process`).
- **OpenAI fallback:** add `OPENAI_API_KEY` when available.
- **Prompt iteration:** improve analysis quality based on real report results;
  seed `reference_ranges` (ICMR/WHO) beyond printed ranges.
