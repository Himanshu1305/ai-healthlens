# REDESIGN_REPORT.md — Results Page Redesign (Built From the Reader's Perspective)

**Status: BUILT, VERIFIED & DEPLOYED (2026-08-30).** Worker Version
`6ac3466e-c4ce-41c0-aed7-d6767affe9bd`; live-verified on readmyreport.com.
Rollback tag `pre-redesign`. Edge Function UNCHANGED (Worker-only redesign — the
pipeline was never touched), so `deploy:edge` was not run, consistent with the
resultsfix session.

The product formatted a lab report; it now **explains** one. The page is
restructured around what a person actually needs when they open their own
results: what stands out, what it means, what to do — with the danger surfaced
first and the noise collapsed.

---

## The research this is based on (cited in PROJECT_CONTEXT)

- **Number lines beat tables.** Horizontal coloured bars contextualising a value
  against its range reduced unnecessary alarm about near-normal results while
  extreme values still triggered concern, and "outperformed tables in terms of
  perceived usefulness." (Zikmund-Fisher et al., JMIR 2018; Torsvik et al., BMC
  Med Inform Decis Mak 2018)
- **Colour-coding alone is insufficient** — highlighting is not explaining. (BMC
  Med Inform Decis Mak 2018)
- **Visual-search efficiency predicts comprehension** — the layout problem and the
  comprehension problem are the same problem.
- **Progressive disclosure** works only when the collapsed header answers "what
  will I find if I click this?" — so within-range groups collapse behind an
  informative header, never a bare name.

**Deliberately NOT built (and never will be): the "harm anchor."** The research
supports a second marker ("many doctors are not concerned until here") but the
founder rejected it, correctly — we do not speak for doctors collectively (S3).
The reassurance comes from visual proportion (seeing 11.4 sitting barely left of a
12–15 band), never from a claim about clinical opinion.

---

## Regression matrix (9.2) — every row green

| Area | Check | Result |
|---|---|---|
| One-liner | Visible on EVERY parameter, in range or not | ✅ `redesign-card` (unit + e2e); MCV shows its one-liner |
| MCV specifically | Its explanation is visible (the shipped bug) | ✅ `e2e/redesign-card` asserts the exact `inPlainWords` VISIBLE at 390 + 1280 |
| Summary | Explains what parameters do, not just their values | ✅ `redesign-summary`; enriched Part A with cited one-liners |
| Number line | Renders all states incl. no-range | ✅ `redesign-valueline` (15) + harness e2e (7 states) |
| Critical | Never collapsed, tabbed, gated, or boundaried | ✅ `redesign-structure` + `redesign-downstream` + e2e (free user) |
| Structure | Out-of-range expanded, in-range collapsed | ✅ `redesign-structure` + e2e (expand reveals full card) |
| Accordion | Expanding reveals the full card incl. one-liner | ✅ e2e clicks the header, asserts the one-liner visible |
| Tabs | Switch panels; not used for parameters | ✅ `redesign-tabs` (ARIA/keyboard) + e2e |
| Doctor PDF | **Real download fires** | ✅ `e2e/redesign-pdf` waits for the download event (no mock) |
| Comparison | Summary, one-liners, both patient names, PDF | ✅ `redesign-compare` + e2e |
| Height | Materially lower than baseline | ✅ 4962px → 3833px at 390px (−23%) |
| Red token | Only on critical | ✅ ValueLine/PanelGroup/PDF use amber for out-of-range; red only for critical |
| Data visibility | Never blurred for free users | ✅ `sessionB-gating` (critical + values visible free) |
| pii-strip | 22/22 + canary unchanged | ✅ frozen files byte-identical to baseline |

---

## Measured outcome (9.4) — before → after

| Metric | Before (pre-redesign, measured on the tag) | After |
|---|---|---|
| Results page height @390px (14 params) | **4962px** | **3833px** (−23%) |
| Parameters showing a plain-language "what it IS" line | An in-range parameter (MCV) showed **nothing** — the one-liner was never sourced onto the card | **Every** parameter with a content page shows its `inPlainWords` one-liner, in range or not |
| Doctor PDF download | **Errored** ("We couldn't make the PDF just now") — Browser Rendering secrets never configured | **Real download fires** — rendered in-runtime with pdf-lib, no external service |
| Token delta for the summary | — | **0** — the summary usefulness fix is deterministic (display layer); the model prompt is unchanged |

Redesigned results height at 390px for the founder's full 18-parameter shape:
**6684px** (mobile) — most of which is the three tall attention cards plus the
default questions tab; the within-range groups collapse to headers.

---

## What was built, phase by phase

**Phase 1 — ValueLine (`components/ValueLine.tsx` + `lib/results/value-line.ts`).**
A pure geometry/display model + component. Shows where a value sits within/outside
the printed range as a horizontal bar. It DISPLAYS the frozen flag, never computes
status (S2). Red only for critical (S5). Honest no-range state; one-sided ranges;
10×-outside clamps without breaking layout. `aria-hidden` bar + a screen-reader
sentence + colour/icon/text status label. 390px-safe.

**Phase 2 — the summary that explains (`lib/results/synthesis.ts`).** Part A now
leads with each named parameter's cited one-liner (Content V2 `inPlainWords`, via a
new optional `bodyRole` on `SynthParam`) before stating the value — closing the
founder's "so what?" gap. **Deterministic selection is unchanged** (the safety
boundary, decision #103): code names which parameters and the order; only the
phrasing is enriched with existing, cited content. **Solved at the display layer,
NOT by re-versioning the model prompt** — the model's stored `reportSummary`
rephrase WAS the flat restatement the founder rejected, and old reports cannot be
re-run (2B), so a deterministic display fix is the only thing that improves the
founder's existing report. `ReportSummary` no longer shows the flat stored opening.

**Phase 2B — older reports.** Because the summary is deterministic (built from
stored parameter data + content, not analysis text), v2/v3/no-analysis reports all
render the same triage structure, number lines, one-liners and enriched reading.
No report is re-analysed. An all-uncomparable report renders no summary heading
(absent, never present-and-empty).

**Phase 3 — ParameterCard (`components/ParameterCard.tsx` +
`lib/results/parameter-card.ts`).** Every card — flagged OR in-range — carries the
number line, the one-liner (what the parameter IS, sourced from content so it shows
even for an in-range value the model never wrote about, e.g. MCV), what this value
means (AI prose when present), the direction chip (flagged + matched), and the
"Learn about X" link AFTER the explanation. The content lookup is unconditional (a
row un-matched to the dictionary whose printed name still resolves to a content
page keeps its one-liner/note/link).

**Phase 4 — triage by attention (`lib/results/triage.ts` +
`components/PanelGroup.tsx`).** 1) critical + urgent message first, expanded,
visible to free users, OUTSIDE any boundary/accordion/lock (S1); 2) the count
headline + the enriched reading; 3) results needing attention as full expanded
cards; 4) results within range collapsed by panel group (header = name + count +
"all within range"); uncomparable values in their own honest collapsed group. A
group with any flagged value is never in the collapsed section.

**Phase 5 — tabs (`components/Tabs.tsx`).** Questions / What this means overall /
For your doctor become an accessible tab set (role tablist/tab/tabpanel, arrow +
Home/End keyboard nav, roving tabindex, 44px targets). Tabs are NEVER used for the
parameters — those stay fully visible above. Fixes the founder's "the doctor PDF
is almost not visible." Gating unchanged: a free user sees the tab with a
LockedSection inside, not a hidden tab.

**Phase 6 — doctor PDF (`lib/pdf/doctor-summary-pdf.ts`).** ROOT CAUSE
(reproduced deterministically): the PDF depended on Cloudflare Browser Rendering
(`CF_ACCOUNT_ID` + `BROWSER_RENDERING_TOKEN`), never configured, so every request
returned `pdf_service_unconfigured` → the founder's exact error. FIX: render the
PDF IN-RUNTIME with pdf-lib — no external service, no browser, no secrets. A4,
Helvetica, status = colour marker + WORD (greyscale-legible), red only for
critical. Carries the redesigned content (enriched reading, flagged values,
changes, questions, all results, disclaimer). Verified by a REAL download
assertion (no mock) and by extracting the PDF text with unpdf.

**Phase 7 — comparison page.** A deterministic "what changed" reading
(`lib/compare/summary.ts` + `components/CompareSummary.tsx`) naming which values
moved, the direction (rose/fell, uncoloured), and what each parameter does; the
one-liner for every row (always visible); the PDF now works (Phase 6). Patient
names: the table already renders a name when present — the founder's "missing
name" is a genuinely-null `patient_name` (never extracted), rendered as nothing,
never "null"/"Unknown" (it can't be invented).

**Phase 8 — downstream sweep.** All nine inventory rows addressed; density
improved (−23%); assistant unchanged (grounding tests green); content and frozen
files byte-identical to baseline; no indexed content changed.

---

## Testing standard met (visibility, not presence)

Every assertion is visibility (`toBeVisible()`), actual rendered text (the real
`inPlainWords` string), or a real interaction outcome (expand → card visible; click
tab → panel changes; **click Download → a real download event fires**), at both
390×844 and 1280×800, with zero console errors asserted, across free and pro/
unlimited fixtures. The MCV and doctor-PDF checks are the exact cases previous
sessions shipped broken; both now fail loudly if regressed.

## Full sweep (Phase 9.1)

lint ✅ · tsc ✅ · vitest **2111 passed** / 3 pre-existing live-DB failures
(lesson #35) ✅ · verify:pii 22/22 + canary ✅ · verify:content 0/0 ✅ ·
verify:seo 200 ✅ · verify:rls 7/7 ✅ · test:e2e **414 passed / 1 skipped / 0
failed** (2 pre-existing upload-gate flakes pass on retry; site-coverage 0
orphans; mobile-density budgets met) ✅ · production cf:build ✅ · deployed +
live-verified ✅.

---

## Founder verification (9.5) — kept short by design

1. Open a completed report — does the summary tell you something you didn't
   already know from the numbers? (It now leads each named value with what that
   parameter does in the body.)
2. Find MCV (in range) — is there an explanation under it? (Its one-liner now
   renders.)
3. Click "For your doctor" → "Download for your doctor" — does a PDF download?
   (It now renders in-runtime; a real download is asserted in CI.)
4. Open `/dashboard/compare` — is there a summary, and are both patient names
   shown? (Where a report has a stored name; a report with no extracted name shows
   nothing, never "Unknown".)

The authenticated results/compare pages could not be loaded as the founder in this
environment (no session), but the exact report shapes are seeded and proven at 390
+ 1280. **If any of these four fail on the founder's real report, the automated
tests were wrong and this must be said, not spun.**

---

## Sequencing — the two queued prompts

Both `prompts/DOCGATE.md` and `prompts/CANCER.md` should run AFTER this session.
**CANCER in particular must be re-read once this redesign lands**, because its
page-rendering assumptions have changed: the results page is now a triage of
critical → attention → collapsed-within-range with a tabbed secondary area and a
per-parameter `ParameterCard` (a new content marker must render through
`ParameterCard`/`ValueLine`, not the old inline card).

## Accepted / pending

- **The real gate is the founder reloading their own report** (authenticated) —
  automated tests seed the exact shapes and prove all four outcomes at 390 + 1280.
- **The old Browser-Rendering doctor-PDF secrets are now irrelevant** for the
  doctor PDF (it no longer uses them). The invoice PDF (Session A, test-mode) still
  uses `renderPdfFromHtml`; that path is untouched and out of scope here.
- **`buildDoctorSummaryHtml` is retained** (used by content tests) but is no longer
  the render path.
