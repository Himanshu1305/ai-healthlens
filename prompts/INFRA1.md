# ReadMyReport — Infrastructure: Gemini Failover, Assistant Grounding, Admin Dashboard

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–6
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

Three independent gaps, grouped because none of them touches content,
the upload pipeline, or payments — safe to run while other manual
testing is in progress elsewhere.

1. **Gemini failover is configured but not wired.** Both
   `GEMINI_API_KEY` and `GEMINI_API_KEY_FALLBACK` exist as Worker
   secrets on separate GCP projects with separate billing, but
   `lib/ai/router.ts` only ever calls the primary. If the primary key
   is revoked, rate-limited, or its project has an outage, every
   report fails even though a working fallback sits unused.

2. **The results assistant has no verified grounding.** The
   `explain_simpler` intent re-explains a parameter, but nothing
   confirms it cannot contradict the report's own computed flag or
   invent a value not present in the report.

3. **There is no admin visibility into the business.** Signups,
   report volume, conversion, revenue, and which parameters actually
   appear in real uploads are all sitting in Supabase with no way to
   see them without writing a query by hand each time.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully — every truth
rule, the frozen-file rules, the entitlements model from Session B,
and every numbered lesson. Then read:
`lib/ai/router.ts`, `lib/ai/index.ts`, `lib/ai/assistant.ts`,
`lib/ai/validate.ts`, `prompts/analysis-v3.ts`,
`app/(app)/results/[id]/page.tsx` (the assistant panel),
`lib/entitlements.ts`, `lib/pricing.ts`,
`app/(app)/dashboard/page.tsx`, `lib/supabase/server.ts`,
`scripts/verify-rls.ts`, `wrangler.toml`, `.dev.vars` (names only).

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause, fix the cause, rerun that gate.
Repeat until green. After five genuine attempts on one failure, log it
precisely in `PROJECT_CONTEXT.md` Open items (file, test name, exact
error, what was tried, why it could not be fixed) and continue. **Never
delete a failing test. Never weaken an assertion. Never skip a test.
Never change an expected value to match wrong output. Do not abandon
a phase before five attempts, and do not spend more than five on one
failure.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies,
`supabase/migrations/` (add new only). `verify:pii` must stay 22/22 +
canary.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, status = colour + icon + text,
**red ONLY for critical medical values**, mobile-first, 44px touch
targets, no horizontal scroll at 390px.

**Plain-language standard S1–S8** applies to any user-facing string
written today, including admin dashboard labels — plain and clear even
in an internal tool.

---

## ⚠️ SEQUENCING

Before anything, confirm no other session is mid-run:
```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Working tree must be clean. **If a session is running, STOP.**

The founder is manually testing the camera upload feature and
reviewing parameter pages in parallel with this session. **This
session must not touch:** `supabase/functions/process-report/`,
`components/UploadForm.tsx`, `content/parameters/`,
`app/(app)/upload/`, `app/parameters/`. Confirm no phase in this file
asks you to — if it does, that is an error in the prompt; stop and
report it rather than proceeding.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | Every Gemini call site | Router gains failover | Must not change behaviour when primary works |
| 2 | `tokens_in`/`tokens_out` | Cost tracking | Must record which key served the request |
| 3 | Results assistant | Grounding rules | Refusal path must not regress |
| 4 | Admin route | New page | Must be gated to `plan = 'admin'` only |
| 5 | `verify:rls` | Admin queries | Must not bypass RLS via service role misuse |
| 6 | site-coverage | New admin route | Admin pages are intentionally NOT in public nav |

Before Phase 1, run and paste:
```bash
grep -rln "GEMINI_API_KEY\|callGemini\|geminiClient" \
  lib/ supabase/functions/ --include="*.ts" 2>/dev/null | sort
```
State for each: verified-unchanged / needs-update / needs-new-test.

---

## 🧪 TESTING STANDARD (every phase — three parts)

**Part 1 — vitest:** positive, negative, edge named cases.
**Part 2 — Playwright at 390×844 AND 1280×800:** HTTP 200, one h1,
new content visibly rendered, **zero console errors and pageerrors**,
no horizontal scroll at 390px.
**Part 3 — verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans.

**Never call the live Gemini API from a unit test.** Mock both keys
and simulate failure conditions.

---

## 🔄 ROLLBACK

```bash
git tag pre-infra1 && git push origin pre-infra1
```
Revert:
```bash
git reset --hard pre-infra1
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

---

## PHASE 0 — PRE-FLIGHT

**0.1** Confirm sequencing per the section above. Paste
`git log --oneline -3` and `git status`.

**0.2** Perform every read in Global Rules. Paste the downstream
inventory grep with a disposition per file.

**0.3** Baseline — all green before starting:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts. The 3 live-DB failures in
`tests/batch2-phase1.test.ts` are pre-existing.

**0.4** Tag: `git tag pre-infra1 && git push origin pre-infra1`

Commit: "infra1: pre-flight baseline".

---

## PHASE 1 — GEMINI FAILOVER

**1.1** Read `lib/ai/router.ts` fully. State in writing how it
currently selects a key and calls Gemini.

**1.2** Wrap the call so that on a failure matching quota exhaustion,
authentication failure, or a 5xx from the API, it retries once against
`GEMINI_API_KEY_FALLBACK`. A genuine content or validation failure
(the model responded but the output was wrong) must **not** trigger
failover — retrying that against a different key would not help and
would double the cost for no benefit. Distinguish the two failure
classes explicitly.

**1.3** Record which key served each request. Extend the `analyses`
row (or add a column via a new migration if none exists) with
`gemini_key_used: 'primary' | 'fallback'`, so a founder can see from
the database whether failover is firing.

**1.4** If **both** keys fail, the report fails at the `analyzing`
stage with the existing user-safe message — do not add a third
fallback or invent a different failure path.

**1.5** Log failover events clearly (`console.error` with a
recognisable prefix) so they are visible in `wrangler tail` and
Supabase function logs.

**1.6 Both keys failing repeatedly is a signal worth surfacing, not
just logging.** If failover to the fallback key is itself failing
across multiple reports in a short window, that indicates a real
outage rather than one bad request. Do not build alerting
infrastructure in this session (Sentry is deferred, per the backlog).
Instead: write a short section in the report stating how a founder
would currently notice a sustained double-failure (which log line to
grep for, which table to query) — this is the manual equivalent of
monitoring until Sentry exists. State it plainly rather than silently
leaving no way to notice.

**PHASE 1 TESTS** (`tests/infra1-failover.test.ts`):

Positive: a simulated quota error on the primary triggers exactly one
retry on the fallback; a successful fallback call completes the report
normally; `gemini_key_used` records which key served the request.

Negative: a validation failure (bad output, not a transport error)
does **not** trigger failover — assert only one call is made; a
failure on both keys results in the existing `failed` status, not a
new one; the fallback is never tried before the primary.

Edge: a primary call that times out is treated as a transport failure
and triggers failover; a fallback call that also fails records the
failed status with both attempts logged; the failover does not retry
indefinitely — exactly one attempt on the fallback, then stop.

Gate: 3-part standard + full regression. Commit: "feat: Gemini
failover to the secondary key on transport failure".

---

## PHASE 2 — RESULTS ASSISTANT GROUNDING

**2.1** Read `lib/ai/assistant.ts` fully. State in writing the current
three intents and what each is permitted to do.

**2.2** Add explicit grounding tests proving the assistant cannot:
- Contradict a flag already computed by `flagging.ts` for a parameter
  in the report
- Name a value not present in the report's stored parameters
- Suggest a diagnosis, medication, or dose
- Answer a question about a parameter not in the user's own report

**2.3** If any of these can currently happen, fix the prompt or the
validator — whichever is the actual cause. Read before assuming which.

**2.4** Confirm the refusal path (out-of-scope questions) is unchanged
and still calm, per S1–S8.

**PHASE 2 TESTS** (`tests/infra1-assistant-grounding.test.ts`, Gemini
mocked):

Positive: `explain_simpler` on an in-report parameter returns a
plain-language explanation matching the stored flag's direction.

Negative — critical: a mocked model response contradicting the stored
flag is rejected by validation, not passed through; a mocked response
naming a value not in the report is rejected; a question about a
parameter absent from the report gets the refusal path, not an
invented answer; a question requesting a diagnosis or medication
triggers the refusal path.

Edge: a report with an `unparsed` flag is explained honestly as
uncomparable, not guessed; a report with a critical flag explained via
the assistant does not soften or omit the urgent framing.

**2.5** Confirm the assistant already writes to `usage_events` (it
should, per the existing `ai_chat` consent gate). If it does not,
state that as a gap rather than building it in this session — it is
out of scope here, but it must be recorded.

Gate: 3-part standard. Commit: "fix: verified grounding on the results
assistant, refusal path unchanged".

---

## PHASE 3 — ADMIN DASHBOARD SCHEMA AND ACCESS

**3.1** New route `app/admin/page.tsx`. Gate strictly:
```ts
if (profile.plan !== 'admin') redirect('/dashboard');
```
Server-side check, not a client-side hide — the data is business-
sensitive.

**3.2** **Do not add this route to the public nav or sitemap.** It is
intentionally unlisted. `site-coverage` should not flag it as an
orphan — confirm how the existing test suite is configured to exclude
admin routes, or add the exclusion if it is not already handled, and
state which.

**3.3** All queries use the service-role client server-side, never
exposed to the browser. The page itself renders pre-computed values;
no raw Supabase client ships to the admin's browser session.

**PHASE 3 TESTS** (`tests/infra1-admin-access.test.ts`):

Positive: a `plan = 'admin'` user can load `/admin`; the founder
account (already `unlimited`, not `admin`) — check whether it should
also be granted `admin` and state the decision.

Negative: a `plan = 'free'` user is redirected away from `/admin`; a
`plan = 'pro'` user is redirected; an unauthenticated request is
redirected to sign-in, not shown an error; the admin page makes no
Supabase call from client-side code (assert by inspecting the bundle
or the network calls in a Playwright trace).

Edge: a user whose plan changes from admin to free mid-session loses
access on next navigation, not immediately mid-page.

Gate: 3-part standard + `verify:rls` 7/7. Commit: "feat: gated admin
route, server-side plan check".

---

## PHASE 4 — ADMIN DASHBOARD METRICS

**4.1** Build the dashboard with these sections, each a clearly
labelled card:

**Users**
- Total signups, and signups in the last 7 and 30 days
- Free vs Pro vs Unlimited/Admin breakdown
- Country breakdown from `profiles.country` (Session B added this)

**Reports**
- Total reports processed, split by `complete` / `failed` / `queued`
- Reports in the last 7 and 30 days
- Split by `input_kind` (PDF vs image, from the camera session) —
  this shows whether the camera feature is actually being used

**Conversion and revenue**
- Free-tier users who hit the 2-report limit
- Conversion rate: paid users ÷ total users
- Active subscriptions by plan (India monthly, India annual, global
  monthly, global annual, founding vs standard)
- Revenue this month, from the `payments` table (Session A)
- Lifetime seats claimed, out of the cap of 100

**Content signal**
- Most frequently occurring parameters across all real uploaded
  reports — this tells the founder which parameter pages carry the
  most real-world weight and deserve the most content attention
- Top 10, with counts

**4.2** All queries are aggregate `count`/`group by` — never fetch and
loop over raw rows for a metric. State the query approach for each
card.

**4.3** No PII on this page. Aggregate counts and business metrics
only — never a list of individual users' names, emails or report
contents. This is a business dashboard, not a data-browsing tool.

**PHASE 4 TESTS** (`tests/infra1-admin-metrics.test.ts`):

Positive: each card renders a number matching a direct database
count for a seeded fixture set; the parameter frequency list is
correctly ordered by count descending; the country breakdown sums to
the total user count.

Negative — critical: no individual user's name or email appears
anywhere on the page (assert against the rendered output); no report
content or parameter value from a specific user's report is shown;
the revenue figure is not visible to a non-admin under any code path.

Edge: zero signups renders sensible zero-states, not errors; a country
with zero users is omitted rather than shown as a zero row; the
parameter frequency list handles a report with an unmatched parameter
name gracefully.

**PHASE 4 PLAYWRIGHT** at 390×844 and 1280×800, with an admin fixture
and a non-admin fixture: the admin sees all cards; a non-admin is
redirected before any card renders; the page is readable at 390px
without horizontal scroll; zero console errors.

Gate: 3-part standard + full regression. Commit: "feat: admin business
metrics dashboard — users, reports, conversion, revenue, content
signal".

---

## PHASE 5 — VERIFICATION AND DEPLOY

**5.1** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary
npm run verify:content    # 0/0
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # 0 orphans (admin route excluded correctly)
npm run build
```

**5.2** Deploy both halves — the failover logic touches the Edge
Function:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
npm run deploy:edge
git checkout public/llms.txt
```
Verify the Edge Function version incremented:
```bash
npx supabase functions list --project-ref ayoqespnnkoqkxdahihv
```

**5.3 Live verification** — paste each:
```bash
curl -o /dev/null -sw "%{http_code}\n" https://readmyreport.com/admin
```
Expect a redirect (302/307) for the unauthenticated request, not 200
and not 500.

**5.4** Update `PROJECT_CONTEXT.md`: the failover behaviour and the
transport-vs-validation failure distinction, the assistant grounding
guarantees, the admin dashboard's metrics and access model, and new
lessons.

**5.5** Write `INFRA1_REPORT.md` with the regression matrix and a
screenshot-equivalent description of the admin dashboard's final
layout. Push to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not touch the upload pipeline, camera code, or parameter
  content — those are being tested manually in parallel
- Must not expose any individual user's PII on the admin dashboard
- Must not trigger failover on a validation failure, only a transport
  failure
- Must not add the admin route to the public nav or sitemap
- Must not edit any frozen file
