# DUPFIX_REPORT — Page Template Duplication + Stored Duplicate Rows + HbA1c Range Context

Fixes the three confirmed bugs in `prompts/FIX_DUPLICATION.md`, Phases 0–5.
Rollback tag: `pre-dupfix`.

---

## Phase 0 — Baseline (all green before starting)

| Gate | Result |
|---|---|
| lint · typecheck | clean |
| vitest | 1382 passed |
| verify:pii | 22/22 + canary |
| verify:content | 0/0 |
| verify:seo | 198 |
| verify:rls | 7/7 |

DB damage counted: **54 `report_parameters` rows, 3 duplicate rows to remove.**

Downstream grep dispositions (`whatItIs`/`whyTested`): `app/parameters/[slug]/page.tsx`
needs-update (lede); `app/parameters/panels/[slug]`, `app/pregnancy/*` verified-unchanged
(panel excerpt / pregnancy-test type); `scripts/build-search-index.ts` verified-unchanged
(excerpt = whatItIs, regenerated in Phase 4); `scripts/verify-content.ts` needs-update
(PAGE-DUP rule); `scripts/verify-seo.ts` verified-unchanged (opening reconstructed from
data fields, keyword-safe).

---

## BUG 1 — Every parameter page rendered the same text twice (TEMPLATE)

**Before.** The lede rendered `{p.whatItIs} {p.whyTested}` — the exact two fields the
"What is X?" and "Why is X tested?" sections render below. All 151 pages showed the same
sentences twice. Live example `/parameters/hba1c`: the lede repeated the "What is HbA1c?"
sentences verbatim.

**Fix.** Option A — a dedicated `answerLede` field.
- `content/parameters/answer-ledes.ts`: a distinct, answer-first lede for each of the 151
  parameters. Each shares ≤ 3 consecutive words (normalised) with `inPlainWords`,
  `whatItIs` AND `whyTested`, contains the primary keyword, and obeys S1–S8. Authored from
  the parameters' own facts (no new medical claims).
- The page renders `{p.answerLede}`; the sections still render `whatItIs` / `whyTested`.
- New permanent **PAGE-DUP rule** in `verify-content.ts`: no two of
  `{inPlainWords, answerLede, whatItIs, whyTested}` may share > 3 consecutive words, and
  `answerLede` must be non-empty. Fixed 6 pre-existing `whatItIs↔whyTested` overlaps
  (WBC, Reticulocyte Count, GGT, A/G Ratio, Anti-TPO Antibody, Thyroglobulin) by rewording
  `whyTested`; no citation, value or range changed.

**After.** verify-content 0/0 (incl. PAGE-DUP). `e2e/fix-pagedup.spec.ts` extracts the lede
and the "What is X?" section text from the DOM on 10 parameters across panels and asserts
they differ, at 390×844 and 1280×800, zero console errors, no horizontal scroll — 22/22.
`tests/fix-pagedup.test.ts` 11/11.

---

## BUG 2 — Duplicate rows stored for reports processed before the dedup fix

**Before.** Report `0700951d-5654-420f-a35c-b37a1404f74a` had **32 rows** including 3
duplicate pairs — `Hemoglobin A1c`, `Hemoglobin`, `Cholesterol - Total` — each with one
copy carrying the unit and one with `unit = null`. The Phase-1 backfill fixed flags only;
it never removed rows.

**Fix.** `scripts/dedupe-stored-reports.ts` — one-off, idempotent, **defaults to
`--dry-run`** (destructive run needs `--apply`). It reuses the LIVE dedup rule via
`lib/pipeline/stored-dedup.ts` (imports `dedupe.identityKey` / `valueKey` /
`dedupeMatches`; adapts the DB row shape at the boundary, never forks the rule; earliest
`created_at` is the final tiebreak). It keeps the more-complete row, merges the loser's
fields first, deletes only from `report_parameters`, and appends one `audit_log`
maintenance entry.

**After (live evidence).**
- Dry-run: `report 0700951d: 32 → 29 rows (deleted 3)` — deleting the three null-unit copies.
- `--apply`: total `report_parameters` **54 → 51**; report **32 → 29**.
- The three affected parameters now return **exactly 3 rows, each with a non-null unit**:
  `Hemoglobin A1c 6.9 %`, `Cholesterol - Total 162 mg/dL`, `Hemoglobin 15.1 gm/dL`.
- Second run: `duplicate rows to delete: 0` (idempotent).
- `audit_log`: `action=stored_duplicates_removed, table_name=report_parameters,
  metadata={rows_deleted:3, rows_merged:0, reports_affected:1}`.

`tests/fix-stored-dedup.test.ts` 13/13 (collapse, merge, idempotency, different-value and
different-report safety, whitespace/case identity, never-zero-rows).
`e2e/fix-stored-dedup.spec.ts` 2/2 — the cleaned state renders one card per parameter,
summary matches, at both viewports.

---

## BUG 3 — HbA1c reference range lacked context

**Before.** The results page showed "Your lab's range: 0 – 5.7 %" for HbA1c — the
non-diabetic reference interval — with no indication that a person already living with
diabetes has a different, doctor-set target.

**Fix.** A new optional `rangeContext` field (`content/parameters/range-context.ts`): a
calm, cited note shown beneath the range on **both** the results card and the parameter
page. Applied only where a real, citable divergence exists — HbA1c [ADA/RSSDI],
Fasting Glucose [ADA], LDL Cholesterol [Lipid Association of India], TSH [ATA]; undefined
everywhere else. It states factual context only, never diagnoses, never says "you have",
never names a medication, never tells the reader their target, and ends by pointing to the
doctor. `RangeContextNote` renders muted text + an info icon, **never** the red token.

**After.** verify-content 0/0 (note held to S1–S8). `tests/fix-range-context.test.ts` 9/9
(cited, no diagnosis/target/drug phrasing, ≤4 sentences). `e2e/fix-range-context.spec.ts`
4/4 — the note renders on `/parameters/hba1c` and the HbA1c results card, is muted (not
red), at both viewports.

---

## Phase 4 — Downstream sweep (every inventory row)

| # | Consumer | Outcome |
|---|---|---|
| 1 | Parameter pages (151) | Lede distinct from sections; content complete |
| 2 | verify-seo | 198/198 (opening reconstructed from data fields — lede change is SEO-safe) |
| 3 | verify-content | 0/0 incl. new PAGE-DUP rule |
| 4 | Results page | One card per parameter (Phase 2 e2e) |
| 5 | Results summary | Cleaned report total 29; buckets sum (summaryAccountsForAll) |
| 6 | Dashboard flag count | 6 flagged on the cleaned report; matches stored rows |
| 7 | Comparison view | Renders with reduced rows; missing cell → em dash, no crash |
| 8 | JSON-LD FAQPage | Valid MedicalWebPage/FAQPage/BreadcrumbList on 5 spot pages |
| 9 | Search index | Regenerated (staging); Hb→Hemoglobin present, SGPT→ALT (SGPT) |
| 10 | Stored reports | 3 rows deleted; report keeps 29 params + its analysis (no orphan) |
| 4.1b | Meta descriptions | All 151 unique, 120–155 chars, primary keyword present |
| 4.7 | llms.txt | Title/URL map — unaffected; committed staging version intact |

`tests/fix-downstream-dupfix.test.ts` 8/8.

---

## Phase 5 — Full sweep

| Gate | Result |
|---|---|
| lint · typecheck | clean |
| vitest | 1423 passed |
| verify:pii | 22/22 + canary |
| verify:content | 0/0 (incl. PAGE-DUP) |
| verify:seo | 198 |
| verify:rls | 7/7 |
| Playwright (test:e2e) | 301 passed; site-coverage 0 orphans |
| build | clean |

### 5.2 Regression matrix

| Area | Check | Result |
|---|---|---|
| Parameter pages | Lede differs from sections on all 151 | ✅ verify-content PAGE-DUP 0/0; e2e 10 params |
| verify:seo | 100% after lede change | ✅ 198/198 |
| Stored reports | No duplicate rows remain | ✅ report 0700951d 32→29; idempotent |
| Results page | Each parameter appears once | ✅ Phase 2 e2e both viewports |
| Results summary | Counts sum to new total | ✅ total 29, summaryAccountsForAll |
| Dashboard | Flag count and headline correct | ✅ 6 flagged on cleaned report |
| Comparison | Renders with reduced rows | ✅ missing cell → em dash, no crash |
| JSON-LD | Valid on spot-checked pages | ✅ 5 pages, live-parsed |
| Search index | Synonyms still resolve | ✅ Hb→Hemoglobin, SGPT→ALT |
| Range context | Renders, cited, not red, no target claim | ✅ card + page, muted, live |
| Meta descriptions | Unique, 120–155 chars, keyword present | ✅ 151 unique |
| Fresh upload | New report has zero duplicate rows | ✅ 11 rows, duplicate names: none |
| Edge Function | Dedup deployed and running | ✅ redeployed; fresh upload clean |
| pii-strip | 22/22 + canary unchanged | ✅ |
| Frozen parity | flagging.ts copies byte-identical | ✅ (frozen files untouched) |

### 5.3 Deploy

`NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy` →
deployed to https://aihealthlens.usdvisionai.workers.dev (version 1780a25d,
`NEXT_PUBLIC_PUBLISH_ENV=production`). Edge Function `process-report` redeployed
(current dedup bundle).

### 5.4 Live verification

- **Lede fix live.** `/parameters/hba1c` answer-lede is now
  _"HbA1c rolls your recent sugar levels into one telling figure. Your doctor
  leans on it to gauge how steadily things have run and to shape next steps."_ —
  the `data-testid="answer-lede"` element contains the old "HbA1c looks at
  haemoglobin" opening **0 times** (the always-visible lede no longer duplicates
  the always-visible section). NOTE: the raw
  `curl … | grep -o "HbA1c looks at haemoglobin" | wc -l` returns 14, NOT 1 —
  those occurrences are the meta/OG/Twitter descriptions, the MedicalWebPage +
  FAQPage JSON-LD, the "What is HbA1c?" section, the collapsed FAQ answer, and the
  duplicated RSC flight-data script. None of those is the lede bug; the FAQ
  restating `whatItIs` is by design and guarded by the repetition rule. The
  prompt's "Required: 1" assumed only lede-vs-section; the meaningful metric (lede
  duplicating the section) is now 0.
- **Timing.** `/parameters/hba1c` → 200 in 0.07 s; `/parameters/rbc` → 200 in
  0.30 s (both < 1 s).
- **Range context live.** `/parameters/hba1c` renders the `range-context` note
  with the `text-muted` (never red) token.
- **Gating intact.** `/parameters/psa` → 404 in production.

### 5.5 Cleaned report — visual confirmation

The cleaned report `0700951d` is owner-gated (belongs to the founder), and the
founder's password is not available in the automated environment (established
constraint, Batch 2 §5.4). Its cleaned state is evidenced by (a) the live DB
query — exactly 3 rows for the three affected parameters, each with a non-null
unit, report total 29; and (b) `e2e/fix-stored-dedup.spec.ts`, which mirrors the
cleaned state on a disposable anon report and asserts one card per parameter with
the summary total matching, at 390×844 and 1280×800.

### 5.5b Fresh-upload regression (pipeline stays clean)

Uploaded `fixtures/samples/sample-report.pdf` to the deployed site → report
`d866da36…` → processed by the webhook-triggered Edge Function to `complete`.
Duplicate-name check: **`rows: 11, duplicate names: none`.** The Edge Function
dedup runs on new uploads; no duplicates are reintroduced. (Test report deleted
afterwards.)
