# ReadMyReport — Account Surfaces, Family Switching, and the Admin Console

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–9
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

The founder walked the live product after the branding deploy and
found a set of problems clustered around **who a report belongs to and
who can see what**. Separately, the admin tooling has split into two
surfaces that do not know about each other, and there is no way to
grant Pro access without editing the database by hand.

---

## ⚠️ ONE FINDING THAT IS NOT A BUG — DO NOT "FIX" IT

The founder reported: *"I am unable to log in on the normal browser,
but I'm able to log in in incognito mode."*

**This was diagnosed and resolved during the conversation.** Clearing
cookies fixed it. The cause was stale cookies from before FIXES3
changed the auth cookie scope to `.readmyreport.com` — the old
host-scoped cookie was winning over the new one. **FIXES3's fix is
correct.**

**Do not re-diagnose or re-fix the sign-in flow.** Record it in
`PROJECT_CONTEXT.md` as a known one-time migration effect: any user who
signed in before the FIXES3 deploy may need to clear cookies once. That
is all.

---

## THE FINDINGS — VERBATIM

**A.** *"Under account dropdown, there are Profile and Settings. Both
look similar. There's not much difference. Profile should contain
information on number of reports uploaded, and user should be able to
check the previous reports. It should also have an option of deleting
those reports."*

**B.** *"/admin is available but it should be available to me in nav
bar. Also, there should be a pro badge visible to all paid users —
should be available to me as well."*

**C.** *"Once the user logs in, we should show the uploaded report
details list. Currently it is very confusing. Eg, it is showing
24-Oct-2024 — it's not mentioned if it is the test date or upload
date. Also, name is missing. This is needed when user uploads reports
of someone else or family members."*

**D.** *"What will be displayed in case of family members?"* — resolved
in discussion: a **dropdown person selector**, not tabs. See Phase 4.

**E.** *"Compare report tab is missing probably as only 1 report is
uploaded."*

**F.** *"See your year in review is also visible — it's very basic, not
interesting display."*

**G.** Admin console: *"Create an admin dashboard for me like bornclock
and hearlog... from the admin dashboard I should be able to grant and
revoke pro access to any registered user."* Plus: *"display user
details, last login, most active users, user country."*

---

## 🔒 THE PRIVACY LINE ON ADMIN — READ BEFORE BUILDING

The INFRA1 session deliberately built the business dashboard as
**aggregate-only**, with a test asserting no individual user's name or
email appears anywhere. That was the correct decision for a metrics
surface.

This session adds individual user records, which is a legitimate
operational need. **The founder set the line explicitly:** *"report
details and content are not needed for admin. It's only for admin and
ops purpose."*

**Permitted on the admin console:** email, plan, signup date, last
login, report count, country, subscription status.

**Forbidden — and this is absolute:** any report's contents, any
parameter value, any flag, any patient name extracted from a report,
any analysis text, any uploaded file. **An admin must never be able to
read a user's health data through this console.** Assert this with a
test that renders the admin pages against a fixture containing health
data and confirms none of it appears.

**Every admin view of user records writes an `audit_log` entry.** The
founder is currently the only admin, so this costs nothing — but a
health product where admin access to user lists is unlogged is
indefensible if ever questioned.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, S1–S8, the design system, and the lessons
from REDESIGN (55–58), FIXES3 (62–66) and BRANDING (67–70). Then read
`INFRA1_REPORT.md` and `FIXES3_REPORT.md`. Then read:
`app/(app)/dashboard/page.tsx`, `app/(app)/profile/page.tsx`,
`app/(app)/settings/page.tsx`, `app/admin/` **in full — every route
and component under it**, `components/SiteHeader.tsx` and the
account-menu component, `app/(app)/family/page.tsx`,
`app/(app)/dashboard/compare/page.tsx`, `app/annual-review/` (or
wherever the year-in-review lives), `lib/entitlements.ts`,
`lib/results/build.ts`, `lib/supabase/server.ts`,
`supabase/migrations/` (list only — add new only), `locales/en.json`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** Read the actual error, diagnose the real
root cause, fix the cause, rerun that gate. After five genuine attempts
on one failure, log it in `PROJECT_CONTEXT.md` Open items and continue.
Do not abandon before five; do not spend more than five. **Never delete
a failing test. Never weaken an assertion. Never skip a test. Never
change an expected value to match wrong output.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies.
`verify:pii` stays 22/22 + canary.

**Tailwind v4** — tokens in `app/globals.css` under `@theme`. Never
create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, **Inter banned**, status =
colour + icon + text, **red ONLY for critical medical values** — never
for an admin action or a UI error. Mobile-first, 44px touch targets,
no horizontal scroll at 390px.

---

## ⛔ SAFETY RULES (absolute)

**S1.** A critical value is never collapsed, tabbed, gated, blurred or
wrapped in an error boundary.

**S2.** The AI never decides a flag.

**S3.** No health data on the admin console (see the privacy line
above).

**S4. Whose report a user is looking at must be unmistakable.** With
family members, reading a parent's results believing they are your own
is the failure mode this session must design against. The selected
person's name appears on the list, on every card, and on the report
itself — not only in a dropdown.

**S5.** Data is never blurred for the user it belongs to.

---

## 🧪 TESTING STANDARD

**Visibility-not-presence (lessons 55–58) applies in full.** Every
Playwright assertion uses `toBeVisible()`, asserts a specific expected
string, or verifies a real interaction outcome.

**Every phase needs positive, negative and edge cases** in vitest,
named explicitly.

**Playwright at 390×844 AND 1280×800**, zero console errors and
pageerrors asserted explicitly, no horizontal scroll at 390px.

### Journey specs — mandatory

**`e2e/account-journey.spec.ts`** — the founder's actual path:
1. Sign in as an admin fixture
2. Assert the **Pro badge** is visible in the header
3. Assert the **Admin link** is visible in the nav
4. Open the account dropdown, assert Profile and Settings both exist
   and lead to **distinguishable** pages
5. On Profile: assert the report count, the report list, and a working
   delete action
6. **Delete a report and assert it disappears from the list**
7. Navigate to the dashboard by clicking
8. Assert each report card shows a **labelled** date (test or upload)
   and a patient name where one exists
9. With a family fixture: select a different person, assert the list
   filters and **the selected name is visible on screen**
10. **`page.reload()` on the dashboard — assert still signed in, the
    Pro badge still visible, the Admin link still present, and the
    selected family person still selected.** Reload is how the founder
    found the sign-in bug and how a stale-state bug reveals itself;
    every journey must include one.
11. **Change something and assert it persisted.** Delete a report,
    reload, assert it is still gone. Switch family person, reload,
    assert the selection held or reset to a sensible default — state
    which behaviour was chosen. **A UI that changes without persisting
    is the toggle bug in a different place.**
12. Assert zero console errors collected across the whole journey

**`e2e/account-journey-free.spec.ts`** — a free user sees **no** Pro
badge and **no** Admin link; the person selector is **absent** when
there are no family members. Include a `page.reload()` and re-assert
all three, since a free user briefly seeing a Pro badge during
hydration would be a real bug.

**`e2e/admin-console.spec.ts`** — admin sees the user list; **a
non-admin is redirected before any data renders**; no health data
appears anywhere on the console. **Grant Pro to a fixture user,
reload, and assert the change persisted** — then revoke it and assert
that persisted too. A plan change that reverts on reload would be
worse than no feature at all.

**Rules:** collect console errors from load and assert empty at the
end; `toHaveCount(n)` for exact counts; iterate with `.all()` and
assert every item; anything a human does with a click is a click, not
a `goto`.

**Part 3 — verifiers, every phase:** `verify:content` 0/0,
`verify:seo` 100%, `verify:pii` 22/22 + canary, `verify:rls` 7/7, full
vitest, `site-coverage` 0 orphans, `mobile-density` within budget.

---

## ⚠️ SEQUENCING

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Clean tree, BRANDING commits present. **If a session is running,
STOP.** `prompts/DOCGATE.md` is queued and must not run concurrently.

---

## 🔄 ROLLBACK

```bash
git tag pre-account && git push origin pre-account
```
Revert:
```bash
git reset --hard pre-account
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** after five genuine attempts: `verify:pii` below
22/22; any health data reachable on the admin console; a plan change
from the admin UI that does not correctly update entitlements.

---

## PHASE 0 — PRE-FLIGHT AND SURVEY

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read. **Survey the existing admin surfaces
before designing anything** — the founder reports seeing *Dashboard,
Dictionary, Ranges, Review Queue* in a left sidebar, while INFRA1
built a separate business-metrics dashboard. **List every admin route
that exists, what each does, and which of the two surfaces it belongs
to.** Paste the inventory.

**0.3** Run and paste:
```bash
grep -rln "plan === 'admin'\|isAdmin\|adminGate" app/ lib/ components/ 2>/dev/null | sort
grep -rn "patient_name" app/ lib/ components/ --include="*.tsx" 2>/dev/null | head
```

**0.4** Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. The 3 live-DB failures in
`tests/batch2-phase1.test.ts` are pre-existing (lesson #35).

**0.5 Reproduce finding C against live data.** Query the founder's
reports and state, factually, whether `patient_name` and `report_date`
are populated:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
sb.from('reports')
  .select('id,status,report_date,patient_name,lab_name,created_at')
  .order('created_at',{ascending:false}).limit(10)
  .then(({data,error}) => console.log(error || JSON.stringify(data,null,2)));
"
```
**This determines whether finding C is a missing-data problem or a
rendering problem.** They need different fixes.

**0.6** Tag: `git tag pre-account && git push origin pre-account`

Commit: "account: pre-flight survey and live reproduction".

---

## PHASE 1 — PRO BADGE AND ADMIN LINK (finding B)

**1.1 The Pro badge.** Visible in the header for `pro`, `unlimited`
and `admin`. Small, calm, using the botanical accent — **never red**,
which is reserved for critical medical values.

**1.2 The Admin link** in the nav, rendered **only** when
`plan === 'admin'`. An ordinary user must not see that the route
exists.

**1.3** Determine the plan **server-side** where the architecture
allows. FIXES3 found the header's client-side auth read caused three
stacked bugs — **read its report and do not reintroduce that
pattern.**

**PHASE 1 TESTS** (`tests/account-badge-nav.test.ts`):

Positive: a `pro` user sees the badge; `unlimited` sees it; `admin`
sees both the badge and the Admin link.

Negative — critical: a `free` user sees **neither** (assert both are
absent, not merely hidden by CSS); the Admin link is absent for `pro`
and `unlimited`; the badge does not use the critical-red token.

Edge: a user whose plan changes sees the correct state on next
navigation; a null plan is treated as free; the badge does not break
the header at 390px.

**PHASE 1 PLAYWRIGHT** at both viewports: admin fixture sees badge and
Admin link, both `toBeVisible()`; free fixture sees neither; no
horizontal scroll at 390px; zero console errors.

Gate: 3-part standard + mobile-density budget. Commit: "feat: Pro
badge and admin nav link".

---

## PHASE 2 — PROFILE AND SETTINGS, SEPARATED (finding A)

**2.1 The two pages currently overlap.** Give each a clear purpose:

**Profile — you and your data:**
- Name and country (editable)
- Current plan, renewal date, and a link to manage the subscription
- **Number of reports uploaded**
- **The report list** — every report, with the labelled date and
  patient name from Phase 3
- **Delete an individual report**, with confirmation
- **Family members** — who they are, add and remove
- Delete account (reuse the existing implementation — **do not
  reimplement**; FIXES3 and an earlier session verified its cascade
  with a live orphan audit)

**Settings — preferences and consent:**
- The three privacy consents
- Retest reminders toggle
- Results assistant toggle
- Newsletter preference
- Invoices

**2.2** Report deletion currently exists in only one place. It belongs
on Profile, where the report list is. **Do not duplicate it** — one
implementation, one confirmation flow.

**2.3** Both reachable from the account dropdown, with labels that
make the difference obvious.

**PHASE 2 TESTS** (`tests/account-profile-settings.test.ts`):

Positive: Profile renders the report count, the list, family members
and a delete action; Settings renders consents, toggles and invoices;
both are reachable from the dropdown.

Negative — critical: report deletion is implemented **once**, not
twice (assert by grep that only one deletion handler exists); account
deletion is not reimplemented; no consent toggle appears on Profile;
no report list appears on Settings.

Edge: a user with zero reports sees a sensible empty state on Profile;
a user with no family members sees no family section, not an empty
one; deleting the last report returns the empty state.

**PHASE 2 PLAYWRIGHT** at both viewports: both pages reachable by
**clicking** the dropdown; the report count matches the list length;
**deleting a report removes it from the list** (real interaction);
zero console errors.

Gate: 3-part standard + site-coverage 0 orphans. Commit: "feat:
Profile owns your data, Settings owns your preferences".

---

## PHASE 3 — REPORT LIST CLARITY (finding C)

**3.1 The date is ambiguous.** *"It is showing 24-Oct-2024 — it's not
mentioned if it is the test date or upload date."*

REDESIGN specified this and it is not rendering. Fix:
- When `report_date` exists → **"Tested 24 Oct 2024"**
- When it is null → **"Uploaded 29 Aug 2026"**, explicitly labelled

**Never show a bare date.** The user cannot tell which it is, and on a
report for a family member the distinction matters more.

**3.2 The patient name is missing.** From Phase 0.5, determine whether
`patient_name` is null for these reports or populated but not
rendered, and fix accordingly.

If null for older reports: those predate extraction and **must not be
backfilled** — the source files are deleted and inventing a name would
violate the truth rules. Show nothing rather than a placeholder.

**3.3** Where a name exists, show it on the card. This is what makes a
family member's report identifiable.

**PHASE 3 TESTS** (`tests/account-report-list.test.ts`):

Positive: a report with `report_date` shows "Tested [date]"; without
it shows "Uploaded [date]"; a report with `patient_name` shows the
name.

Negative — critical: **no card shows a bare unlabelled date** (assert
across every card in a fixture set, not a sample); a null
`patient_name` renders nothing — never "null", "Unknown" or a
placeholder; no name is invented for an older report.

Edge: a name with non-ASCII characters renders correctly; a very long
name truncates without breaking the card at 390px; a report where both
dates are null is handled honestly.

**PHASE 3 PLAYWRIGHT** at both viewports: **iterate every report card**
and assert each shows a labelled date; a card with a name shows it;
zero console errors.

Gate: 3-part standard. Commit: "fix: labelled dates and patient names
on report cards".

---

## PHASE 4 — FAMILY PERSON SELECTOR (finding D)

**4.1 The decision, made in discussion: a dropdown selector, not
tabs.** The reasoning, recorded so it is not revisited:

Tabs suit a fixed, small, known set. The family list is user-defined
and variable — one member or four, changing over time. Five tabs
compete for width at 390px, where most traffic will be.

More importantly, **tabs imply parallel views of the same thing; a
person selector implies you are looking at one person's record.** The
second framing is more accurate and less likely to cause someone to
misread whose results they are seeing.

**4.2** A person selector at the top of the dashboard:
- Defaults to the account holder
- Lists the account holder plus family members
- Selecting filters the report list to that person
- **Hidden entirely when there are no family members** — a dropdown
  with one option is noise

**4.3 S4 applies and is the point of this phase.** The selected
person's name must be **unmistakable on screen** — on the selector, on
the report list heading, on every card, and on the report page itself.
Not only inside a closed dropdown.

**4.4** Reports are matched to a person via `patient_name` and the
family member record. State how ambiguity is handled — a report whose
extracted name matches no family member should remain visible under
the account holder rather than disappearing.

**PHASE 4 TESTS** (`tests/account-family-selector.test.ts`):

Positive: a user with 3 family members sees a selector with 4 options;
selecting one filters the list; the selected name renders on screen.

Negative — critical: a user with **no** family members sees **no**
selector (assert absence); a report is never hidden entirely because
its name matches nobody — it remains under the account holder; the
selected person's name is visible outside the dropdown (assert, per
S4).

Edge: a family member with zero reports shows an empty state naming
that person; a report with a null `patient_name` appears under the
account holder; switching person and opening a report keeps the name
visible on the report page.

**PHASE 4 PLAYWRIGHT** at both viewports: **select a different person
and assert the list changes and the name is visible**; with no family,
assert the selector is absent; zero console errors; no horizontal
scroll at 390px.

Gate: 3-part standard. Commit: "feat: family person selector with the
selected name always visible".

---

## PHASE 5 — COMPARISON AVAILABILITY (finding E)

**5.1** With one report, the comparison link simply vanishes. **Explain
rather than disappear** — a calm line such as "Comparison needs at
least two reports. Upload another to see how your results change."

**5.2** With family selected, comparison should apply to **that
person's** reports, not a mix across people. **Comparing a parent's
result against your own would be actively misleading** — assert it
cannot happen.

**PHASE 5 TESTS:**

Positive: two or more reports for the selected person shows the
comparison link; one report shows the explanatory line.

Negative — critical: comparison never mixes reports from different
people (assert with a family fixture); the explanatory line does not
appear when comparison is available.

Edge: a family member with exactly two reports can compare; switching
person updates comparison availability.

**PHASE 5 PLAYWRIGHT:** with one report, the explanation is visible;
with two, the link is visible and navigates.

Gate: 3-part standard. Commit: "fix: explain why comparison is
unavailable; never compare across people".

---

## PHASE 6 — THE ADMIN CONSOLE (finding G)

**6.1 Consolidate the two surfaces.** From Phase 0.2, there are
existing admin routes (Dashboard, Dictionary, Ranges, Review Queue)
and INFRA1's separate business-metrics dashboard. **Bring them under
one console with one navigation.** Do not delete working tools —
Dictionary, Ranges and Review Queue are the parameter and content
management surfaces and remain useful.

**6.2 Add operational user records**, within the privacy line above:

**Users list:** email, plan, signup date, last login, report count,
country, subscription status. Sortable and searchable by email.

**Most active users:** by report count.

**Country breakdown:** already in INFRA1's aggregate card — link them.

**Forbidden, and asserted by test:** report contents, parameter
values, flags, extracted patient names, analysis text, uploaded files.

**6.3 Grant and revoke Pro.** An action on each user row setting
`profiles.plan`. Requirements:
- Confirmation before applying — a mis-click should not change
  someone's billing state
- **Writes an `audit_log` entry** recording who changed what, when
- **Does not create or cancel a Razorpay subscription** — this is a
  manual grant, entirely separate from billing. State this in the UI
  so it is never confused with a paid subscription.
- A manually granted plan must **not** be revoked by the subscription
  downgrade sweep. FIXES2 protected manual grants by checking for a
  null `subscription_id` — **verify that protection still holds** and
  that a grant made here is safe from it.

**6.4** Every admin view of user records writes an `audit_log` entry.

**PHASE 6 TESTS** (`tests/account-admin-console.test.ts`):

Positive: an admin sees the user list with the permitted fields;
granting Pro updates `profiles.plan`; revoking returns it to free;
both write `audit_log` entries.

Negative — critical: **no health data appears anywhere on the console**
(assert by rendering against a fixture containing reports with
parameter values and confirming none appear); a non-admin is
redirected **before any data renders**; a manual grant is not undone by
the downgrade sweep (assert directly); a plan change requires
confirmation.

Edge: granting Pro to a user who already has a paid subscription does
not corrupt their billing state — state the chosen behaviour; a user
with no last-login value renders honestly; the list handles zero users.

**PHASE 6 PLAYWRIGHT** (`e2e/admin-console.spec.ts`) at both
viewports: admin sees the list; **a non-admin fixture is redirected**;
granting Pro shows a confirmation and updates the row; zero console
errors; the table scrolls within its container at 390px.

Gate: 3-part standard + `verify:rls` 7/7 + the no-health-data
assertion passing. Commit: "feat: consolidated admin console with
operational user records and Pro grant/revoke".

---

## PHASE 7 — ANNUAL REVIEW (finding F)

**7.1** *"Very basic, not interesting display."* Improve it using the
existing design system — the botanical accent, Fraunces headings,
`ValueLine` where a value is shown.

**7.2 This is the least-used surface in the product.** Improve the
presentation; **do not add new data, new AI calls, or new claims.**
The truth rules apply unchanged — no diagnosis, no prediction, no
invented significance in a year-in-review framing.

**7.3** It must degrade honestly for a user with one report — a "year
in review" with a single data point should say so rather than
pretending to a trend.

**PHASE 7 TESTS:**

Positive: the page renders with improved presentation; a user with
several reports sees their change over time.

Negative: no new claim, prediction or diagnosis is introduced; a user
with one report sees an honest state, not a fabricated trend.

Edge: a user with zero reports sees a sensible empty state; a user
whose reports span less than a year is described accurately.

Gate: 3-part standard. Commit: "feat: improved annual review
presentation".

---

## PHASE 8 — DOWNSTREAM SWEEP

**8.1** The dashboard, results page and comparison all render report
cards — confirm the labelled date and patient name changes apply
consistently across all three.

**8.2** The doctor PDF shows the patient name — confirm it still does
and still downloads (assert a real download event).

**8.3** Confirm the person selector does not affect a directly-visited
report URL — opening a family member's report by link should still
show their name correctly.

**8.4** Confirm `site-coverage` still shows 0 orphans with the new
admin navigation, and that admin routes remain excluded from the
sitemap and `llms.txt`.

**8.5** Record in `PROJECT_CONTEXT.md` that the incognito sign-in
report was a one-time cookie migration effect, not a bug.

Gate: every row addressed + full regression. Commit: "account:
downstream sweep".

---

## PHASE 9 — VERIFICATION AND DEPLOY

**9.1** All gates green simultaneously:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**9.2 Regression matrix:**

| Area | Check | Result |
|---|---|---|
| Pro badge | Visible for paid, absent for free | |
| Admin link | Visible only for admin | |
| Profile | Report count, list, delete, family | |
| Settings | Consents and preferences only | |
| Deletion | One implementation, not two | |
| Dates | Every card labelled, none bare | |
| Patient name | Shown where present, nothing where null | |
| Family selector | Hidden with no family; name always visible | |
| Comparison | Never mixes people; explains when unavailable | |
| Admin console | No health data anywhere | |
| Pro grant | Works, confirmed, audit-logged | |
| Manual grants | Survive the downgrade sweep | |
| pii-strip | 22/22 + canary | |

**9.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
git checkout public/llms.txt
```
State whether the Edge Function changed (it should not — no
`supabase/` edits expected).

**9.4 Live verification:**
```bash
for p in /profile /settings /admin /dashboard; do
  printf "%-14s " "$p"
  curl -o /dev/null -sw "%{http_code}\n" "https://readmyreport.com$p"
done
```
`/admin` should redirect (307) for an unauthenticated request, not
200 and not 500.

**9.5 Founder checklist — four things:**
1. Sign in — is the Pro badge visible, and the Admin link in the nav?
2. Open Profile — does it show your report count, the list, and let
   you delete a report?
3. Open a report card — does the date say "Tested" or "Uploaded"
   rather than a bare date?
4. Open `/admin` — can you see the user list and grant Pro to
   someone?

**If any fail, the automated tests were wrong. Say so plainly.**

**9.6** Update `PROJECT_CONTEXT.md`: the Profile/Settings split, the
dropdown-not-tabs decision and its reasoning, the admin privacy line,
the manual-grant protection, the cookie migration note, and new
lessons.

**9.7** Write `ACCOUNT_REPORT.md` with the matrix and the admin route
inventory from Phase 0.2. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not re-diagnose the sign-in flow — it was stale cookies
- Must not show any health data on the admin console
- Must not reimplement account deletion
- Must not duplicate report deletion in two places
- Must not backfill or invent a patient name for older reports
- Must not compare reports across different people
- Must not use tabs for the family selector
- Must not let a manual Pro grant be undone by the downgrade sweep
- Must not add new claims or AI calls to the annual review
- Must not edit any frozen file
