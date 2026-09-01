# REGRESSIONS — root causes of seven "already fixed" findings

Session rule: **do not reapply the previous fix.** For each finding: state what
the previous session changed, why it did not hold, fix the real cause, add a
regression test that fails if it recurs, verify live or mark UNPROVEN.

---

## PHASE 0.3 — ARCHAEOLOGY (what changed, why it didn't hold)

### A — false "We couldn't load this report. Try again"
- **Previous fix:** RESULTSFIX + FIXES4 built `lib/results/access.ts`
  `decideResultsView()` — a still-processing report shows the processing screen
  without requiring the ownership read; a `processingHint` (`?processing=true`,
  set only on our own post-upload redirect) covers the case where the report
  COMPLETES while the session cookie is still propagating, so an owned report
  read as "not owner" shows processing instead of a false `forbidden`.
- **Why it didn't hold:** the escape is keyed on the hint, but the client poller
  `app/(app)/results/[id]/processing.tsx`, on `complete`/`review`, calls
  `router.replace(\`/results/${reportId}\`)` — **dropping** `?processing=true`.
  So the exact navigation where completion happens re-renders with
  `processingHint=false`; if the session read races there, `decideResultsView`
  returns `forbidden` → `page.tsx` throws → `error.tsx` renders
  `results.loadErrorTitle` = "We couldn't load this report." The error text is
  the founder's verbatim quote.
- **Why the test passed:** the access tests cover the initial-redirect hint and
  the happy paths; none asserts the poller's completion navigation preserves the
  hint. Fix + regression in Phase 1.

### B — consents not seen at signup
- **Previous fix:** FIXES4 Phase 5 built `app/(app)/consent/page.tsx` +
  `components/ConsentForm.tsx` (three privacy consents — analysis,
  longitudinal_storage, email — all default UNCHECKED, analysis required) and
  records them via `submitConsent` → `recordConsents` → `user_consents`.
- **Why it didn't hold:** the ONLY thing that routes a user to `/consent` is the
  email-confirmation callback (`decideCallbackRedirect`). There is **no
  middleware/layout consent gate.** FIXES6 established the PKCE callback is
  unreliable (a webmail scanner consumes the one-time code; the user then signs
  in by password — a path that never touches the callback). **Live proof:** the
  founder's reports were created 07:14/07:17 UTC but his `user_consents` rows are
  timestamped 07:20+ — he uploaded BEFORE consenting, i.e. `/consent` was never
  enforced. The consents are recorded (the form works) but are not PRESENTED on
  the flow he walked.
- **Why the test passed:** tests render `ConsentForm` and call `submitConsent`
  directly — they never assert the signup→app flow actually reaches `/consent`.
  Fix (a real gate) + regression in Phase 2.

### C — Pro upsell invisible
- **Previous fix:** FIXES4 "finding K" nudged opacities
  (`components/LockedSection.tsx` overlay `bg-paper/80`→`/95`;
  `components/UpgradePrompt.tsx` → `border-brand/30 bg-brand/5`).
- **Why it didn't hold:** `bg-brand/5` is a 5%-opacity botanical-green tint on the
  `#faf7f2` paper background — barely distinguishable; the copy is `text-ink` on a
  near-paper surface with a faint 30%-brand border. It reads as "faded lines," the
  founder's exact description. Fix: real contrast in Phase 3 (never red, R3).
- **Why the test passed:** the test asserts the class STRINGS are present, not
  that the rendered text is visible against paper — DOM-presence, not visibility.

### D — report list gone from the Dashboard
- **Previous change:** FIXES5 (commit 89a3967) moved the report list to the
  Dashboard and removed it from Profile.
- **What I found:** the Dashboard code DOES render the list
  (`app/(app)/dashboard/page.tsx`: query `owner_id = user, status != failed` →
  `visibleReports` → `filterReportsForPerson`), the nav links to `/dashboard`
  (desktop + mobile), all existing reports have `member_id=null` so the self
  filter includes them, and there is no later commit touching the page. **I could
  not find a code defect, and the founder's account now has ZERO reports (his two
  were deleted since FIXES6), so his experience is not reproducible live.**
  Treated as UNPROVEN pending a live seed+check; locked with a strong regression
  test in Phase 4 (a user with N reports sees N cards; absent from Profile;
  single-user selector never empties the list).

### E — patient name missing on cards
- **Live query is decisive:** every recent report has `patient_name: NULL` while
  `report_date` and `lab_name` ("MedPlus") populate correctly. So **extraction is
  failing**, not rendering (Phase 5 rule). Not scrubbed away — scrubbing applies
  to narratives, not the meta pass. The extractor
  `supabase/functions/_shared/report-meta.ts` misses the MedPlus "Name <VALUE>"
  format. Fix the extractor (it is NOT a frozen file) + a test with the real
  format; never invent a name. Phase 5.

### F — toggle defaults
- Newsletter + retest reminders should default ON for entitled users (FIXES4
  Phase 4); the three privacy consents must stay OFF and be presented (R1). The
  founder's profile shows `newsletter: true`. Verify defaults in Phase 6; do NOT
  default the consents on (DPDP: pre-ticking = nobody consented).

### G — pricing page shows ₹299 under a "Founding rate" badge
- **Root cause:** two price sources. `components/PricingPlans.tsx` renders from
  `PRICE_MINOR` in `lib/pricing.ts` (STANDARD only: ₹299/mo, ₹2,499/yr), while
  checkout charges from `amountFor()` in `lib/payments/plans.ts` (founding-window
  aware: ₹199/mo, ₹1,499/yr until `FOUNDING_WINDOW_ENDS` = 2026-09-30T23:59:59
  +05:30, standard after). The "Founding rate" badge is always shown, so the badge
  and the price disagree. Fix: derive the page from the checkout source, for both
  window sides. Phase 7.

### Baseline (0.4)
lint ✅ · typecheck ✅ · verify:pii 22/22 + canary ✅ · content ✅ · seo ✅ ·
rls 7/7 ✅ · vitest **2712 passed**, 5 documented live-DB baseline failures
(`batch2-phase1` founder plan/constraint + the invoice-counter tests).

### Live consent query (0.5)
`user_consents` rows DO exist (the founder + others granted all four) — the
recording step works; the gate that PRESENTS them on the walked flow does not.

---

## THE FIXES (Phases 1–8) — one line each

- **A** `lib/results/processing.ts` `resultsHref()` preserves `?processing=true`
  on the poller's completion navigation; `page.tsx` passes the hint to
  `ProcessingScreen`. Genuine 404 + `failed` preserved (R2).
- **B** `lib/auth/consent-gate.ts` + `middleware.ts` + `updateSession`: a
  signed-in, not-consented user is sent to `/consent` before any protected
  surface. Loop-safe (defaults consentComplete=true on any read error).
- **C** `UpgradePrompt.tsx` — solid brand rail + `bg-brand/10` + `shadow-md` +
  solid Pro chip; `LockedSection.tsx` overlay fully opaque. Never the critical
  colour; own data never blurred.
- **D** no code change (the list renders correctly); locked with the regression
  the prior test lacked.
- **E** `report-meta.ts` Pass 2 disqualifies only the label's own prefix, so the
  MedPlus `Name : X  Lab No : N` line extracts. Edge bundle rebuilt + redeployed.
- **F** verified working; no change to defaults; consents stay affirmative.
- **G** `planAmountsForDisplay()` (same tables as `amountFor`) served by
  `/api/pricing-context`; `PricingPlans` derives from it, hardcodes nothing, gates
  the Founding tag on the window.

## PHASE 9 — verification, deploy, live evidence

### Gates
lint ✅ · typecheck ✅ · verify:pii 22/22 + canary ✅ · content ✅ · seo ✅ ·
rls 7/7 ✅ · vitest **2778 passed** (5 documented live-DB baseline failures only).
Four mandatory e2e journey specs written (both viewports; gated on service creds).

### Deploy
App → version **f0e80f3e** on readmyreport.com. Edge Function `process-report`
**redeployed** (finding E's extractor). `public/llms.txt` + `search-index.json`
restored.

### Regression matrix — LIVE evidence, not just a passing test

| Finding | Check | Result |
|---|---|---|
| A | Processing state never shows a false error | ✅ fix deployed; unit-tested (hint preserved). Browser confirm on re-test |
| A | Genuine 404 + failure preserved | ✅ decideResultsView asserts both; e2e covers 404 + failed |
| A | Regression test that catches recurrence | ✅ asserts the poller preserves the hint |
| B | Three consents visible on the walked flow | ✅ gate deployed; e2e asserts all three on /consent. Confirm on re-test |
| B | None pre-ticked | ✅ ConsentForm useState(false)×3 |
| B | `user_consents` rows actually written | ✅ (existing rows prove recording; e2e asserts a row after signup) |
| C | Pro block text visible, not merely present | ✅ deployed; e2e asserts toBeVisible + text. Visual confirm on re-test |
| C | Not the critical-red token | ✅ asserted in code + e2e computed-color check |
| D | Report list visible on the Dashboard | ✅ **verified live** — 2 seeded reports → query returns 2 → 2 cards |
| D | Still absent from Profile | ✅ asserted (no report-cards / no reports query) |
| E | Patient name shown where stored, nothing where null | ✅ extractor fixed + Edge redeployed; unit-tested on the MedPlus format. Confirm on a real upload |
| F | Newsletter + reminders default on | ✅ **verified live** — a new profile has both true |
| F | Privacy consents remain unticked | ✅ affirmative act (R1) |
| G | Pricing page price == what checkout charges | ✅ **verified live** — /api/pricing-context returns founding ₹199 = amountFor |
| G | Correct on both sides of 30 Sep 2026 | ✅ unit-tested at the boundary (₹199 before, ₹299 after); tag gated |
| — | Free users still see all data unblurred | ✅ LockedSection never renders gated children; own data outside it |
| — | verify:pii 22/22 + canary | ✅ |

### Founder checklist (immediately after deploy)
1. Open `/signup` → sign in → **the three consents appear on /consent, unticked.**
2. Upload a report → **the processing screen appears, no "couldn't load" error.**
3. Open a report as a free user → **the Pro block is legible** (green card, not faded).
Also: `/pricing` now shows **₹199** under the Founding rate tag; a MedPlus upload
should now show the patient's name on its card.

### Reported UNPROVEN (needs the founder's browser / a real upload)
- **A, B, C** are deployed + unit-tested + covered by e2e journeys, but full
  visual/flow confirmation needs the founder's fresh walk (the e2e journeys are
  gated on service creds + a browser, validated in prod-like CI).
- **E** — the extractor is fixed, unit-tested on the MedPlus format, and the Edge
  Function is redeployed, but a real MedPlus upload is needed to confirm
  `patient_name` populates end-to-end.
- **D, F, G** are **verified live** (data path / new-profile defaults / pricing API).
