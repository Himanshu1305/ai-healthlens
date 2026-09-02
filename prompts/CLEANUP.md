# ReadMyReport — Production Cleanup: Test Users, Admin Delete, and Stale Tests

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–5
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

Four small, well-defined tasks that should have been caught earlier
but weren't. None is a feature — all are hygiene.

---

## THE FOUR TASKS

**Task 1 — Delete eight test accounts from production.**

Claude Code sessions created real Supabase auth accounts in the live
database while running tests. These accounts should not exist in
production. They are:

```
repro-1788323789372@example.com
repro-1788323763766@example.com
repro-1788323733400@example.com
repro-1788323705227@example.com
fixes4-del-1788236998100-418367@example.com
fixes4-del-1788236981660-918246@example.com
fixes4-del-1788236906168-504650@example.com
fixes4-del-1788236890074-408928@example.com
```

**These are test accounts with no payment records.** Deleting them
runs the same cascade as a user self-deletion — reports, parameters,
analyses, consents and stored files go. Invoices and payments survive
by design (ON DELETE SET NULL), but these accounts have none.

**Before deleting, confirm each account has no real payment record:**
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
const emails = [
  'repro-1788323789372@example.com',
  'repro-1788323763766@example.com',
  'repro-1788323733400@example.com',
  'repro-1788323705227@example.com',
  'fixes4-del-1788236998100-418367@example.com',
  'fixes4-del-1788236981660-918246@example.com',
  'fixes4-del-1788236906168-504650@example.com',
  'fixes4-del-1788236890074-408928@example.com',
];
sb.auth.admin.listUsers().then(({data}) => {
  const found = data.users.filter(u => emails.includes(u.email));
  console.log('Found:', found.length, 'accounts');
  found.forEach(u => console.log(u.id, u.email, u.created_at));
});
"
```

If any account has a payment record — visible in the `payments` or
`invoices` table — **do not delete it**. Investigate first.

**Task 2 — Add an admin delete button for users.**

The admin console has Grant Pro and Revoke Pro. Add Delete User with
the same pattern: confirmation required, `audit_log` entry, same
cascade as self-deletion. The button must be absent for the admin's
own account — an admin must not be able to delete themselves.

**Task 3 — Backfill `user_id` on `RMR/26-27/0002`.**

Invoice `RMR/26-27/0002` has `user_id: null` due to the attribution
race that EMAILS fixed. It has a real `payment_id` (`pay_TWgmPjDUM6pcWr`)
and belongs to the founder (`hdixit@rediffmail.com`, deleted and
re-registered). The backfill must set `user_id` to the current
account for that email.

**Do not delete it.** It is a real GST tax invoice.

**Task 4 — Fix the six failing plan-ID tests.**

The AGENT session reported six pre-existing test failures:
`sessionA-plans/cancellation` — they assert old test-mode Razorpay
plan IDs (`plan_TUl*`) which the founder's live-switch commit
replaced with live IDs (`plan_TX3*` and `plan_TUka*`). These must be
updated to the live IDs so they no longer mask real regressions.

**Do not delete these tests. Update the expected values.**

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read
`ACCOUNT_REPORT.md` (for the admin console pattern — Grant Pro is the
reference for Task 2), `EMAILS_REPORT.md` (for the attribution fix —
Task 3). Then read:
`app/admin/` in full, `lib/supabase/server.ts`,
`supabase/migrations/` (list only),
`tests/` — find the six failing plan-ID tests by name,
`lib/payments/plans.ts` — the current live plan IDs.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Never delete a failing test. Never
weaken an assertion. Never change an expected value to match wrong
output — **except for Task 4, where the old plan IDs are genuinely
wrong and the live ones are correct.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts`. `verify:pii` stays 22/22 + canary.

---

## ⛔ RULES SPECIFIC TO THIS SESSION

**C1. Confirm no payment record before deleting any account.**
A real payment record means real money and a real legal obligation.
**If any account has one, stop and report it** rather than deleting.

**C2. The admin delete must run the same cascade as self-deletion.**
Reports, analyses, consents, files go. Invoices and payments survive
(`ON DELETE SET NULL`). Assert this in a test.

**C3. An admin cannot delete themselves.** Assert this — it must
return an error, not silently succeed.

**C4. The delete button must require confirmation.** A mis-click
must not delete a real user's data.

**C5. Every admin action writes an `audit_log` entry.** Delete User
is no exception.

**C6. Do not delete `RMR/26-27/0002`.** It is a real GST invoice.
Backfill it.

**C7. The six test updates must use the live plan IDs from
`lib/payments/plans.ts`** — not hardcoded values that could drift
again.

---

## 🧪 TESTING STANDARD

**`e2e/cleanup-admin-journey.spec.ts`** at 390×844 **and** 1280×800:
1. Sign in as an admin fixture — pageerror listener bound from step 1
2. Navigate to `/admin` **by clicking**
3. **Iterate all user rows with `.all()`** — assert each has an Email
   cell that is `toBeVisible()`
4. Assert the Delete button is `toBeVisible()` on a non-admin
   fixture user
5. Assert the admin's **own row has no Delete button** (C3) —
   assert its absence, not merely that it is hidden
6. **Click Delete on the fixture user** — assert a confirmation
   dialog is `toBeVisible()`
7. Cancel — assert the user is still in the list (cancellation works)
8. Click Delete again, confirm — assert the user **disappears from
   the list**
9. `page.reload()` — assert the user is **still gone** (persists
   across reload)
10. **Assert the invoice and payment counts did not change** — the
    cascade must not touch financial records
11. Assert zero console errors and **zero pageerrors** throughout

**Part 3 — verifiers every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7,
full vitest, `site-coverage` 0 orphans.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, AGENT commits present. **If a session is running, STOP.**

---

## 🔄 ROLLBACK

```bash
git tag pre-cleanup && git push origin pre-cleanup
```
Revert:
```bash
git reset --hard pre-cleanup
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** after five genuine attempts: `verify:pii` below
22/22; any deletion that removes an invoice or payment row; the admin
being able to delete themselves.

---

## PHASE 0 — PRE-FLIGHT

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read.

**0.3** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. **The six plan-ID failures are pre-existing
and expected** — they will be fixed in Phase 4.

**0.4** Confirm the eight test accounts exist and have no payment
records — run the query from Task 1 above and paste the output.

**0.5** Find the six failing tests:
```bash
npm test -- --reporter=verbose 2>&1 | grep -A2 "FAIL\|✗" | grep "plan\|cancel" | head -20
```
Paste the test names and what they assert.

**0.6** Tag: `git tag pre-cleanup && git push origin pre-cleanup`

Commit: "cleanup: pre-flight".

---

## PHASE 1 — DELETE THE EIGHT TEST ACCOUNTS

**1.1** Confirm no payment records per Phase 0.4, then delete all
eight via `supabase.auth.admin.deleteUser()` in a script:

```typescript
// scripts/delete-test-accounts.ts
// Dry-run by default: set DRY_RUN=false to execute
const DRY_RUN = process.env.DRY_RUN !== 'false';
```

**Dry-run first, then execute.** Paste both outputs.

**1.2** Verify the cascade — after deletion, confirm no orphaned
rows in `reports`, `report_parameters`, `user_consents` or
`family_members` for these user IDs.

**1.3 Prevent recurrence.** Add a CI check that fails if a test
file creates a real Supabase auth user without cleaning up. The
pattern to detect: `auth.admin.createUser` called in a test file
without a corresponding `auth.admin.deleteUser` in an `afterAll`.

**PHASE 1 TESTS** (`tests/cleanup-deletion.test.ts`):

Positive: after the script runs, none of the eight emails appear in
`auth.admin.listUsers()`; no orphaned rows remain in any table.

Negative — critical: no invoice or payment row was deleted or
modified (assert by counting rows before and after); the admin
account and founder accounts are untouched.

Edge: running the script twice produces the same result (idempotent);
a non-existent user ID does not crash the script.

Gate: 3-part standard. Commit: "chore: delete eight test accounts
from production".

---

## PHASE 2 — ADMIN DELETE USER BUTTON

**2.1** Add a Delete User action to the admin console, following the
Grant Pro pattern exactly:
- A button on each user row
- A confirmation dialog: *"Delete [email]? This removes all their
  reports, results and account data. Invoices are retained for tax
  compliance."*
- On confirm: call an RPC that runs the cascade and writes to
  `audit_log`
- **The button is absent on the admin's own row** (C3)
- **Subscription-managed users show a warning** before confirmation:
  *"This user has an active Razorpay subscription. Deleting their
  account does not cancel it — cancel the subscription in Razorpay
  first."*

**2.2** The RPC must use `SECURITY DEFINER` and be callable only by
an admin. It runs `auth.admin.deleteUser()` plus the same cascade
as self-deletion.

**2.3** The `audit_log` entry records: admin user ID, deleted user
ID, deleted user email, timestamp.

**PHASE 2 TESTS** (`tests/cleanup-admin-delete.test.ts`):

Positive: an admin can delete a fixture user; the cascade runs
(reports and consents gone); invoices survive (C2); `audit_log`
has an entry.

Negative — critical: an admin cannot delete themselves (assert
returns an error); a non-admin cannot call the RPC (assert 403);
a subscription-managed user shows the warning.

Edge: deleting a user with zero reports; deleting a user whose
reports are still processing (assert processing reports are also
removed); the confirmation can be cancelled without deleting;
**a subscription-managed user's delete shows the Razorpay warning
and still requires a second confirmation** — one confirmation is not
enough.

**PHASE 2 PLAYWRIGHT:** the admin journey spec above.

Gate: 3-part standard + `verify:rls` 7/7. Commit: "feat: admin
delete user with cascade and audit log".

---

## PHASE 3 — BACKFILL RMR/26-27/0002

**3.1** Find the current user ID for `hdixit@rediffmail.com`:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.auth.admin.listUsers().then(({data}) => {
  const u = data.users.find(u => u.email === 'hdixit@rediffmail.com');
  console.log(u ? u.id : 'not found');
});
"
```

**3.2** Update `RMR/26-27/0002` to set `user_id` to that ID. **Do
not change any other field** — the invoice amounts, tax mode and
payment ID are correct as-is.

**3.3** Verify the invoice now appears in Settings for that account.

**PHASE 3 TESTS:**

Positive: `RMR/26-27/0002` has a non-null `user_id`; it appears in
the Settings invoice list for `hdixit@rediffmail.com`.

Negative: no other invoice field was modified; the invoice total
still foots correctly.

Gate: 3-part standard. Commit: "fix: backfill user_id on
RMR/26-27/0002".

---

## PHASE 4 — FIX THE SIX FAILING PLAN-ID TESTS

**4.1** From Phase 0.5, update each failing test to use the live
plan IDs from `lib/payments/plans.ts` (C7). Import the plan
constants rather than hardcoding strings:

```typescript
import { PLANS } from '@/lib/payments/plans';
// Then use PLANS.indiaMonthlyFounding.planId etc.
// rather than 'plan_TUlfXxIMzp1yXh'
```

This ensures the tests never drift again — if the plan IDs change,
the tests update automatically.

**4.2** Run the full suite and confirm the six failures are gone
with no new failures introduced.

**PHASE 4 TESTS:** the previously-failing six now pass; no new
failures.

Gate: full vitest suite green (only the 5 documented live-DB
baseline failures). Commit: "fix: update plan-ID tests to live
IDs via PLANS constants".

---

## PHASE 5 — VERIFICATION AND DEPLOY

**5.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```
**Only five baseline failures should remain** — the six plan-ID
ones are now fixed.

**5.2 Regression matrix:**

| Task | Check | Result |
|---|---|---|
| 1 | Eight test accounts deleted | |
| 1 | No orphaned rows remain | |
| 1 | No invoice or payment deleted | |
| 2 | Admin delete button works with confirmation | |
| 2 | Admin cannot delete themselves | |
| 2 | Cascade: reports gone, invoices survive | |
| 2 | audit_log entry written | |
| 3 | RMR/26-27/0002 has user_id | |
| 3 | Appears in Settings for hdixit@rediffmail.com | |
| 4 | Six plan-ID tests now pass | |
| 4 | Tests import from PLANS constants | |
| — | verify:pii 22/22 + canary | |

**5.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```

**5.4 Founder checklist:**
1. Open `/admin` — are the eight test accounts gone?
2. Click Delete on a remaining test account — does the confirmation
   appear?
3. Open Settings as `hdixit@rediffmail.com` — does `RMR/26-27/0002`
   appear in Invoices?

**5.5** Update `PROJECT_CONTEXT.md`: the CI guard against test
accounts in production, the admin delete pattern, and the lesson
that plan-ID constants must be imported not hardcoded.

**5.6** Write `CLEANUP_REPORT.md` with the matrix and the dry-run
output. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not delete any invoice or payment row
- Must not delete any account without confirming no payment record
- Must not let an admin delete themselves
- Must not hardcode plan IDs in the updated tests
- Must not edit any frozen file
- Must not delete the founder's real accounts
  (usdvisionai@gmail.com, hdixit@rediffmail.com, himanshu1305@gmail.com)
