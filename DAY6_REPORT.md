# DAY 6 / DAY 8 REPORT — Exact-Value Capture, Units, Report Mechanics & Publish Gating

> This prompt was authored as "Day 6" but executed after Day 7 (per its sequencing
> note). It inherits all Day-7 standards (plain language S1–S8, direction field,
> uncapped grouped questions, mobile density). Deployed to production and verified
> on the live site.

**Deployed:** https://aihealthlens.usdvisionai.workers.dev
(`NEXT_PUBLIC_PUBLISH_ENV=production`, version `0a8df1f3-…`).

## Phase table

| Phase | What shipped | Unit tests | Playwright |
| ----- | ------------ | ---------- | ---------- |
| 0 | Publish gating (`lib/publish.ts`), verifier extensions (T7 drugs/dose, T8 symptoms, T3 adjacency; SEO keyword/density/JSON-LD/title/orphan), keyword fields, `e2e/site-coverage.spec.ts` | `day6-phase0` (12) | site-coverage (18) |
| 1 | Exact-value bands for 10 params + honest fallback; `ValueBands.tsx`; band values in search index | `day6-value-bands` (13) | `day6-bands` |
| 2 | `lib/units.ts` (cited conversions), `UnitProvider` + `UnitConverterCard` (no localStorage) | `day6-units` (9) | `day6-units` |
| 3 | Source-in-title + band-source merge; RSSDI/NIN/FOGSI/ACOG recognised | `day6-citations` (12) | `day6-citations` |
| 4 | Report-mechanics pillar + 7 sub-pages; synthetic `DummyReport` | `day6-mechanics` (13) | `day6-mechanics` |
| 5 | 4 lab-format guides (layout, not brand) + non-affiliation disclaimer | `day6-formats` (6) | `day6-formats` |
| 6 | Report-analyzer intent: `/analyze` + homepage additions + panel CTAs | `day6-analyze` (9) | `day6-analyze` |
| 7 | Cancer markers gated to staging | `day6-gating` (8) | `day6-gating` |

**Full sweep (green):** ESLint · `tsc` · vitest **1037** · verify:pii **22/22 + canary**
· verify:content **0/0** · verify:seo **198 pages** · verify:rls **7/7** · Playwright **187** ·
`cf:build` · production deploy verified live.

**Navigation coverage:** 222 public routes in the sitemap; 215 content routes;
**215 reachable within two clicks; 0 orphans.**

## Coverage map — value bands (the honest record)

**Received real, cited value bands (10):**

| Parameter | Bands | Body |
| --------- | ----- | ---- |
| HbA1c | Normal / Prediabetes / Diabetes | ADA (+ RSSDI context) |
| Fasting Glucose | Normal / Prediabetes (IFG) / Diabetes | ADA |
| LDL Cholesterol | Optimal → Very high (5) | NCEP ATP III (+ AHA/ACC) |
| HDL Cholesterol | Low / Acceptable / Protective (sex-specific) | NCEP ATP III / AHA-ACC |
| Triglycerides | Normal → Very high (4) | NCEP ATP III |
| Total Cholesterol | Desirable / Borderline / High | NCEP ATP III |
| Hemoglobin | Severe/Moderate/Mild low → usual (sex-specific) | WHO |
| eGFR | G5 → G1 (KDIGO stages) | KDIGO |
| Vitamin D (25-OH) | Deficiency / Insufficiency / Sufficiency | Endocrine Society (contested note) |
| Ferritin | Depleted / Low / usual (iron stores) | WHO |

**Did NOT receive bands (141 parameters) — no authoritative, citable banding
exists, so they render the honest fallback** ("There is no widely-accepted set of
value bands for this parameter. Compare your result with the reference range
printed on your own report…"). No bands were invented to fill the template.
Notable parameters deliberately left to the fallback despite being in-scope:

- **TSH** — the reference interval is lab-, method-, age- and pregnancy-dependent;
  bodies (ATA) direct you to the lab/population range rather than a fixed banding.
- **Creatinine** — sex-, age- and muscle-mass-dependent; eGFR (banded, KDIGO) is
  the standardised staging measure instead.
- The remaining CBC indices, liver enzymes, electrolytes, most vitamins/minerals,
  cardiac markers, inflammation markers, urine components and hormones — no single
  named body publishes universal value bands; the printed range governs.

## Parameters gated to staging (Phase 7)

`publishEnv: 'staging'` — built, not deleted; excluded from the production build
(no route, 404 in production, absent from sitemap/robots-disallowed/llms/search/
index), render normally in dev/staging. Awaiting a qualified medical reviewer:

- **PSA** (prostate marker)
- **Beta-hCG** (used as a tumour marker)
- **Thyroglobulin** (thyroid-cancer monitoring marker)

*Anti-Thyroglobulin Antibody is a distinct autoimmune test and is NOT gated.*

## Founder review queue

Everything new ships `reviewed: false` (amber draft banner), mechanically verified
but not clinically reviewed:

- The 10 banded parameter sections (band prose + doctor questions).
- The report-mechanics pillar + 7 sub-pages.
- The 4 lab-format guides.
- The `/analyze` landing copy.
- (Inherited) all Day-5/7 parameter, panel, and pregnancy pages remain
  `reviewed: false`.

## Open items

- Cancer-marker pages await a qualified reviewer before production publication
  (built + gated; see PROJECT_CONTEXT → Open items).
- Unit conversion is applied to parameter pages (the interactive card) and the
  provider spans panel pages; panel pages carry no numeric values to convert, so
  no card renders there — the toggle state persists across param↔panel navigation.
- Density enforcement on the primary keyword is applied to pages authored/deepened
  this session (value-band pages + new page types); legacy short-name/abbreviation
  pages keep the Day-7 lenient keyword-in-opening check (retrofitting the exact
  abbreviation into every legacy page would require rewriting content).
- `verify:rls` requires a live Supabase connection (ran 7/7 this session).

## Key lesson

**Never set `dynamicParams = false` on a dynamic route deployed to OpenNext /
Cloudflare Workers** — it serves the route class as 404 at the edge even though the
pages are prerendered. The first production deploy 404'd every `/parameters/<slug>`;
removing `dynamicParams = false` (relying on the in-page `isPublished()`/`notFound()`
guards) fixed it. See PROJECT_CONTEXT lesson #21.
