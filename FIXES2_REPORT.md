# FIXES2_REPORT — Results & Comparison fixes, age/sex context, tumour markers

Session executed `prompts/FIXES2.md`: PART A (nine results/comparison fixes)
then PART B (tumour marker pages). Branch `develop`. Rollback tag `pre-fixes2`.

---

## PART A — the nine findings (regression matrix)

| # | Finding | Fix | Verification |
|---|---|---|---|
| 1 | Explanation before the value on comparison | `lib/compare/summary.ts` movement-before-role; `CompareTable` one-liner moved to a full-width row **below** the value row | `fixes2-ordering.test.ts`; journey bbox check |
| 5 | Same ordering problem on the results summary | `lib/results/synthesis.ts` Part A: value sentence before the body-role one-liner | `fixes2-ordering` + `redesign-summary` order assertions |
| 2 | Ranges missing from the comparison | `lib/compare/build.ts` per-lab-aware: shared **range column** (same identified lab + identical bounds) vs **per-cell** ranges (different labs, ranges that differ, or **any null lab_name** → honest default) | `fixes2-compare-ranges.test.ts` (pos/neg-critical/edge); journey |
| 3 | Doctor PDF must still work | in-runtime pdf-lib path unchanged; reflects new naming/questions | journey `waitForEvent('download')`, non-empty file |
| 4 | "Doctor visit summary" mis-named | renamed **"For your doctor"** on heading, HTML title/subtitle, filename (`for-your-doctor-<date>.pdf`); matches tab + button; old string gone | `fixes2-duplicate-naming.test.ts` (grep + rendered) |
| 6 | Two "About retesting" sections | cross-report questions use a DISTINCT `about_changes` bucket ("Changes since your last report") | `fixes2-duplicate-naming` + journey `toHaveCount(1)` |
| 7 | Too many / too basic questions | removed the explanatory "what does that mean for me specifically" questions; cap 12 → **6**; sex-specific **cited** questions where a body publishes a sex threshold (Hemoglobin [WHO], HDL [NCEP ATP III]) | `fixes2-questions.test.ts` (banned-pattern list) |
| 8 | Capture gender + age from the report | `report-meta.ts` `extractAgeSex` (PDF) + vision transcription (image); stored as an **age BAND, never the exact age**; fed to the FROZEN pii-strip allowlist via a band-midpoint year of birth; absent → null, never inferred; migration 0023 | `fixes2-agesex.test.ts`; `verify:pii` 22/22 + canary; frozen-parity green |
| 9 | Lab captured as a package name | `report-meta.ts` rejects package/panel language + uses accreditation/lab-word signals; `sanitizeLabName` guards the **vision path** (the actual source of the bug); null over a wrong name | `fixes2-labname.test.ts` (rejects "MDx Joints & Bones Wellness") |
| — | Critical values still first, ungated | unchanged S1 critical-section | journey `critical-section` visible |
| — | `verify:pii` 22/22 + canary | unchanged frozen allowlist | green |

**Root-cause note (finding 9):** `extractLabName("MDx Joints & Bones Wellness")`
already returned `null` in the PDF path — the wrong value came from the **vision
path**, where the model returned the prominent package heading. Both paths are
now sanitised.

Part A deployed: Worker Version `2e627b83`, Edge Function `process-report`
version 7, migration 0023 applied to prod `ayoqespnnkoqkxdahihv`. Live: `/`,
`/login`, `/parameters/hba1c` = 200; `/dashboard/compare` = 307; gated
`/parameters/psa` was 404 before Part B, now 200 (published).

---

## PART B — tumour markers

### Category standard (permanent)

Every tumour marker page and results card: **C1** leads with what the marker
**cannot** tell you (cited, first); **C2** benign causes before serious, each
cited; **C3** trends matter more than one value; **C4** the calm category banner
(info icon, never red); **C5** a critical marker still renders its urgent message
first, ungated; **C6** age/sex specificity only where citable. No value band
unless a named source publishes one — else the honest no-band fallback.

Enforced by `scripts/verify-content.ts` `scanTumourMarkers` (C1 lead + cited, C2
benign-first + each cited with a document title, C3 trend note, no invented band)
BEFORE any page was written.

### Published (production) — 4

| Marker | Panel | Lead citations |
|---|---|---|
| PSA | prostate | AUA 2023, EAU 2024, ACS 2023 |
| Free PSA | prostate | AUA 2023, EAU 2024 |
| Free-to-Total PSA Ratio | prostate | AUA 2023, EAU 2024 |
| CA-125 | gynaecological | ACOG 2016, NACB 2008 |

Each passes `verify:content` and `verify:seo`, renders C1-first with benign
before serious, the C4 banner (no red), and the honest no-band state.

### Held back (staging) — the remaining markers, and why

- **Beta-hCG** — held as a tumour marker deliberately: its dominant use is
  pregnancy, and leading a pregnancy-hormone page with cancer framing would
  mis-serve and alarm its typical reader. It stays its existing pregnancy page.
- **Thyroglobulin** — pre-existing staging; not rewritten to the standard this
  session.
- **HE4, ROMA score, CEA, CA 19-9, AFP, CA 15-3, CA 27-29, Anti-Thyroglobulin
  antibody, Calcitonin, LDH, Beta-2 Microglobulin, SPEP, Free Light Chains, NSE,
  Chromogranin A, SCC antigen** — not authored to the cited category standard
  within this session's scope. Per the prompt's own rule ("publishing well beats
  21 with one weak page"), they remain `publishEnv: 'staging'` (404 in
  production) pending authoring to the standard. The infrastructure (type,
  verifier, banner, results integration, gating) is in place, so each is a
  content-only addition to `content/parameters/facts/tumour-markers.json`.

**Panel taxonomy note:** the published markers sit under existing panels
(`hormones`). A dedicated "tumour markers" panel/pillar is the correct home for
the full set and is recommended before the GI/breast/haematological markers are
published, so they do not appear under an unrelated panel pillar.

### Results-page integration (Phase 11)

- **11.1 (decision: never collapse — option 1):** a `markers` triage bucket
  renders every non-critical tumour marker as a full **expanded** card, never
  collapsed, even in range — an in-range marker is exactly the result a reader
  most wants context on. A **critical** marker still goes to the critical bucket,
  urgent message first (C5).
- **11.2:** a no-band marker renders the honest `ValueLine` no-range state, never
  a fabricated band.
- **11.3 (decision: per-card):** the C4 banner + C1 framing render on each marker
  card, so a reader scanning cards never has to have read a page-level banner.

### Doctor PDF (13.2)

Carries the C4 banner (both HTML + pdf-lib paths) when the report contains any
tumour marker.

### Nav (13.5)

Reachable via `/parameters`, **not promoted** in the top nav — this content
should be found by someone who needs it, not pushed at every visitor.

---

## Citation audit (published markers)

All citation bodies resolve to recognised bodies (`lib/content/citations.ts`;
added AUA, EAU, ACS, American Cancer Society, NCCN, SGO, CAP). Every benign and
serious cause carries a `document` title (enforced). URLs were **not** invented —
none are asserted where not verified.

---

## Founder checklist (14.5) — which the automated specs already assert

1. `/dashboard/compare` — value before explanation + ranges visible → **asserted**
   (`fixes2-journey` bbox + range-column visibility).
2. A report — exactly one "About retesting" + fewer/useful questions →
   **asserted** (journey `toHaveCount(1)`; `fixes2-questions`).
3. `/parameters/psa` — leads with what PSA cannot tell you → **asserted**
   (`fixes2-cancer` DOM-order bbox).
4. Doctor sheet downloads + named correctly → **asserted** (journey download
   event + `for-your-doctor` filename).

**What the specs cannot cover (stated plainly):** the founder loading their **own
authenticated** completed report on a cold load (only the account owner can);
and the **live Edge Function** completing a real upload end-to-end (depends on
Gemini) — the upload spec asserts the UI transition + seeds completion, and the
pipeline is covered by unit tests.

---

## Gates (final)

lint · tsc · vitest **2185 passed** / 3 pre-existing live-DB failures (lesson
#35) · verify:pii 22/22 + canary · verify:content 0/0 · verify:seo 203 ·
verify:rls 7/7 · full e2e · production cf:build.
