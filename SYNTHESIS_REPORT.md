# SYNTHESIS_REPORT.md — Report summary, analysis v3, glossary, compare, pregnancy V2, auth verification

**Session goal (founder):** reading a value against its printed range is
something a reader can do with their eyes — the product must *read the whole
report* and make it understood, with a summary even for a single report. This
session closes that gap and finishes the surrounding pages.

Rollback tag: **`pre-synthesis`**. Ten commits, `pre-synthesis..HEAD`.

## What shipped (Phase → commit)

| Phase | Commit | What |
|---|---|---|
| 0 | `2b6a7c1` | Pre-flight + verifier extension (T2 detector, synthesis + glossary scanners) |
| 1 | `38d04e7` | Report-level summary with cited cross-parameter synthesis (deterministic Part A/B/C) |
| 1B | `a21adaf` | Older (v2) reports render the deterministic summary cleanly |
| 2 | `3fd3efd` | Analysis prompt v3 — tone parity + rephrased reportSummary + validator + golden set |
| 3 | `508303d` | Glossary page (19 terms) + inline links from parameter pages |
| 4 | `a39a93f` | Privacy declaration on the homepage (section only) |
| 5 | `7a5a25e` | Free vs paid comparison page (rows derived from entitlements) |
| 6 | `c0536e9` | Pregnancy cluster → Content V2 parity (stricter safety kept) |
| 7 | `bb4d18e` | Password reset + account deletion verified; deletion email wired |
| 8 | `625a20f` | Downstream sweep (doctor PDF summary, dedup decision, llms.txt, budgets) |

## Regression matrix (Phase 9.2)

| Area | Check | Result |
|---|---|---|
| Synthesis | No condition inferred from values (T2) | ✅ `diagnosticInferenceViolations` over all summary text + v3 prose; verify:content 0 |
| Synthesis | Only input parameters named | ✅ `orderedFlagged ⊆ input`; Part B params ⊆ report (tested) |
| Determinism | AI cannot change the selection | ✅ code selects params/pairings/order; model only rephrases (validator) |
| Safety | Critical message unblurred for free users | ✅ urgent callout above the LockedSection, not inside `data-locked` (e2e) |
| Gating | Summary locked, data visible | ✅ `LockedSection(trendInsights)`; values/flags always rendered |
| Analysis v3 | Golden set green with documented updates | ✅ day7-analysis-v2 / phase3-analysis / day9-edge-pipeline updated; v2 validator untouched |
| Tokens | Cost delta reported | ✅ +292 system (cached) / +171 user / +~40 out ≈ +210 tok/report (~₹0.03) |
| Glossary | Every inline link resolves | ✅ segmenter only emits real anchors (tested); verify:seo passes |
| Homepage | h1 unchanged, no banned absolute | ✅ exact-string assert + single `<h1>` + banned-absolute scan |
| Compare | Rows match entitlements source of truth | ✅ every gated row cross-checked vs `entitlementsFor` (tested) |
| Pregnancy | Stricter rules not relaxed | ✅ obstetrician line ×16, reassurance banned, no dose, ranges cited |
| Deletion | Zero orphans in live audit | ✅ see audit below (0 personal-data orphans) |
| Reset | Link resolves to production domain | ✅ via `redirect_to` (needs Supabase allow-list entry — decision #96) |
| Doctor PDF | Carries summary, no overflow | ✅ Section 0 "Reading of your report", bounded by caps (tested) |
| Mobile | Budgets met via bounded/locked summary | ✅ e2e: results-14 **4792px ≤ 6000**, parameter 8643 ≤ 9000, dashboard 1165 ≤ 3500 |
| Older reports | Render cleanly without a summary | ✅ deterministic summary + null-safe opening (tested) |
| New pages SEO | /glossary and /compare pass all rules | ✅ verify:seo 200 pages PASS |
| pii-strip | 22/22 + canary unchanged | ✅ FROZEN untouched |

## Gate results (Phase 9.1)

- `lint` clean · `typecheck` clean
- `verify:pii` 22/22 + canary ✅ · `verify:content` 0/0 (incl. new synthesis + pregnancy-V2 rules) ✅ · `verify:seo` 200 ✅ · `verify:rls` 7/7 ✅
- `vitest` **1834 passed, 4 failed** — all 4 pre-existing/environmental, none from this session:
  - 3 × `tests/batch2-phase1.test.ts` live-DB (founder row absent on the fresh paid project — lesson #35, pending founder re-registration)
  - 1 × `tests/phase7-ai-router.test.ts` "Gemini connectivity (live)" — a 20 s live-network timeout (`runIf(hasGemini)`), not code

## Token delta (Phase 2.4)

Representative 6-parameter report (tokens ≈ chars/4):

| | v2 | v3 | Δ |
|---|---|---|---|
| System prompt (cache-eligible) | 759 | 1051 | +292 |
| User prompt (per report) | 381 | 552 | +171 |
| Output (reportSummary) | — | ~40 | +~40 |

Marginal per-report cost ≈ **+210 tokens** (~₹0.03 at gemini-flash rates). The
system-prompt growth is cache-eligible, so amortised to near-zero after the first
call.

## Account-deletion orphan audit (Phase 7.2 — LIVE, paid DB)

A throwaway user was created, seeded across every user-scoped table + an intake
storage object, then deleted via `admin.auth.admin.deleteUser`. Never the founder.

```
=== ORPHAN AUDIT (all 0) ===
  OK  reports(owner_id): 0
  OK  report_parameters(report_id): 0
  OK  analyses(report_id): 0
  OK  ocr_snapshots(report_id): 0
  OK  family_members(owner_id): 0
  OK  user_consents(user_id): 0
  OK  usage_events(user_id): 0
  OK  deletion_requests(user_id): 0
  OK  profiles(id): 0
  OK  storage:intake/<uid>/: 0
  !!  audit_log(user_id): 1   ← INTENTIONAL, not an orphan (see below)
TOTAL personal-data orphans: 0
```

- **`audit_log` retention is by design** (migration 0009 header): append-only,
  immutable (a trigger rejects UPDATE/DELETE even for service-role), `user_id` is
  a bare uuid with **no FK** so it survives erasure. It holds `user_id + action +
  table_name + target_id + metadata` — **no PII, no names**; the uuid no longer
  resolves to any personal data.
- **Tax records retained** (`ON DELETE SET NULL`, proven by the FK defs):
  `payments`, `invoices`, `credit_notes` (user_id nulled, records kept).

## Password reset (Phase 7.1 — traced)

- Sender: **Resend** via Supabase custom SMTP; Supabase's own (unbranded) template
  supplies the content → **open item**, not rewritten here (7.1 note).
- The email link goes to Supabase's `/auth/v1/verify` then 302s to
  `readmyreport.com/reset-password/callback` via `redirect_to` — requires the
  Supabase redirect allow-list entry (decision #96, **pending founder**).
- The callback exchanges the code, `/confirm` calls `updateUser({ password })` —
  the password **does** change — then lands at `/login?message=password_reset_success`.
- An unregistered email never reveals whether the account exists (always `sent`).
- **FIX:** the `account-deleted` confirmation email was registered but never sent;
  `deleteAccountAction` now sends it (best-effort, before erasure).

## Open items / pending founder actions

1. **Supabase Auth config** (decision #96, pre-existing pending): Site URL =
   `https://readmyreport.com`, redirect allow-list includes `readmyreport.com/**`
   — required for the reset link to land on production. Custom SMTP → Resend.
2. **Supabase email templates are unbranded** (reset/confirm/recovery use
   Supabase's defaults). Branding them is a dashboard task, not code.
3. **3 live-DB `batch2-phase1` failures** clear once the founder re-registers on
   the paid project and `FOUNDER_ID` is updated (lesson #35).
4. **Edge function deploy for v3:** the analysis pipeline runs in the Supabase
   Edge Function; `pipeline.bundle.js` is rebuilt to v3 in-repo. Run
   `npm run deploy:edge` to push v3 to production (alongside the Worker deploy).
5. **Mobile budget** confirmed via the anon/free (locked, short) results path;
   the pro path is bounded by `MAX_PART_A/B` caps.

## Founder checklist (Phase 9.5)

1. Open a completed report as a **Pro** user → the "A reading of your whole report"
   section appears and reads like a person wrote it (Part A/B/C).
2. Open the same as a **free** user → the summary is locked (unlock panel), every
   value/range/flag still visible.
3. A report with a **critical** value → the urgent message is unblurred, above the
   locked summary, for a free user.
4. Open **/compare** from the footer (or the pricing page).
5. Open **/glossary**; on a parameter page (e.g. `/parameters/tsh`) click an inline
   term → lands on the right `/glossary#anchor`.
6. Request a **password reset** → branded sender (once template branded), working
   link resolving to readmyreport.com.
7. Delete a **test** account → data gone; a confirmation email arrives; invoices
   retained.
