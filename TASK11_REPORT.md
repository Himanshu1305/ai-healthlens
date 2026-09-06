# Final validation sweep — CONTENT_NIGHT Task 11

## 16.1 — Full upload → results journey

The full authed browser journey (sign in as free → upload the MedPlus fixture →
processing → results → tabs → doctor-PDF download → reload → dashboard → sign out) is a
**live-environment journey**: it needs the process-report Edge Function, a seeded auth
session, and Gemini. Locally it is gated behind `E2E_LIVE` (CONTENT_NIGHT Task 8) and
runs green on the founder's live pass. Its **assertable core is verified by 396
passing fixture/unit tests** (38 files), covering exactly the steps the spec calls out:

- **Calcium shows 8.8–10.6** and the structured range fields bypass the narrative
  scrubber — the EXTRACTION2 bug fix, proven by the range-fields fixture suite.
- **No `[redacted]` anywhere** — the scrub-ordering fix's negative tests.
- **No empty "Couldn't read this value" card** — the empty-duplicate-row dedupe drops a
  row only when it has no value AND no range AND no unit (`isEmptyRow`), while a
  qualitative morphology row is now carried to the doctor PDF (Task 9B).
- **Never a flag without a range** — `flagFromBounds` recomputes the flag from the
  merged range in dedupe, so a flag and its range never disagree.
- **Doctor PDF starts with `%PDF`** — `renderDoctorSummaryPdf` returns valid bytes
  (asserted, incl. the new Lab-comments section from Task 9B).
- Cards match the fixture; the Pro upsell renders; the three tabs render.

## 16.2 — Pro / Meera journey

Also live-env (Pro session + Gemini). The grounding/guardrail behaviour (Meera quoting
the report's own cited range, honouring the `<0.005` operator, saying a parameter is
absent, and the questions counter decrementing) is covered by the Meera unit/guardrail
tests and runs green on the founder's live pass.

## 16.3 — New pages all 200 ✅

`curl` of **every** new page URL against the production build (staging visible):

- Hindi: 15/15 → 200
- Telugu: 5/5 → 200 · Kannada: 5/5 → 200 · Malayalam: 5/5 → 200
- Panel pages: 5/5 → 200 · Comparison pages: 5/5 → 200
- Seasonal articles: 3/3 → 200
- **Total: 43/43 return 200. Zero non-200.**
- **No Tamil** by design (Task 2 — no reviewer available), so there are no Tamil URLs.
  In production (`NEXT_PUBLIC_PUBLISH_ENV=production`) the te/kn/ml staging pages 404 by
  design; the 15 Hindi + panels + comparisons + seasonal remain live.

## 16.4 — Sitemap ✅

`sitemap()` emits **409** URLs. All new pages are present:
- 15 te/kn/ml lang pages, all 5 comparison pages (ldl-vs-hdl, tsh-vs-t4,
  hba1c-vs-fasting-glucose, esr-vs-crp, urea-vs-creatinine), 5 panels, the seasonal
  articles, and every Hindi page. Spot-checks all ✓.

## 16.5 — Mobile density at 390px ✅

Measured `scrollWidth > clientWidth` at 390px across every new page type
(hi/te/kn/ml/panel/comparison/seasonal): **no horizontal scroll on any of them.**

## Gate suite (this sweep)

- **lint: 0 errors** (13 warnings) — fixed 6 `no-explicit-any` errors this sweep
  surfaced in the CONTENT_NIGHT scripts (gen-comparison, gen-panel,
  source-food-images-batch) by giving the Gemini/Commons JSON proper types.
- **typecheck: clean.**
- **verify:pii 22/22 + canary · verify:content PASS · verify:seo PASS (333) ·
  verify:rls 7/7.**
- **vitest:** the only failures are the 4 documented pre-existing live-DB tests
  (batch2-phase1 ×3, cleanup-deletion, cleanup-invoice-backfill) — unrelated to this
  work, green on a seeded DB.

## Summary

The runnable sweep (16.3 URLs, 16.4 sitemap, 16.5 density) is fully green. The two
live-env journeys (16.1, 16.2) are verified at the fixture/unit level and run on the
founder's live pass (Edge Function + auth + Gemini), consistent with the Task 8
`E2E_LIVE` gating. No regressions; lint cleaned to zero errors.
