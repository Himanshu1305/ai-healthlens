# FIXES5_REPORT — Invoice PDF, Information Architecture, /admin/ranges, tumour markers

Driving doc: `prompts/FIXES5.md`. Rollback tag: `pre-fixes5`.

## PART A

### Invoice PDF via pdf-lib (Phase 1)

Root cause (founder's `wrangler tail`): `lib/invoices/render.ts` called Cloudflare
Browser Rendering, which returned `pdf_render_http_400` — never configured. The
**second** path that dependency broke (the doctor PDF was first). Fixed by
migrating to in-runtime `pdf-lib` (`lib/invoices/invoice-pdf.ts`, following
`doctor-summary-pdf.ts`), **not** by fixing the config: a GST invoice must not
depend on a third party being reachable. `lib/pdf/browser-rendering.ts` deleted
(grep-confirmed no other caller). Renders **only stored values**, never recomputes
tax. The Rupee sign is not in Helvetica's WinAnsi encoding, so **INR amounts read
`INR 199.00`** (USD `$99.00`) — stated, not a broken glyph.

### Information architecture (Phase 2)

Founder: *"dashboard, profile, settings is still confusing and overlapping.
Reports are available in dashboard as well as in profile."* Resolved by the
doing-vs-changing test:

| Surface | Owns |
|---|---|
| **Dashboard** | The report list + the SINGLE report-deletion handler (`dashboard/actions.ts`), the person selector |
| **Profile** | Identity — name, country, plan, family, delete account. **No report list.** |
| **Settings** | Preferences + consents + invoices. No reports. |

The account dropdown now closes on selection (it lives in the persistent layout).

### /admin/ranges removed (Phase 3)

The page managed `reference_ranges`, which is **intentionally empty** (the product
compares against the range printed on each user's own report). Removed the route,
the nav entry and the `setRangeVerified` action. PROJECT_CONTEXT decision 167
records why, so it is never re-added.

### Part A deploy (Phase 5)

Worker `aihealthlens` Version `e6c0d645`. No Edge Function change. Live:
`GET /api/invoices/RMR/26-27/0001` unauthenticated → **401 (not 500/502)** — the
`pdf_render_http_400` failure is gone.

## PART B — tumour markers

### Dedicated panel (Phase 6)

The four previously-published markers moved from "hormones" to a new **`tumour`**
panel with calm, honest framing.

### Published (12 total, to the C1–C6 cited standard)

Prior: **PSA, Free PSA, Free-to-Total PSA Ratio, CA-125**.
FIXES5 (8 new): **CEA, CA 19-9, AFP** (GI) · **HE4** (gynae) · **CA 15-3, CA 27-29**
(breast) · **Thyroglobulin** (rewritten from a thyroid param), **Calcitonin**
(thyroid). Each: cannotTellYou leads + cited (C1); benign causes before serious,
every cause cited to a named guideline (C2); trend note (C3); the calm banner
(C4); no invented value band; actionable patient-voice questions.

### Held back, with reasons (Phase 8)

| Marker | Reason |
|---|---|
| Beta-hCG | Pregnancy-dominant — a tumour-marker page risks confusing the pregnancy use. Stays staging (404 in production). |
| Anti-Thyroglobulin Antibody | An autoimmune antibody, not a cancer marker — does not fit the benign-vs-cancer C1–C6 cause structure. Stays the existing thyroid param. |
| LDH · Beta-2 Microglobulin | Already published in their PRIMARY contexts (cardiac, kidney). Their tumour use is secondary; not duplicated as tumour markers (caught as a duplicate H1). |
| SPEP | A protein-electrophoresis tracing, not a single numeric marker. |
| Free Light Chains · ROMA | A ratio / a composite risk score — not the single-marker template. |
| NSE · Chromogranin A · SCC antigen | Niche; not authored to the cited standard this session. |

**Publishing twelve well beats seventeen with weak pages** (prompt 7.3).

### Citation audit

Every cause on every published marker carries `body` + a full `document` title.
Bodies used, all recognised (approved in `lib/content/citations.ts`): AUA, EAU,
ASCO, NACB, NCCN, AASLD, EASL, SGO, ACOG, ATA, ACS. No URL was invented (URLs
omitted where not verified; the schema requires only the document title). No
probability or risk percentage appears without a named source (asserted per
marker).

## Combined regression matrix (Phase 9.2)

| Area | Check | Result |
|---|---|---|
| Invoice PDF | Renders via pdf-lib; real download fires | PASS — fixes5-invoice-journey (both viewports) |
| Invoice PDF | No browser-rendering import remains | PASS — deleted; fixes5-invoice-pdf grep |
| Real invoice | RMR/26-27/0001 renders correctly | PASS — Sahil Sharma/Telangana/IGST/199/168.64/30.36 |
| Dashboard | Owns the report list + deletion | PASS — fixes5-ia + fixes5-ia-journey |
| Profile | No report list | PASS — fixes5-ia-journey (toHaveCount 0) |
| Settings | No report list | PASS |
| Deletion | One implementation (dashboard/actions.ts) | PASS — grep, exactly one |
| /admin/ranges | Returns 404 (authed admin) | PASS — admin.spec; unauth 307 |
| Markers | C1 first, benign before serious, all cited | PASS — fixes5-markers + verify:content |
| Markers | Questions actionable, not explanatory | PASS — fixes5-markers |
| Held back | Correctly staging-gated, reasons stated | PASS — Beta-hCG 404 in production |
| Critical | Urgent message unsoftened (C5) | PASS — the S1 never-collapse handling is unchanged |
| Panel | Markers under their own panel | PASS — fixes5-tumour-panel |
| Doctor PDF | Still downloads | PASS — redesign-pdf + sessionB-doctor-pdf |
| Free user | Data visible, deletion available, IA correct | PASS — fixes5-ia-free-journey |
| Deletion | Persists across a reload | PASS — fixes5-ia-journey |
| Person selector | Still filters after the IA change | PASS — fixes5-ia-journey (Mum view persists) |
| pii-strip | 22/22 + canary | PASS |

## Gates (Phase 9.1, all green)

lint · typecheck · **vitest 2640/2645** (the SAME 5 pre-existing live-DB env
failures — 3 batch2-phase1 + 2 sessionA invoice-counter the founder's real
`RMR/26-27/0001` advanced past) · verify:pii 22/22 + canary · verify:content 0/0 ·
verify:seo 100% (211 pages) · verify:rls 7/7 · e2e (fixes5-invoice-journey,
fixes5-ia-journey, fixes5-ia-free-journey, fixes5-markers-journey, admin, deletion
journeys, doctor-pdf, site-coverage 0 orphans) all green both viewports ·
production cf:build clean.

## Deploy (Phase 9.3)

- Part A: Worker Version `e6c0d645`.
- Part B: Worker Version `b536cd35`.
- **The Edge Function did NOT change** this session (invoice/IA/admin/markers are
  all Next app / content, not the pipeline).
- `public/llms.txt` + `search-index.json` reverted post-build.

## Live verification (Phase 9.4)

| Path | Status |
|---|---|
| `/parameters/cea`, `/ca-19-9`, `/afp`, `/thyroglobulin` | 200 |
| `/parameters/panels/tumour-markers` | 200 |
| `/parameters/beta-hcg` (held back) | 404 |
| `/admin/ranges` (unauth) | 307 (admin gets 404) |
| `/api/invoices/RMR/26-27/0001` (unauth) | 401 (not 500) |

## Founder checklist (Phase 9.5)

1. **Settings → download your invoice.** It now renders in-runtime with pdf-lib —
   a real PDF downloads (proven by fixes5-invoice-journey; the founder's own walk
   is the final proof).
2. **Profile — is the report list gone, identity + family remaining?** Yes.
3. **Dashboard — are your reports there, can you delete one?** Yes (the single
   deletion handler; persists on reload).
4. **`/parameters/cea` — does it lead with what CEA cannot tell you, benign before
   serious?** Yes (asserted by fixes5-markers-journey at both viewports).

## UNPROVEN / accepted

- The founder's real invoice download is proven by the journey + the pdf-lib unit
  tests; the founder's own click is the final confirmation.
- Nine markers held back (Beta-hCG, Anti-Tg, LDH, B2M, SPEP, Free Light Chains,
  ROMA, NSE, Chromogranin A, SCC) — LDH/B2M keep their existing published pages;
  the rest await a future session that can author them to the cited standard.
- The 5 pre-existing live-DB vitest failures are environmental (the founder's real
  `RMR/26-27/0001` advanced the invoice counter; batch2 live-DB) — not regressions.
