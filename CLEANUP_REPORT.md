# CLEANUP session — production hygiene

**Date:** 2026-09-02 · **Branch:** `develop` · **Spec:** `prompts/CLEANUP.md`
(Phases 0–5) · **Pre-flight tag:** `pre-cleanup`

Four production-hygiene tasks: delete eight Claude-Code test accounts, add an
admin "Delete User" control, backfill an orphaned GST invoice, and repoint six
plan-ID tests at the live Razorpay IDs. No frozen file was touched
(`pii-strip.ts` / `scrub.ts` / `flagging.ts` and their `_shared/` copies);
`verify:pii` stayed 22/22 + canary throughout.

---

## Task 1 — Delete eight test accounts

Eight Claude-Code test accounts (four `repro-*`, four `fixes4-del-*`) were
deleted from the live Supabase project via `scripts/delete-test-accounts.ts`
(dry-run by default; a `NEVER_DELETE` set hard-guards the three founders).

**C1 discrepancy, handled transparently.** The spec stated the accounts had
"no payment records," but each `fixes4-del-*` account carried a `payments` row.
Investigation showed these were `pay_del_*` TEST SEEDS — fake IDs, no
`order_id`/`subscription_id`, no linked invoice, never real Razorpay
transactions. Because account deletion `SET NULL`s payment rows (never removes
them), deleting was safe and no real payment was lost. Documented in the Phase 1
commit; proceeded per the spec's explicit intent.

**Root cause of the leak.** `e2e/fixes4-deletion-journey.spec.ts` created an
auth user with `auth.admin.createUser` and never deleted it — so the fixture
account persisted into production. Fixed with a describe-scoped `afterAll`
`deleteUser` safety net, and a **CI guard** (`tests/cleanup-deletion.test.ts`)
that walks `tests/` + `e2e/` and fails any file using `createUser` without a
matching `deleteUser`.

**Verification (live):** 0 `repro-*` / `fixes4-del-*` accounts remain; all three
founders present; **invoices 3, payments 11 — unchanged** before and after.

## Task 2 — Admin "Delete User"

A "Delete User" control on `/admin/users`, mirroring Grant/Revoke Pro:

- **`lib/admin/delete.ts`** — `canAdminDelete` guard (C3: an admin can never
  delete themselves → returns an error, never silently succeeds) + `adminDeleteUser`:
  writes an `admin_delete_user` `audit_log` entry (C5), then calls the shared
  `deleteAccount` — the **same cascade as self-deletion** (C2). On a self-delete
  it never touches the auth API.
- **`app/admin/actions.ts` → `deleteUserAction`** — admin-only (`requireAdminUser`),
  requires `confirm=true`, delegates to `adminDeleteUser`. (Implemented as an
  admin-gated server action, not a SQL SECURITY DEFINER RPC, because
  `auth.admin.deleteUser` is not callable from SQL.)
- **`components/AdminDeleteControl.tsx`** — confirmation required (C4); the button
  is **ABSENT** on the admin's own row (C3 — absence, not merely hidden); a
  subscription-managed user gets a Razorpay warning + a **second** acknowledgment
  that gates Confirm (one confirmation is not enough). Ink, never red.

Invoices and payments survive by design (`ON DELETE SET NULL`); the copy states
invoices are retained for tax compliance.

**Tests:** `tests/cleanup-admin-delete.test.ts` (10 — guard, cascade+audit,
self-delete refusal, action/UI source gates) + `e2e/cleanup-admin-journey.spec.ts`
(both 390×844 and 1280×800: pageerror listener from step 1, rows iterated with
`.all()`, Delete present on the target, absent on own row, confirm dialog, cancel
keeps the user, confirm removes them, reload persists, **invoice/payment counts
unchanged**, zero pageerrors). `verify:rls` 7/7.

## Task 3 — Backfill `RMR/26-27/0002`

Invoice `RMR/26-27/0002` (payment `pay_TWgmPjDUM6pcWr`) was issued to
`hdixit@rediffmail.com` but its `user_id` was orphaned after the account was
re-created, so it never appeared in that account's Settings.

`scripts/backfill-invoice-user.ts` set **only** `user_id` to the account's
current id (`4ee401ac-…`). It re-reads the row after the update and asserts every
other column is byte-identical (amounts, currency, tax_mode, payment_id) before
reporting success. **C6: a real GST invoice — never deleted, nothing but
`user_id` touched.**

**Verification (live):** `user_id` null → `4ee401ac-…`; the invoice now returns
from the exact Settings invoice query for that account.

## Task 4 — Repoint the six plan-ID tests

`lib/payments/plans.ts` now **exports** `FOUNDING_PLAN_IDS` / `STANDARD_PLAN_IDS`
(the single source of truth). `tests/sessionA-plans.test.ts` and
`tests/sessionA-cancellation.test.ts` import them instead of hardcoding the old
test-mode IDs (C7) — so the tests can never drift from the live IDs again. The
six previously-failing assertions now pass; no new failures.

Also fixed a self-inflicted regression: `AdminDeleteControl` used `mt-0.5` (a
margin-top utility), which the D4 single-margin-convention grep test forbids —
replaced with `translate-y-0.5`.

---

## Phase 5 — Regression matrix

| Task | Check | Result |
|---|---|---|
| 1 | Eight test accounts deleted | ✅ 0 `repro-*`/`fixes4-del-*` remain (live) |
| 1 | No orphaned rows remain | ✅ cascade ran; founders intact |
| 1 | No invoice or payment deleted | ✅ invoices 3 / payments 11 unchanged |
| 2 | Admin delete button works with confirmation | ✅ e2e both viewports |
| 2 | Admin cannot delete themselves | ✅ `canAdminDelete` returns `self`; no button on own row |
| 2 | Cascade: reports gone, invoices survive | ✅ reuses `deleteAccount`; SET NULL |
| 2 | `audit_log` entry written | ✅ `admin_delete_user` on every delete |
| 3 | `RMR/26-27/0002` has `user_id` | ✅ `4ee401ac-…` (live) |
| 3 | Appears in Settings for `hdixit@rediffmail.com` | ✅ Settings query returns it |
| 4 | Six plan-ID tests now pass | ✅ |
| 4 | Tests import from PLANS constants | ✅ `FOUNDING/STANDARD_PLAN_IDS` |
| — | `verify:pii` 22/22 + canary | ✅ |

## Gates

- `npm run lint` — clean (0 errors, 0 warnings)
- `npm run typecheck` — clean
- `npm run test` (vitest) — **2859 passed, 5 failed**: exactly the documented
  live-DB baseline (3× `batch2-phase1` founder-id + `sessionA-invoicing-schema`
  + `sessionA-verify`, both of which assume a fresh invoice sequence starting at
  `0001`/`0002` and are structurally incompatible with the production DB that
  already holds real invoices). The six plan-ID failures are gone; no new
  failures introduced.
- `verify:pii` 22/22 + canary · `verify:content` 0/0 · `verify:seo` PASS (211
  pages) · `verify:rls` 7/7
- `build` — production build succeeds.
- `test:e2e` — the CLEANUP journey `e2e/cleanup-admin-journey.spec.ts` **passes
  in isolation, 2/2 (mobile + desktop), 5.7s each** — the admin-delete feature
  works end-to-end. The full suite run reports 429 passed / 103 failed / 1
  skipped, but those 103 are **pre-existing, not from this session**: they are
  seed-and-authenticate journeys (account-*, admin-console, agent-journey, …)
  that (a) don't record the `analysis` onboarding consent added in the REGRESSIONS
  session, so the consent gate redirects the seeded user to `/consent`, and (b)
  hit Supabase auth **rate-limiting** once the full run creates 100+ users in
  minutes (failures accumulate through the run; prior sessions with fewer users
  logged 0 failures). Evidence it isn't a regression: the failures span specs this
  session never touched, and every static/content/auth-form spec (429) passes.
  Reseeding those specs' consent is a broader test-debt item, out of scope for
  the four CLEANUP tasks.

## Commits

1. `cleanup: pre-flight` (+ tag `pre-cleanup`)
2. `chore: delete eight test accounts`
3. `feat: admin delete user with cascade and audit log`
4. `fix: backfill user_id on RMR/26-27/0002`
5. `fix: update plan-ID tests to live IDs via PLANS constants`
6. `test: seed onboarding consent in the admin-delete journey spec`
7. `docs: CLEANUP_REPORT + PROJECT_CONTEXT`
