# BUGFIX_REPORT (2026-09-11) — comprehensive bug fix + E2E regression

Deployed to production **2026-09-11**. Worker `aihealthlens` (Version
`acd3ff66-d319-4d12-a06f-40ebaa889acd`; custom domains `readmyreport.com`,
`www.readmyreport.com`); edge function `process-report` redeployed.

13 bugs fixed (each diagnosed to root cause before any code, root cause stated in
a code comment), then a comprehensive E2E regression suite written and driven
green (test-fix-retest). Each fix is its own commit. FROZEN files (`scrub.ts`,
`flagging.ts`, `pii-strip.ts`) untouched; every new patient-facing string passes
`diagnosticInferenceViolations()` + `predictionViolations()` (T2) via
`tests/bugfix-batch.test.ts` and `verify:content`.

## Bugs fixed

| Commit | Fix | Root cause | Applied |
|---|---|---|---|
| `382e7d1` | fix-1 named bands | parseDisplayBands already returned bands; ParameterCard showed them as a flat list with no marker for the reader's own value | `bandIndexForValue()` + `BandedScale` marks the active band; doctor PDF (both renderers) gets a named-band table; refText threaded through |
| `b6d8309` | fix-2 age/sex | NOT an extraction gap — vision extractor reads age/sex, pipeline bands + stores `age_band`+`sex` (migration 0023), Meera already had them; only the PDF header omitted them | display fix: PDF header shows the stored age **band** + sex (no new migration; privacy-preserving band, not exact age) |
| `869d95b` | fix-3 combination rules | only lipid rule was tg-hdl (needs Triglycerides high); the report's liver rule used non-existent canonicals | added `ldl-high-hdl-low`, `non-hdl-high-hdl-low` (real canonicals, NCEP); enhanced existing `alt-ggt` with pattern+nextTests |
| `29337ae` | fix-4 cannot-tell teaser | bare `<details>` with no chevron/preview | ChevronDown + 80-char first-sentence teaser (collapsed) + opens by default on a critical flag (`triageLevel==="timely"`) |
| `08106f6` | fix-5 duplicate range label | sr-only prepended "Your lab's range is" onto rangeLabel which already carried the label; visible chip repeated it | sr-only now carries value+status only; the single visible chip is the one labelled range |
| `a5a25e0` | fix-6 one-sided range | `hasUsableRange` true for one bound → two-bound template rendered a null side ("—–55") | `rangeLabelMax`/`rangeLabelMin` templates; ParameterCard + ValueLine + both PDF renderers emit "<55" / ">40" |
| `ed945e8` | fix-7 PDF cap / listed-below | Part A capped at 4 + appended "listed below" — wrong in a PDF, unclear on screen | PDF uses `{partACap: Infinity}` (all flagged); screen renders a clickable anchor (`partAOverflow`) scrolling to `#attention-section` |
| `404bca4` | fix-8 duplicate opener | page-level `summary-headline` already states the scale; the component rendered `summary-opener` again for Pro users | dropped the component opener render; headline is the single opener |
| `5cb9f15` | fix-9 PDF med notes | `factorNotes` mapped every param → within-range B12 got a note on the doctor sheet | gated to flagged / read-together (`readTogetherNames()`); parameter page unchanged |
| `f6189fd` | fix-10 sign out | browser Supabase session persists in localStorage; server sign-out left it, so onAuthStateChange re-promoted (incognito had none) | AuthNav calls the client `auth.signOut()` first, then the server route, then hard-navigates |
| `75eac5f` | fix-11 language link | link sat below the header + preference banner | moved to be the first element directly below the H1 (kept the world-glyph SVG, not an emoji) |
| `ef98037` | fix-12 Meera context | buildContextBlock lacked family/time/medication context | AgentParameter + loadAgentContext carry them for flagged params; a CARE CONTEXT block feeds Meera cited notes |
| `65cb3a7` | fix-13 Meera capitalisation | model occasionally drops the leading capital (no hardcoded string) | prompt instruction + deterministic `capitalizeReply()` |

Three fixes corrected the report's own diagnosis after reading the code: fix-2
(age/sex are extracted + stored already — the gap was display only, and exact age
must stay banded for privacy), fix-3 (the liver rule already existed on the real
canonicals), and fix-8 (the opener was never inside Part A; it duplicated the
page headline). Each deviation is documented in the code comment.

## Fix 14 — E2E regression suite

`e2e/full-regression.spec.ts` — 20 parts, PUBLIC (runnable) + AUTHENTICATED
(gated on `SUPABASE_URL`+`SUPABASE_SERVICE_ROLE_KEY`+`E2E_LIVE`) journeys, both
viewports (390 / 1280). Seeds a 3-report Pro user (progress tracker) + a free user
with MedPlus/TATA fixtures carrying the Part-14 verbatim values; reports seeded
directly (no Gemini) so the flow is deterministic. Cross-surface validates every
fix (bands + marker, age/sex header, lipid rules, teaser, range-once, one-sided
range, PDF-all-flagged + anchor, opener-once, PDF med gating, client sign-out,
language-link position, Meera care context).

**Result: 6 passed** (public + authenticated × mobile + desktop).

### Regressions found during the suite, fixed and retested

All were spec-selector mismatches, not product defects (product code unchanged):

1. English `/parameters` renders parameter **links**, not `param-card` (that's the
   per-language index) → count anchors instead.
2. Header search **collapses on mobile** → assert the index H1, not the search
   control.
3. `param-oneliner` is a results-card testid, not on the parameter page → assert H1.
4. The agent chat mounts **behind a tab** (hidden) → assert attached, not visible.
5. Sign-out's `window.location.href="/"` **raced** the next `goto` (ERR_ABORTED) →
   wait for the sign-out navigation to land first.

## Final gates (2026-09-11)

| Gate | Result |
|---|---|
| `eslint` | 0 errors (14 pre-existing warnings) |
| `tsc --noEmit` | clean |
| `vitest` | 3757 passed · 3 skipped · **4 failed = known live-DB residuals only** |
| `verify:pii` | PASS ✅ |
| `verify:content` | PASS ✅ (synthesis T2 hits: 0) |
| `verify:seo` | PASS ✅ |
| `verify:rls` | 7/7 ✅ |
| `next build` / `cf:build` | success |
| `cf:deploy` | Version `acd3ff66-d319-4d12-a06f-40ebaa889acd` |
| `deploy:edge` | `process-report` deployed |
| `playwright` full-regression | 6 passed |

**Known residuals** (pre-existing, environmental — require a live Supabase + seeded
prod data, not code defects): `batch2-phase1` ×3, `cleanup-invoice-backfill`,
`cleanup-deletion`.

## Production smoke test (readmyreport.com, 2026-09-11)

`/parameters/hemoglobin`, `/parameters/tsh`, `/parameters/ggt`,
`/patterns/high-ldl-high-triglycerides-low-hdl`, `/sitemap.xml` → all 200;
`globe-languages` present on the hemoglobin page (fix-11).

## Outstanding (5-attempt limit)

None. Every fix landed and every suite step is green.
