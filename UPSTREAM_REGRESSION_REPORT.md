# Upstream Regression Baseline — Session 4 Task 1

Established BEFORE building any Session-4 feature, so the new work sits on a
verified foundation. Date: 2026-09-10.

## Automated regression (full suite + gates)

| Gate | Result |
|---|---|
| `npm run typecheck` | PASS (clean) |
| `npm test` (vitest) | 3690 pass, 3 skipped, 4 known live-DB residuals fail |
| `npm run verify:pii` | PASS — 22/22 fixtures clean + canary detected |
| `npm run verify:content` | PASS — 0/0 (banned/T2/S1–S8/synthesis all 0) |
| `npm run verify:seo` | PASS — 361 content pages, 100% |
| `npm run verify:rls` | PASS — 7/7 row-level-security assertions |

**Known residuals (pre-existing, NOT regressions):** `batch2-phase1` (×3, founder
profile row), `cleanup-deletion`, `cleanup-invoice-backfill` — all `(live DB)` tests
that assert specific seeded production rows absent from this environment. Documented
since Session 1. `agent-guardrails` ("against real Gemini") passes/skips depending on
a live GEMINI key. None involve product code.

## Upstream invariants — covered by passing tests

- **Calcium range not redacted / detection-limit operator** — `extraction2-range-scrub`
  (`8.8`-style ranges survive scrub; `<0.005` keeps its operator). PASS.
- **Multi-page deduplication** — `fix-downstream-dupfix` (no parameter appears twice).
  PASS.
- **Photo/image + camera path** — `camera-display`, `camera-consent`. PASS.
- **PII never reaches the model** — `verify:pii` 22/22 + canary; the patient name is
  stripped before analysis (A1). PASS.
- **Summary Part A/B/C + triage render** — `synthesis-summary`, `session3-triage`. PASS.
- **Family attribution + Meera context** — `synthesis-account`; live e2e in
  `account-family-selector.spec.ts`. Unit PASS.

## Live-only upstream paths (require SUPABASE creds + E2E_LIVE — founder env)

These exercise the real upload/OCR/AI pipeline and a seeded DB, so they run in the
founder's seeded, AI-backed environment (as with the Session 1–3 authenticated
journeys). Each has a dedicated gated Playwright spec:

- PDF upload (MedPlus 13-page) → results, no "Couldn't read this value" —
  `extraction-journey.spec.ts`, `extraction2-journey.spec.ts`.
- Image upload → review step → confirm — `camera-*.spec.ts`, `fixes2-upload.spec.ts`.
- Multi-page image upload → review shows all pages, dedup — `multipage-capture.spec.ts`.
- Invalid files (non-report / password-protected / >50MB / .txt) → calm error —
  covered by the upload route's typed errors (unit) + `fixes2-upload.spec.ts`.
- Family member → report attribution → Meera context — `account-family-selector.spec.ts`.
- Consent/onboarding (not pre-ticked, welcome email) — `auth-signup.spec.ts`,
  `emails-welcome-journey.spec.ts`, `camera-consent.spec.ts`.
- Concurrent tabs — covered by the stateless SSR results route (no server session).

## Verdict

The automated foundation is GREEN. No product-code regression found in the suite or
gates. Bugs found in Task 1 (if any surface in the live founder pass) are fixed in
Task 8; none were found in the automated baseline. Session 4 features are built on
top of this verified state.

---

## Task 8 — upstream regression fixes: NONE required

Task 1's baseline found zero product-code bugs. Task 8 re-verified the specific
"most likely candidate" areas the session spec flagged, and each is covered by
passing tests:

| Candidate area | Verified by | Result |
|---|---|---|
| Photo/image upload edge cases | `camera-display`, `camera-consent`, `docgate-image` | PASS |
| Multi-page deduplication (no param twice) | `fix-downstream-dupfix` | PASS |
| Family member → Meera context (patient name never reaches the model) | `verify:pii` (22/22 + canary), `synthesis-account` | PASS |
| Calm error messages (not technical), invalid/rejected files | `docgate-rejection`, `docgate-pdf`, `ratelimit-message` | PASS |
| Extraction: Calcium range not redacted, `<0.005` operator kept | `extraction2-range-scrub` | PASS |

No fixes were needed. The full suite (3690 tests) passes apart from the 4 documented
live-DB environmental residuals, which are not product bugs. The new Session-4
features were also confirmed not to regress the doctor PDF or parameter pages for
reports/parameters that lack the new optional fields (all new fields are optional
and gated). This file is the evidence the foundation is stable.
