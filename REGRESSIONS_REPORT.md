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

_(Phases 1–9 appended as they complete.)_
