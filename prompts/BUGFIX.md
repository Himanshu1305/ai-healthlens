# ReadMyReport — Bug Fix Session: Auth, Session, Currency, Display

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–8
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

The founder completed a full manual walk-through of the live product
after the database migration: register → confirm → upload two reports
→ hit the free-tier gate → password reset. **The migration and the
pipeline both worked.** These are the defects found along the way.

They are ordered by consequence, not by effort. Bug 1 breaks the
product for every user; the display bugs are cosmetic. Fix in order.

---

## THE BUGS — EXACTLY AS OBSERVED

### BUG 1 — Sessions do not persist (CRITICAL)

> "after sign in, though it signs me in, but later I find I'm not
> shown as signed in and I need to sign in again."

The user signs in successfully, then on a later navigation or visit
appears signed out. **This breaks access to reports, breaks the
free-tier count, breaks entitlements, and makes the paid product
unusable.** Nothing else in this session matters if this is not fixed.

Most likely causes, in order — diagnose, do not assume:
1. Supabase SSR cookie handling in the Next.js middleware or server
   client is not refreshing the session token
2. Cookie `sameSite`, `secure`, `domain` or `path` attributes wrong
   for the apex/www split — a cookie set on `readmyreport.com` is not
   sent to `www.readmyreport.com` unless the domain attribute allows it
3. The Cloudflare Worker not forwarding or setting `Set-Cookie`
   correctly through the OpenNext adapter
4. Session refresh not wired, so the token silently expires

**The apex/www split is a strong suspect.** Both hostnames are bound
to the Worker. If a user lands on one and is redirected to the other,
or if the cookie domain is set to the exact host rather than the
registrable domain, the session is invisible on the other hostname.

### BUG 2 — Confirmation link shows an error

> "on clicking confirmation the page, an error msg 'Something went
> wrong signing in — please try again.' was displayed above email box.
> but entering email id and password, worked fine and I'm able to
> login."

The account is created and confirmed. The **redirect handling after
confirmation fails**, showing a sign-in error on a flow that actually
succeeded. First impression of the product is an error message.

### BUG 3 — "We couldn't load this report" immediately after upload

> "on uploading a report, it gave an error 'We couldn't load this
> report.' though on clicking dashboard, the report was loaded and
> presented."

The upload succeeds, the pipeline completes, the report is correct.
The **immediate post-upload view** errors. Likely a race: the redirect
to `/results/[id]` happens before the row is readable, or before RLS
sees the session, and the error state is shown instead of the
processing state.

**The processing screen already exists and handles `queued`.** The bug
is that an error is shown where the processing state should be.

### BUG 4 — Pricing shows both INR and USD to everyone

> "/pricing is displaying both INR and USD. this is a clear revenue
> loss. admin should be able to see both (add a toggle) but for
> others, amount should be displayed as per the user location. I don't
> want non-India users to find INR pricing."

Session B deliberately rendered both currencies in the DOM to avoid an
edge-cache poisoning bug — one visitor's country would otherwise
determine the price everyone saw. **That fix was correct and must not
be reverted.** The defect is that both are *visible*, not that both are
present.

The fix: keep both in the HTML for cacheability, show only the one
matching the detected country, and switch client-side from the
`no-store` country endpoint that already exists.

### BUG 5 — Each currency card shows the other currency beneath it

> "INR pricing box is showing US $ below INR and vice versa. this is
> not needed."

A secondary line under each price showing the converted amount.
Remove it.

### BUG 6 — Platelet Count unit truncated

The results page shows:
```
Platelet Count        1.61 /µL
Your lab's range: 1.5 – 4 /µL
```
The source lab printed **"Lakhs/cumm"**. The unit has been truncated
to `/µL`, which makes the value clinically absurd — 1.61 platelets per
microlitre is incompatible with life. The **number is correct**; the
unit is wrong.

Find where units are truncated or normalised and fix the handling for
Indian lab unit conventions: `Lakhs/cumm`, `Millions/cumm`, `/cumm`,
`lakh/cmm`, `mill/cumm`.

### BUG 7 — The summary line buries the count that matters

Currently:
```
22 of 32 results within range
  2 results slightly outside your lab's range
  1 result below your lab's range
  3 results above your lab's range
  4 results we couldn't compare to a range
```

A worried person reads the first line and has to add three more to
learn that **6 results are outside the range.**

Lead with what matters, then break it down. Also **verify the
above/below split is correct** — the observed report had Calcium (low),
LDL (high), HDL (low), HbA1c (high), Basophils (high), MPV (high),
which is 4 above and 2 below, not 3 and 1. Determine whether the
borderline band is being counted separately from low/high and whether
that is what the founder expects.

### BUG 8 — Empty dashboard is cold

> "after logging in, a blank boring empty page is displayed. 'Your
> health story starts here. Upload your first report to begin tracking
> your results over time.' instead a warm welcoming page should be
> there explaining the features etc."

First thing a new user sees after signing up. It should explain what
happens next and what they get.

### BUG 9 — No profile page

> "create a profile page for each user and allow the user to select if
> he/she wants to receive newsletter etc. Also, allow the user to
> delete the profile and also delete reports."

Account deletion already exists in Settings. This is about surfacing
profile management properly and adding a newsletter preference.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
`lib/supabase/server.ts`, `lib/supabase/client.ts`, `middleware.ts`
(if present), `app/(auth)/` routes, `app/auth/callback/` (or
equivalent), `app/(app)/upload/page.tsx`, `components/UploadForm.tsx`,
`app/(app)/results/[id]/page.tsx` and `processing.tsx`,
`lib/results/summary.ts`, `lib/results/build.ts`, `lib/units.ts`,
`lib/pipeline/extract.ts` (unit parsing),
`supabase/functions/process-report/` (unit handling),
`app/(marketing)/pricing/page.tsx`, `app/api/pricing-context/route.ts`
(or equivalent), `lib/region.ts`, `lib/entitlements.ts`,
`app/(app)/dashboard/page.tsx`, `app/(app)/settings/page.tsx`,
`wrangler.toml`, `locales/en.json`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause (not the symptom), fix the cause,
rerun that gate. Repeat until green. After five genuine attempts on one
failure, log it precisely in `PROJECT_CONTEXT.md` Open items (file,
test name, exact error, what was tried, why it could not be fixed) and
continue. **Never delete a failing test. Never weaken an assertion.
Never skip a test. Never change an expected value to match wrong
output. Never comment out a check to make a build pass.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies,
`supabase/migrations/` (add new only). `verify:pii` must stay 22/22 +
canary.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, status = colour + icon + text,
**red ONLY for critical medical values** — never for a payment or auth
error, which use the standard warning treatment. Mobile-first, 44px
touch targets, no horizontal scroll at 390px.

**Plain-language standard S1–S8** applies to every user-facing string
written today, including error messages. A failed action message must
be calm and actionable, never alarming.

---

## ⚠️ SEQUENCING — CHECK BEFORE STARTING

**Content V2 (`prompts/CONTENT_V2.md`) may still be running.** It
rewrites all 151 parameter pages and touches
`content/parameters/data.ts`, `types.ts`, the verifiers and
`locales/en.json`.

Before anything:
```bash
cd ~/Development/ai-healthlens
git log --oneline -5
git status
```
Requirements: working tree clean, Content V2's commits present.

**If Content V2 is still running, STOP.** Both sessions touch
`locales/en.json` and the verifiers. Wait for it to finish and commit.

State explicitly in the report that Content V2 was confirmed complete
before Phase 1.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | Every authenticated page | Session handling | A wrong cookie fix logs everyone out |
| 2 | Upload gate | Reads plan + report count | Session bug masks the real count |
| 3 | Entitlements / LockedSection | Read `profiles.plan` | Stale session shows locks to paid users |
| 4 | Results page | Post-upload redirect | Race with pipeline |
| 5 | Processing screen | Polls status | Must not be replaced by an error state |
| 6 | Pricing page | Currency display | Edge caching — do not revert Session B's fix |
| 7 | Checkout | Currency must match displayed price | Wrong charge |
| 8 | Results summary | Count arithmetic | Must still sum to total |
| 9 | Doctor-visit PDF | Renders units and summary | Same unit bug appears there |
| 10 | Comparison view | Renders units | Same |
| 11 | Dashboard | Empty state + report cards | New content must not break cards |
| 12 | Settings | Delete account already exists | Must not duplicate or break it |
| 13 | `verify:seo` | Pricing is an indexed marketing page | All 26 rules still apply |

Before Phase 1, run and paste:
```bash
grep -rln "createServerClient\|createBrowserClient\|getUser\|getSession" \
  app/ lib/ middleware.ts 2>/dev/null | sort
```
State for each: verified-unchanged / needs-update / needs-new-test.

---

## 🧪 TESTING STANDARD (every phase — three parts)

**Part 1 — vitest:** positive, negative, edge named cases.

**Part 2 — Playwright at 390×844 AND 1280×800:** HTTP 200, exactly one
`<h1>`, the fixed behaviour *visibly* correct (visibility assertions,
not DOM presence), **zero console errors and pageerrors**, no
horizontal scroll at 390px, interactions work on click, at least one
page reached by CLICKING from nav.

**Part 3 — verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans, `e2e/mobile-density.spec.ts`
within budget.

**Auth-specific:** session tests must use a real Supabase test user
against the staging-capable path, not a mocked client. A mocked
session cannot reproduce a cookie bug.

---

## 🔄 ROLLBACK

```bash
git tag pre-bugfix && git push origin pre-bugfix
```
Revert:
```bash
git reset --hard pre-bugfix
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**Abandon triggers** — stop and revert after five genuine attempts if:
- A session fix logs out users who were previously fine
- `verify:pii` drops below 22/22
- The pricing change reintroduces the edge-cache currency bug
- Any fix breaks the upload or results flow

---

## PHASE 0 — PRE-FLIGHT

**0.1** Confirm Content V2 is complete (see Sequencing). Paste
`git log --oneline -5` and `git status`.

**0.2** Perform every read in Global Rules. Paste the downstream
inventory grep with a disposition per file.

**0.3** Baseline — all green before starting:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

**0.4** Tag: `git tag pre-bugfix && git push origin pre-bugfix`

Commit: "bugfix: pre-flight baseline".

---

## PHASE 1 — SESSION PERSISTENCE (the critical fix)

**1.1 Diagnose before changing anything.** Read the Supabase SSR
setup end to end: the browser client, the server client, the
middleware (if any), and the auth callback route. State in writing:
- How is the session cookie set, and with what attributes?
- Is there a middleware refreshing the session on each request?
- What `domain` is set on the cookie?
- Does `readmyreport.com` redirect to `www.` or vice versa?

**1.2 Check the apex/www split specifically.** Both hostnames are
bound to the Worker via `custom_domain` routes. Determine:
```bash
curl -sI https://readmyreport.com | grep -i "location\|set-cookie"
curl -sI https://www.readmyreport.com | grep -i "location\|set-cookie"
```
If one redirects to the other, or if cookies are scoped to the exact
host rather than the registrable domain, that alone explains the bug.

**The fix, if this is the cause:** either canonicalise to one hostname
with a redirect *and* ensure the cookie domain covers both, or set the
cookie domain to `.readmyreport.com` so it is valid on both. State
which was chosen and why.

**1.3** If the cause is session refresh rather than cookie scope,
implement the Supabase SSR middleware pattern correctly — read the
current `@supabase/ssr` documentation before writing, do not guess the
API shape.

**1.4** Whatever the cause, the fix must work on all three hostnames
currently live: `readmyreport.com`, `www.readmyreport.com`,
`aihealthlens.usdvisionai.workers.dev`.

**PHASE 1 TESTS** (`tests/bugfix-session.test.ts`):

Positive: a signed-in user's session survives a page navigation; the
session survives a full page reload; the server client reads the same
user the browser client sees; the session cookie has the correct
domain and `secure`/`httpOnly`/`sameSite` attributes.

Negative — the critical ones: a session created on the apex is
readable on `www` (assert explicitly); an expired token triggers a
refresh rather than a silent sign-out; an unauthenticated request to a
protected route redirects to sign-in rather than erroring; the session
cookie is not readable by client-side JavaScript if it is `httpOnly`.

Edge: a user who signs in on `www` and navigates to the apex stays
signed in; a session near expiry refreshes rather than dropping; two
tabs open simultaneously do not invalidate each other; signing out in
one tab is reflected in the other on next navigation.

**PHASE 1 PLAYWRIGHT** (`e2e/bugfix-session.spec.ts`) at 390×844 AND
1280×800 — **this is the test that proves the bug is fixed**:
- Sign in, navigate to `/dashboard`, then to `/parameters/hba1c`, then
  back to `/dashboard` — still signed in at every step
- Sign in, reload the page — still signed in
- Sign in on the apex, navigate to `www` — still signed in
- Zero console errors throughout
- The signed-in state is visibly correct (account menu present, not
  "Sign in")

Gate: 3-part standard + full regression. Commit: "fix: session
persistence across navigation and hostnames".

---

## PHASE 2 — AUTH CONFIRMATION AND POST-UPLOAD REDIRECT

**2.1 The confirmation link error.** Read the auth callback route.
The account is created and confirmed successfully — the failure is in
what happens after. Determine whether:
- The callback exchanges the code for a session and that exchange fails
- The redirect target is wrong
- An error state is rendered because a session read happens before the
  cookie is set

**Fix so a successful confirmation lands the user signed in on the
dashboard**, with no error message. If the flow genuinely requires a
manual sign-in afterwards, say so plainly and calmly rather than
showing a failure.

**2.2 The post-upload "couldn't load this report" error.** The upload
succeeds and the pipeline completes. The immediate view errors.

Read the upload flow and the results page. The most likely cause is a
race: the redirect to `/results/[id]` fires before the row is readable
under RLS, and the page renders its error state rather than its
processing state.

**The processing screen already exists and handles `queued`.** The fix
is that a not-yet-readable or not-yet-started report must render the
**processing** state, not an error. Only a genuine failure (`status =
'failed'`) or a genuinely missing report (404) should error.

**PHASE 2 TESTS** (`tests/bugfix-auth-flow.test.ts`):

Positive: a valid confirmation code exchanges for a session and
redirects to the dashboard; a report in `queued` status renders the
processing screen; a report in `complete` renders results.

Negative: a report that genuinely does not exist returns 404, not the
processing screen (assert — the fix must not mask real errors); a
report with `status = 'failed'` renders the failure state with its
user-safe message; an expired confirmation code shows a clear,
calm message with a way to request a new one.

Edge: a report requested one second after creation renders processing
rather than an error; a confirmation link clicked twice does not error
the second time; a confirmation link for an already-confirmed account
signs the user in rather than failing.

**PHASE 2 PLAYWRIGHT** at both viewports: uploading a file leads to
the processing screen and never to an error state; zero console
errors; no horizontal scroll at 390px.

Gate: 3-part standard + full regression. Commit: "fix: confirmation
redirect and post-upload processing state".

---

## PHASE 3 — CURRENCY DISPLAY

**3.1 Do not revert Session B's caching fix.** Both currencies are in
the DOM deliberately so the page stays statically cacheable — without
that, one visitor's country would determine the price everyone sees.
**That was the correct decision.** Read `PROJECT_CONTEXT.md` decisions
75–83 before touching this.

**3.2** The defect is visibility, not presence. Show only the currency
matching the detected country, hidden via the client-side switch that
already reads the `no-store` country endpoint.

**3.3** Remove the secondary converted-amount line under each price.

**3.4 Admin toggle.** A user with `plan` of `admin` or `unlimited`
sees a currency switcher. Everyone else sees only their detected
currency. **A user must always be able to complete checkout in the
currency they were shown** — the declared region at checkout still
wins, per Session A's currency-integrity rule.

**PHASE 3 TESTS** (`tests/bugfix-currency.test.ts`):

Positive: an `IN` country header shows INR only; a `US` header shows
USD only; both currencies remain present in the static HTML for
cacheability; an admin user sees the toggle.

Negative — critical: a non-India visitor does **not** see INR anywhere
in the visible output (assert against rendered text, not the DOM); a
non-admin user does not see the toggle; the converted-amount secondary
line is absent (assert); the checkout currency still matches the
displayed currency.

Edge: an absent `cf-ipcountry` header defaults to USD with the toggle
available; `cf-ipcountry: XX` (Cloudflare's unknown value) is handled;
switching currency as an admin updates every price on the page.

**PHASE 3 PLAYWRIGHT** at both viewports: `/pricing` with a simulated
`IN` header shows INR and no USD in visible text; with a `US` header
shows USD and no INR; the free-vs-paid table renders at 390px without
horizontal scroll; `verify:seo` still passes all 26 rules on this page.

Gate: 3-part standard + `verify:seo` 100% + full regression. Commit:
"fix: show only the visitor's currency, admin toggle, remove
converted-amount line".

---

## PHASE 4 — UNIT TRUNCATION

**4.1** Find where units are parsed and normalised — check
`lib/pipeline/extract.ts`, `lib/units.ts`, and the Edge Function
pipeline. The source lab printed `Lakhs/cumm` and the stored unit is
`/µL`.

**4.2** Fix the handling for Indian lab unit conventions. At minimum:
`Lakhs/cumm`, `lakhs/cmm`, `Millions/cumm`, `mill/cumm`, `/cumm`,
`cells/cumm`, `thousands/cumm`.

**Preserve the lab's printed unit.** The product's principle is that
the lab's own report is authoritative. Do not silently convert a value
to a different unit — display what the lab printed. If a conversion is
genuinely needed for comparison, store both and label them.

**4.3** Check whether this bug affects other parameters. Query the
live database for stored units and paste any that look truncated or
implausible for their parameter.

**PHASE 4 TESTS** (`tests/bugfix-units.test.ts`):

Positive: `Lakhs/cumm` is preserved, not truncated; `Millions/cumm`
preserved; `/cumm` preserved; a platelet value of 1.61 with unit
`Lakhs/cumm` renders as printed.

Negative: no unit is silently replaced with a different unit (assert
the stored unit matches the extracted unit for a fixture set); a value
is never converted without both units being stored; a truncated unit
does not pass the extraction stage silently.

Edge: a unit with a superscript or unusual character survives; an
absent unit is handled as `missing_unit` rather than a wrong unit; a
unit string longer than expected is not clipped.

Gate: 3-part standard + the live-database unit audit pasted. Commit:
"fix: preserve Indian lab unit conventions, no truncation".

---

## PHASE 5 — RESULTS SUMMARY LINE

**5.1** Restructure so the count that matters leads. The founder's
framing: how many are outside the range, then the breakdown.

Proposed, subject to the arithmetic in 5.2:
```
6 of 32 results are outside your lab's range
  4 above your lab's range
  2 below your lab's range
  4 results we couldn't compare to a range
  22 results within range
```

**5.2 Verify the arithmetic and the grouping.** In the observed
report the flagged parameters were Calcium (below), LDL (above), HDL
(below), HbA1c (above), Basophils (above), MPV (above) — **4 above, 2
below.** The display showed "1 below, 3 above" plus "2 slightly
outside", which splits the borderline band out separately.

Decide and document: should borderline values be counted within
above/below, or shown separately? **The founder's stated expectation
is that all out-of-range values are counted together in the headline**,
with detail beneath. Implement that, and keep the borderline
distinction visible in the individual cards where it belongs.

**5.3** Every parameter must still be accounted for:
`outside + uncomparable + within == total`.

**PHASE 5 TESTS** (`tests/bugfix-summary.test.ts`):

Positive: the observed 32-parameter report shows "6 of 32 results are
outside your lab's range"; the breakdown shows 4 above and 2 below;
the counts sum to the total.

Negative: the summary never omits a parameter (assert the sum);
borderline values are not double-counted (assert total is not inflated);
an all-normal report does not show an "outside" line.

Edge: a report where every parameter is uncomparable renders sensibly;
a report with exactly one flagged value uses correct singular copy; a
report with one parameter renders correctly.

**PHASE 5 PLAYWRIGHT** at both viewports: the summary leads with the
outside count; individual cards still show the borderline distinction;
zero console errors.

Gate: 3-part standard + full regression. Commit: "fix: results summary
leads with the out-of-range count".

---

## PHASE 6 — DASHBOARD EMPTY STATE AND PROFILE PAGE

**6.1 The empty dashboard.** Currently a heading and a button. A new
user has just signed up and does not yet know what the product does.

Add, in plain language (S1–S8), warm but not gushing:
- What happens when they upload — three steps, briefly
- What they will see: every value explained, compared to their lab's
  own range, with questions for their doctor
- What is free: two reports, full analysis, all values always visible
- A calm privacy line linking to `/privacy-first` — this is the moat
  and the first screen is the right place for it

**No dark patterns.** No urgency, no fake scarcity, no guilt.

**6.2 Profile page** (`app/(app)/profile/page.tsx` or extend Settings
— read the existing Settings page first and decide which; do not
duplicate what already exists).

Must include:
- Name and country, editable (both were added in Session B)
- Current plan and, if subscribed, the renewal date
- **Newsletter preference** — a new nullable column on `profiles`,
  default `false`. Opt-in only, never pre-ticked. This is consent, not
  a setting.
- **Delete individual reports** — with a confirmation step, because it
  is irreversible
- **Delete account** — this already exists; surface it here rather
  than reimplementing it. Confirm the existing cascade still works.

**6.3** Reachable from the nav within two clicks so `site-coverage`
still shows zero orphans.

**PHASE 6 TESTS** (`tests/bugfix-profile.test.ts`):

Positive: the empty dashboard renders the explanatory content; the
profile page renders name, country, plan and the newsletter toggle;
the newsletter preference persists; deleting a report removes it and
its parameters and analysis.

Negative: the newsletter toggle defaults to **off** (assert — an
opt-out default would be a consent violation); deleting a report
requires confirmation; deleting one report does not affect another;
the account-delete path is not duplicated (assert only one
implementation exists).

Edge: a user with one report sees a sensible dashboard; deleting the
last report returns the dashboard to the empty state; a report deleted
while its results page is open does not crash.

**PHASE 6 PLAYWRIGHT** at both viewports: the empty dashboard renders
its content; the profile page is reachable by clicking from the nav;
the newsletter toggle switches; report deletion shows a confirmation;
zero console errors; no horizontal scroll at 390px.

Gate: 3-part standard + site-coverage 0 orphans. Commit: "feat:
dashboard empty state and profile page with newsletter preference and
report deletion".

---

## PHASE 7 — SCHEMA TRUST FIELDS (small, high-leverage)

Research into how AI answer engines select citations found that
Perplexity's crawler explicitly parses `author`, `datePublished`,
`dateModified` and `publisher` from Article schema, and that a page
without them is scored with less confidence rather than penalised —
which in a competitive retrieval environment produces the same
outcome.

**If Content V2 already added these, verify and skip.** State which.

**7.1** Add to the JSON-LD on content pages:
- `publisher` — an Organization node for ReadMyReport with the entity
  name, URL and logo
- `dateModified` — the genuine last-reviewed date, which Content V2's
  citation refresh has now made real
- `datePublished` — the original publication date
- `author` — **only if it can be stated truthfully.** There is no
  medical reviewer. An Organization author is honest; a fabricated
  person is not. **Do not invent an author.**

**7.2** Ensure `dateModified` reflects reality per page rather than a
build timestamp.

**PHASE 7 TESTS:**

Positive: `publisher`, `datePublished` and `dateModified` are present
and parseable on a sample of content pages; `dateModified` matches the
page's `lastReviewed` value.

Negative: no fabricated human author appears in any schema (assert);
`dateModified` is not a build timestamp identical across all pages;
the JSON-LD still parses after the additions.

Edge: a page with no explicit review date falls back sensibly rather
than emitting an invalid date; the schema remains valid when a field
is genuinely unavailable.

Gate: 3-part standard + `verify:seo` 100%. Commit: "seo: publisher and
date fields in schema for AI citation confidence".

---

## PHASE 8 — FULL VERIFICATION AND DEPLOY

**8.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary
npm run verify:content    # 0/0
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # all specs, 0 orphans, budgets met
npm run build
```

**8.2 Regression matrix — every row green before deploy:**

| Area | Check | Result |
|---|---|---|
| Session | Survives navigation, reload, apex↔www | |
| Confirmation | No error on a successful confirm | |
| Post-upload | Processing state, never a false error | |
| Real errors | 404 and failed states still surface | |
| Currency | Only the visitor's currency visible | |
| Caching | Both currencies still in static HTML | |
| Checkout | Currency matches what was shown | |
| Units | Lakhs/cumm preserved | |
| Summary | Leads with outside count, sums correctly | |
| Dashboard | Empty state explains the product | |
| Profile | Newsletter off by default | |
| Deletion | Confirmed, cascades, not duplicated | |
| Schema | Publisher and dates present, no fake author | |
| pii-strip | 22/22 + canary unchanged | |

**8.3** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**8.4 Live verification** — paste each result:
```bash
curl -sI https://readmyreport.com | grep -i "location\|set-cookie"
curl -sI https://www.readmyreport.com | grep -i "location\|set-cookie"

for p in / /pricing /dashboard /parameters/hba1c; do
  printf "%-22s " "$p"
  curl -o /dev/null -sw "%{http_code} %{time_total}s\n" \
    "https://readmyreport.com$p"
done
```

**8.5 Founder verification checklist** — output as a numbered list
with what a pass looks like for each. It must cover:
1. Sign in, navigate between four pages, confirm still signed in
2. Reload the page, confirm still signed in
3. Upload a report, confirm the processing screen appears with no
   error
4. Open `/pricing` from India — INR only, no USD visible
5. Confirm the platelet unit now reads correctly on a report
6. Confirm the summary leads with the out-of-range count
7. Sign up with a fresh email, confirm the link, confirm no error
8. Open the profile page, toggle the newsletter, confirm it persists
9. Delete a report, confirm it is gone and the count updates

**8.6** Update `PROJECT_CONTEXT.md` with the root cause of the session
bug (this is the most valuable lesson in the session), the currency
display approach and why the caching fix was preserved, the Indian
unit conventions now handled, and new numbered lessons.

**8.7** Write `BUGFIX_REPORT.md` with the regression matrix, the
session-bug root cause, the unit audit results, and the founder
checklist. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not revert Session B's currency caching fix
- Must not mask genuine errors while fixing the false ones — a
  missing report must still 404, a failed report must still show
  failure
- Must not invent a human author in schema
- Must not default the newsletter preference to on
- Must not convert a lab's printed unit to a different one silently
- Must not edit any frozen file
- Must not claim the session bug is fixed without a Playwright test
  that navigates, reloads, and crosses hostnames
