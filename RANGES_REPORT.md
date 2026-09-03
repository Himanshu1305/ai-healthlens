# RANGES session — banded ranges, the phantom flag, and site corrections

**Date:** 2026-09-03 · **Branch:** `develop` · **Spec:** `prompts/RANGES.md`
(Phases 0–8) · **Rollback tag:** `pre-ranges`

Two safety-critical parser bugs on a real 13-page lab report, plus 14 site
corrections (C1–C14). No frozen file was touched (`pii-strip.ts` / `scrub.ts` /
`flagging.ts` and their `_shared/` copies are byte-identical to `pre-ranges`);
`verify:pii` stayed 22/22 + canary throughout.

---

## Reproduction (Phase 0 — evidence, not theory)

**Bug 2 — the "Low" was NOT a stored flag.** The founder's live
`report_parameters` for every lipid showed `ref_low=null, ref_high=null,
ref_source="none", flag="unparsed"` — which is CORRECT: the frozen flagging path
(`computeFlag` / `flagFromBounds`) refuses to flag a null range, so R1 already held
in data and `flagging.ts` needed no edit (R2 safe). The visible "Low" was the
desirable-band keyword leaking into the **unit** during extraction
(`Cholesterol - Total` stored with unit `"mg/dL Low"`, rendered as "164 mg/dL Low").

**Bug 1 — `parseRange` failed on band-LABEL-prefixed bounds and multi-band blocks:**

```
"3.5 - 8.5"                              -> {low:3.5, high:8.5}   ✓ (R6)
"< 200" / "<150" / ">=40" / "200–239"   -> parsed ✓ (bare forms already worked)
"Desirable: <100"                       -> {}                    ✗ label prefix broke ^<
"Low (desirable): < 200 … High: >/= 240"-> {low:200, high:200}   ✗ blind nums[0],nums[1]
```

## The fixture parses (Phase 2 — end-to-end through `extractCandidateRows`)

```
Cholesterol - Total  unit="mg/dL"  ref_high=200          flag=normal   (was the phantom "Low")
Triglycerides        unit="mg/dL"  ref_high=150          flag=normal
Cholesterol - HDL    unit="mg/dL"  ref_low=40            flag=low      (26 is genuinely below the printed 40)
Cholesterol - LDL    unit="mg/dL"  ref_high=100          flag=high     (121 is above the printed desirable <100)
Uric Acid            unit="mg/dL"  ref_low=3.5 high=8.5  flag=normal   (R6 — simple range unchanged)
Platelet Count       unit="Lakhs/cumm"  (compound unit preserved)
```

The full band text is kept in `report_parameters.ref_text` (migration 0027) and
shown on the results page: "Desirable: under 200 · Borderline: 200–239 · High: 240
and above".

---

## Regression matrix

| Area | Check | Result |
|---|---|---|
| Bug 2 | No flag without a range | ✅ `flagFromBounds(_, null, null)` → "unparsed" (all values) |
| Bug 2 | flagging.ts unchanged | ✅ `git diff pre-ranges` empty for every frozen file |
| Bug 1 | `< 200` parses | ✅ {high:200} |
| Bug 1 | `>= 240` and `>/= 240` parse | ✅ {low:240} |
| Bug 1 | En-dash `200–239` parses | ✅ {low:200,high:239} |
| Bug 1 | Multi-tier bands → the desirable band | ✅ Total Chol → 200, LDL → 100, HDL → 40 |
| Bug 1 | Uric Acid `3.5 - 8.5` still parses | ✅ (R6) |
| Bug 1 | Total Cholesterol 164 not flagged Low | ✅ flag=normal, unit "mg/dL" |
| Bands | All printed bands shown on results | ✅ `printed-bands` |
| C1 | Zero "vault" occurrences | ✅ 0 in app/components/lib/locales/content |
| C2 | Deletion confirmation visible | ✅ `file-deleted-confirmation` (completed only) |
| C3 | Range explanation present | ✅ how-it-works FAQ |
| C6 | Both disclaimers removed | ✅ |
| C7 | Compliance section rewritten | ✅ "Which privacy laws apply" — DPDP/GDPR/HIPAA |
| C8 | Why us in nav, privacy in footer | ✅ |
| C11 | No comparison on /pricing | ✅ no `<table>` |
| C13 | Meera in Pro features | ✅ on /compare |
| — | verify:pii 22/22 + canary | ✅ |
| 3B | Photo path parses bands identically | ✅ same `parseRange`; ref_text + sanitizeUnit added |
| 3B | Doctor PDF handles a null flag | ✅ "Not compared" |
| 3B | Meera never infers an unprinted range | ✅ real-Gemini probe 7/7 (reliable across runs) |
| 3B | No question generated without a range | ✅ unparsed matches no flag pattern |
| 8.3b | Stored phantom flags cleared | ✅ NONE existed — all 16 null-range rows already `flag=unparsed` |
| — | Free user sees all ranges unblurred | ✅ e2e Part 2 |
| — | No horizontal scroll at 390px | ✅ mobile e2e |

## Gates

- `lint` · `typecheck` — clean.
- `test` (vitest) — **3003 passed / 4 failed / 3 skipped**. The 4 are the live-DB
  baseline (3× `batch2-phase1` founder-id + `cleanup-deletion`/`cleanup-invoice-
  backfill`) from the production data loss flagged in OVERNIGHT — not this session.
- `verify:pii` 22/22 + canary · `verify:content` 0/0 · `verify:seo` PASS ·
  `verify:rls` 7/7 · `site-coverage` 0 orphans · `mobile-density` 7/7.
- e2e (isolated, both viewports): `ranges-upload-journey` 4/4 + `ranges-content-
  journey` 2/2. The full suite is skipped locally (consent-gate + auth
  rate-limiting, documented in CLEANUP lesson 95).
- `build` / `cf:build` — production build succeeds.

## Deploy

- Web: Cloudflare Version `71398d61` (cf:build + cf:deploy).
- Edge: `process-report` **version 12** (ACTIVE) — the range parser lives in the
  pipeline, so the Edge Function bundle was rebuilt (126.3 kb, with the new
  sanitizeUnit import) and redeployed (deploy:edge).
- `git checkout public/llms.txt`.
- Live 200: `/` `/how-it-works` `/privacy-first` `/security` `/compare` `/pricing`
  `/why-readmyreport`. Spot-checked live: how-it-works has the no-training FAQ +
  "easy to understand" and no "vault"; /pricing has "Why us" in nav + the full-
  comparison link; /privacy-first says "Which privacy laws apply".

_Note: a follow-up removed the same "no online service can promise perfect
security" disclaimer from /analyze (C6's stated reasoning is general); it ships on
the next build._

## 8.3b — stored data

The preview `SELECT … WHERE flag IS NOT NULL AND ref_low IS NULL AND ref_high IS
NULL` returned **0 rows** with a real (non-unparsed) flag. All 16 null-range rows
already carry `flag=unparsed` (the correct value). So there was **no phantom flag
to clear** — confirming the phantom "Low" was a display/unit artefact, never a
stored flag. No re-analysis and no UPDATE were performed.

## Founder checklist

**Re-upload the same 13-page PDF** — the lipid parameters now show their reference
ranges, and Total Cholesterol (164) is no longer flagged Low (it is desirable under
the printed `< 200`). `/how-it-works` says nothing about a vault; `/pricing` has no
comparison table; "Why us" is in the nav.

## UNPROVEN / accepted

- The 4 live-DB baseline failures (production data lost outside this session).
- The upload journey seeds a completed report (the local Playwright server cannot
  run the Supabase edge pipeline); the actual PARSE is proven end-to-end in
  `tests/ranges-parser.test.ts` against the founder's verbatim fixture strings.
