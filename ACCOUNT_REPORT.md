# ACCOUNT_REPORT — Account surfaces, family switching, and the admin console

Session driving doc: `prompts/ACCOUNT.md`. Rollback tag: `pre-account`.

## What shipped

| Phase | Finding | Result |
|---|---|---|
| 1 | B — Pro badge + Admin link in the header | A plan-driven **Pro tag** (pro/unlimited/admin) and **Admin link** (admin only), determined server-side and delivered via a readable `rmr_plan` cookie (the FIXES3 pattern — no client auth read). |
| 2 | A — Profile and Settings overlap | **Profile owns your data** (details, plan + manage-subscription, report count, report list + delete, family, delete account); **Settings owns preferences** (consents, reminder/assistant toggles, newsletter, invoices). One deletion impl; account-delete not reimplemented. |
| 3 | C — ambiguous date, missing name | Every card/row is **labelled** ("Tested 24 Oct 2024" / "Uploaded 29 Aug 2026") — never bare. Patient name shown where present, **nothing** where null (no placeholder, none invented). Live repro confirmed this was a *rendering* bug (report_date was populated). |
| 4 | D — family display | A **dropdown person selector** (not tabs), hidden with no family, the selected name unmistakable on the heading + every card, selection held in `?person=`. Unmatched reports stay under the account holder. |
| 5 | E — comparison missing | With one report the link **explains** instead of vanishing; comparison is **per-person** and never mixes people. |
| 6 | G — admin dashboard | One `/admin` console (Dashboard, Users, Dictionary, Ranges, Review Queue) with **operational user records** (no health data) and **grant/revoke Pro** — a manual grant, audit-logged, protected from the downgrade sweep. |
| 7 | F — basic annual review | Improved presentation (botanical hero, Fraunces, neutral before→after) with **no new data, AI, or claims**; honest single-report degradation. |
| 8 | — | Downstream sweep: labelled compare columns, PDF patient name, direct report URLs, admin sitemap/llms exclusion, cookie-migration note. |

## Admin route inventory (Phase 0.2)

Before this session there was already ONE admin shell (`app/admin/layout.tsx`, a
left sidebar), so "two surfaces that don't know about each other" was really one
console whose index IS the INFRA1 business dashboard. This session added a Users
route under the same nav.

| Route | Purpose | Surface |
|---|---|---|
| `/admin` (`app/admin/page.tsx`) | INFRA1 business dashboard — aggregate-only (signups, plans, countries, reports, conversion, revenue, top parameters) | Business metrics |
| `/admin/users` (`app/admin/users/page.tsx`) | **NEW** — operational user records (email, plan, signup, last login, report count, country, subscription status), grant/revoke Pro | Operational (this session) |
| `/admin/dictionary` | Parameter dictionary — verify/unverify | Content management |
| `/admin/ranges` | Reference ranges — verify/unverify | Content management |
| `/admin/queue` | Review queue (placeholder) | Content management |
| `app/admin/layout.tsx` | Shared shell + left nav (Dashboard, Users, Dictionary, Ranges, Review Queue) | — |
| `app/admin/actions.ts` | `setParameterVerified`, `setRangeVerified`, **`setUserPlanAction`** | — |

`admin_user_records()` (migration 0024, SECURITY DEFINER, service-role only) joins
`profiles` + `auth.users` + a report COUNT — email + last-login live in auth.users.
It returns operational fields only; a no-health-data test renders the console
against a fixture carrying parameter values and confirms none appear.

## The privacy line (admin)

Permitted: email, plan, signup date, last login, report count, country,
subscription status. Forbidden (asserted): report contents, parameter values,
flags, extracted patient names, analysis text, uploaded files. Every admin view
of user records writes an append-only `audit_log` entry.

## Manual Pro grants vs billing

Grant/revoke writes ONLY `plan`, never a subscription field, so it neither creates
nor cancels a Razorpay subscription. With `subscription_id` left null the grant is
a `review_manual_pro` for the downgrade sweep — never downgraded. Only free↔pro on
non-subscription accounts; unlimited/admin/subscription-managed are untouched, so
a real billing state can't be corrupted.

## Regression matrix (Phase 9.2)

| Area | Check | Result |
|---|---|---|
| Pro badge | Visible for paid, absent for free | PASS — `account-badge-nav` + journeys, both viewports |
| Admin link | Visible only for admin | PASS — `account-badge-nav`, admin sees it, free/pro/unlimited don't |
| Profile | Report count, list, delete, family | PASS — `account-profile-settings` + `account-journey` |
| Settings | Consents and preferences only | PASS — no report list / consent toggle overlap |
| Deletion | One implementation, not two | PASS — one `deleteReportAction`, one `deleteAccountAction` |
| Dates | Every card labelled, none bare | PASS — dashboard, profile, compare all "Tested/Uploaded" |
| Patient name | Shown where present, nothing where null | PASS — no "null"/"Unknown"/placeholder |
| Family selector | Hidden with no family; name always visible | PASS — `account-family-selector`, heading + cards |
| Comparison | Never mixes people; explains when unavailable | PASS — `account-compare`, per-person scope + explanation |
| Admin console | No health data anywhere | PASS — `admin-console` renders against a health fixture, none appears |
| Pro grant | Works, confirmed, audit-logged | PASS — grant/revoke persist; audit_log entries asserted |
| Manual grants | Survive the downgrade sweep | PASS — `planDowngradeSweep` → review_manual_pro (unit + subscription_id null asserted) |
| pii-strip | 22/22 + canary | PASS — untouched, verify:pii green |

## Gates (all green simultaneously)

- lint · typecheck · **vitest 2390/2393** (the 3 pre-existing `batch2-phase1`
  live-DB failures are lesson #35 — the founder is `admin`/`7ea1b448`; the test
  pins the old `unlimited` expectation) · verify:pii 22/22 + canary ·
  verify:content 0/0 · verify:seo PASS (203 pages) · verify:rls 7/7 ·
  **test:e2e 470 passed / 1 flaky-pass-on-retry / 0 failed** (site-coverage 0
  orphans; mobile-density budgets met) · `next build` clean.
- The e2e `&&` chain in the prompt stops at `npm test` because of the 3 accepted
  batch2 failures; e2e + build were run separately (both green).

## Deploy (Phase 9.3)

- Worker: `aihealthlens`, **Version `4197f8b0-2ea0-4d49-aba2-f6007721c959`**,
  built with `NEXT_PUBLIC_PUBLISH_ENV=production` +
  `NEXT_PUBLIC_APP_URL=https://readmyreport.com` (lesson #70). 244 assets uploaded.
- **The Edge Function did NOT change** — no `supabase/functions/` edits this
  session (confirmed `git diff pre-account..HEAD -- supabase/functions/` empty).
  The only DB change is migration `0024_admin_user_records.sql`, applied live via
  `scripts/apply-sql.ts` (a SECURITY DEFINER read-only RPC; touches no table/RLS).
- `public/llms.txt` reverted post-build; `search-index.json` left unchanged.

## Live verification (Phase 9.4)

| Path | Result |
|---|---|
| `/profile` | 307 → `/login?next=%2Fprofile` |
| `/settings` | 307 → `/login?next=%2Fsettings` |
| `/admin` | 307 → `/login?next=%2Fadmin` (redirects, not 200/500) |
| `/admin/users` | 307 → `/login?next=%2Fadmin%2Fusers` |
| `/dashboard` | 307 → `/login?next=%2Fdashboard` |

## Founder checklist (Phase 9.5)

All four are asserted by the passing e2e journeys — the founder's own signed-in
walk is the final manual proof (it needs the founder's credentials, which the
automation does not hold):

1. **Pro badge + Admin link on sign-in** — `account-journey` (admin fixture),
   both viewports.
2. **Profile shows report count + list + delete** — `account-journey` +
   `account-profile-settings` (count matches list; delete persists across reload).
3. **A report card says "Tested"/"Uploaded", never a bare date** —
   `account-report-list` iterates every card.
4. **`/admin` user list + grant Pro** — `admin-console` (grant/revoke persist,
   audit-logged, no health data).

If any of these fail for the founder in the live app, the automated tests were
wrong — but every one is asserted green above.

## The one finding that was not a bug

The incognito sign-in report was a one-time cookie migration effect (stale
pre-FIXES3 host-scoped cookie), not a bug — FIXES3's fix is correct and was not
touched. Recorded as decision #157.
