# ReadMyReport — Session B: Paid Product Layer (Gating, Blur/Unlock, Doctor PDF)

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–7
sequentially. Commit after every milestone. Do not ask for approval.

---

## WHAT THIS SESSION BUILDS

The paid product experience — everything a subscriber gets — gated on
the existing `profiles.plan` field. **Payments are NOT built here.**
Session A will wire Razorpay and flip `profiles.plan` on success. This
session assumes that field is authoritative and builds against it.

The seam between the two sessions is exactly one thing:
`profiles.plan` ∈ `free` | `pro` | `unlimited` | `admin`.

---

## THE COMMERCIAL MODEL (decided — do not deviate)

**Free tier — 2 reports EVER (not per month).** Reports are stored
until the user deletes them or deletes their account.

**Always visible to everyone, never blurred, never gated:**
- Every uploaded report in full: every value, unit, reference range
  and computed flag
- The comparison table across their reports with **real numbers and
  trend arrows** ("LDL 130 → 148 ↑")
- Every critical/urgent-care message — safety information is NEVER
  behind a paywall, under any circumstances
- All content pages (parameters, panels, learn, pregnancy)

**Gated behind Pro (blurred with an unlock prompt):**
- The trend summary — what the pattern across reports *means*
- Comparison-derived doctor questions (the cross-parameter insights)
- The doctor-visit summary PDF (download + print)
- The results assistant
- Family profiles (up to 4 members)
- Retest reminders
- Report 3 and beyond

**The principle, stated plainly:** the user's own data is always
theirs and always visible. The interpretation and the tools are the
product. Never blur a number the user's own lab printed.

**Pricing (display only this session — no checkout):**
| | India | Global |
|---|---|---|
| Monthly | ₹299 | $7.99 |
| Annual | ₹2,499 | $59 |
| Founding lifetime | ₹4,999 (first 100) | $99 (first 100) |

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
`lib/pricing.ts` (the plan/limit logic added in Batch 2),
`lib/publish.ts`, `lib/types.ts`, `app/globals.css` (@theme tokens),
`locales/en.json`, `app/(app)/dashboard/page.tsx`,
`app/(app)/dashboard/compare/page.tsx`,
`app/(app)/results/[id]/page.tsx`, `lib/results/build.ts`,
`app/(app)/family/page.tsx`, `app/(app)/settings/page.tsx`,
`app/api/reports/route.ts`, `lib/ai/assistant.ts`,
`lib/engagement/retest.ts`, `lib/questions/generate.ts`,
`supabase/migrations/` (list only — add new, never edit existing).

**Commit after every milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error
output, diagnose the real root cause (not the symptom), fix the
cause, rerun that gate. Repeat until green. After five genuine
attempts on one failure, log it precisely in `PROJECT_CONTEXT.md`
Open items (file, test name, exact error, what was tried, why it
could not be fixed) and continue to the next phase. **Never delete a
failing test. Never weaken an assertion. Never skip a test. Never
change an expected value to match wrong output. Never comment out a
check to make a build pass.**

**FROZEN — never edit:** `lib/pipeline/pii-strip.ts`, `scrub.ts`,
`flagging.ts` and their `supabase/functions/_shared/` copies,
`supabase/migrations/` (add new migrations only).
`verify:pii` must remain 22/22 + canary throughout.

**Tailwind v4:** tokens are CSS variables in `app/globals.css` under
`@theme`. Never create `tailwind.config.ts`.

**Design system:** paper background, ink text, botanical-green accent,
Fraunces headings, Source Sans 3 body, Inter banned, status = colour +
icon + text label, **red ONLY for critical medical values**,
mobile-first, 44px touch targets, no horizontal page scroll at 390px.

**Plain-language standard S1–S8** applies to every user-facing string:
max 25 words per sentence, average ≤18, everyday words, active voice,
second person, calm register.

---

## ⛔ SAFETY AND TRUTH RULES (absolute)

**S-1. SAFETY IS NEVER PAYWALLED.** If a report contains a
`critical_low` or `critical_high` flag, the urgent-care message and
the affected value must be fully visible to a free user, unblurred,
above any upgrade prompt. Assert this in tests. This is the single
most important rule in this session.

**S-2. NEVER BLUR A USER'S OWN NUMBER.** Values, units, reference
ranges, flags and trend arrows are the user's data. Only
interpretation is gated.

**S-3. NO DARK PATTERNS.** No fake scarcity, no countdown timers, no
guilt copy, no "your health is at risk" framing on upgrade prompts.
The prompt states what Pro adds, calmly. The founding-lifetime cap of
100 is a real cap and the remaining count must be truthful — if you
cannot compute a truthful number, show no number.

**S-4. No diagnosis, no medication names, no dosages, no treatment
protocols** in any copy written today.

**S-5. Banned strings** (verify-content enforces): "never leaves your
device", "never goes online", "fully offline", "zero-knowledge",
"end-to-end encrypted", "IMA range", "medically reviewed", "AI
doctor", "diagnose", "cure", "treat".

**S-6. The doctor-visit PDF must carry the same disclaimer** as the
results page: informational only, not medical advice, not a
substitute for professional judgement.

---

## 🔄 ROLLBACK

```bash
git tag pre-sessionB && git push origin pre-sessionB
```
Revert:
```bash
git reset --hard pre-sessionB
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```
Phase 1 adds a nullable column and a counter table — both additive and
harmless if unused, so the migration does not need reverting.

---

## 🔗 DOWNSTREAM IMPACT INVENTORY

Gating changes behaviour across the app. Every row must be verified.

| # | Consumer | What changes | Risk |
|---|---|---|---|
| 1 | Upload route | Free user blocked at report 3 | Must fail gracefully, not 500 |
| 2 | Results page | Assistant + insights gated | Safety must stay visible |
| 3 | Comparison view | Summary + questions gated, numbers not | Blur line correctness |
| 4 | Dashboard | Upgrade prompt appears for free users | No dark pattern |
| 5 | Family page | Gated entirely for free | Existing members must not vanish |
| 6 | Settings | Retest reminder toggle gated | Toggle state preserved |
| 7 | Assistant | Gated for free | Refusal path unchanged |
| 8 | Pricing page | Real prices, country-aware | Currency correctness |
| 9 | Retest reminder job | Skips free users | No emails to free tier |
| 10 | site-coverage | New routes must be reachable | 0 orphans |
| 11 | `usage_events` | PDF generation should be metered | No duplicate rows |
| 12 | `audit_log` | Plan-gated actions worth recording | Entry per gated action |
| 13 | sitemap / llms.txt | `/pricing` content changed | Regenerate + restore staging artefact |
| 14 | Edge caching | Pricing varies by country header | Must not cache one country's prices for all |

Before Phase 1, run and paste:
```bash
grep -rln "plan\b\|isPro\|premium\|unlimited" \
  app/ lib/ components/ --include="*.ts" --include="*.tsx" \
  2>/dev/null | sort
```
State for each file: verified-unchanged / needs-update / needs-new-test.

---

## 🧪 TESTING STANDARD (every phase — three parts)

**Part 1 — vitest:** positive, negative, edge named cases.

**Test fixtures — define these once in Phase 0 and reuse.**
Every gating test needs a `free` user and a `pro` user. Create a
shared fixture helper (`tests/fixtures/plans.ts` and an e2e
equivalent) that seeds:
- a `free` user with 0 reports
- a `free` user with 2 reports (at the limit)
- a `pro` user with 3+ reports
- a `free` user whose report contains a `critical_high` flag
- a `free` user who previously had family members (downgrade case)
Seed via the service-role client against the staging DB, and clean up
after. **Do not hand-edit the founder account for tests** — it is
`unlimited` and is the live account used for manual verification.

**Part 2 — Playwright at 390×844 AND 1280×800.** Every phase that
changes a page:
- HTTP 200, exactly one `<h1>`
- Changed content *visibly* rendered (visibility assertions, not just
  DOM presence)
- **Zero console errors and zero pageerrors**
- No horizontal page scroll at 390px
- Interactive elements work when clicked
- At least one page reached by CLICKING from nav, never by URL
- **Test BOTH plan states**: seed a `free` fixture user and a `pro`
  fixture user and assert the difference

**Part 3 — Verifiers:** `verify:content` 0/0, `verify:seo` 100%,
`verify:pii` 22/22 + canary, `verify:rls` 7/7, full vitest suite,
`e2e/site-coverage.spec.ts` 0 orphans.

---

## PHASE 0 — PRE-FLIGHT

**0.1** Perform every read in Global Rules. Paste the downstream
inventory grep with a one-line disposition per file.

**0.2** Baseline — all green before starting:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

**0.3** Read `lib/pricing.ts` and state in writing:
- The current shape of `REPORT_LIMITS`, `planBypassesReportLimit`,
  `isWithinReportLimit`
- Whether the free limit is currently 1 (Batch 2 set it to 1; this
  session changes it to 2)

**0.4** Tag: `git tag pre-sessionB && git push origin pre-sessionB`

Commit: "sessionB: pre-flight baseline".

---

## PHASE 1 — PLAN MODEL, LIMITS, AND ENTITLEMENTS

**1.1 Single source of truth for entitlements.** Create
`lib/entitlements.ts` — every gate in the app reads from here. No
component may check `plan === 'pro'` inline.

```ts
export type Plan = 'free' | 'pro' | 'unlimited' | 'admin';

export interface Entitlements {
  maxReports: number | null;      // null = unlimited
  trendInsights: boolean;
  comparisonQuestions: boolean;
  doctorVisitPdf: boolean;
  assistant: boolean;
  familyMembers: number;          // 0 = not available
  retestReminders: boolean;
}

export function entitlementsFor(plan: Plan): Entitlements
export function isPaid(plan: Plan): boolean
export function canUploadReport(plan: Plan, currentCount: number): boolean
```

Values:
- `free` — maxReports 2, everything else false/0
- `pro` — maxReports null, all true, familyMembers 4
- `unlimited` — same as pro (maxReports null)
- `admin` — same as unlimited
- **An unknown plan value must fail closed to `free` entitlements.**

**1.2** Update `lib/pricing.ts` so the free report limit is **2**, and
make it read from `entitlements.ts` rather than duplicating the number.

**1.3 Pricing constants.** Add to `lib/pricing.ts`:
```
India:  monthly ₹299 · annual ₹2,499 · lifetime ₹4,999
Global: monthly $7.99 · annual $59 · lifetime $99
Lifetime cap: 100
```
Store amounts in the smallest unit (paise/cents) as the canonical
value, with display formatting derived — never format-then-parse.

**1.4 New migration** (additive, never edit an existing one):
```sql
-- founding lifetime seat counter
CREATE TABLE IF NOT EXISTS lifetime_seats (
  id            text PRIMARY KEY DEFAULT 'founding',
  cap           integer NOT NULL DEFAULT 100,
  claimed       integer NOT NULL DEFAULT 0,
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lifetime_seats_claimed_within_cap CHECK (claimed <= cap)
);
INSERT INTO lifetime_seats (id) VALUES ('founding')
  ON CONFLICT (id) DO NOTHING;
```
Plus RLS: readable by anyone (the pricing page shows remaining seats),
writable only by the service role. Session A will increment `claimed`.

**1.5 Country detection — server-side, free, no external service.**
Create `lib/region.ts` (or extend the existing stub):
```ts
// Cloudflare sets cf-ipcountry on every request at the edge.
export function countryFromRequest(req: Request): string | null
export function currencyForCountry(country: string | null): 'INR' | 'USD'
```
- Read the `cf-ipcountry` header. `IN` → INR, everything else → USD.
- `XX` or `T1` (Cloudflare's unknown/Tor values) → treat as unknown.
- **Do NOT call ipapi.co or any external geolocation service.** The
  header is free, instant, server-side, and has no failure mode.
- The detected country is a *default*, never a lock — the user can
  always override it at registration and in settings.

**PHASE 1 TESTS** (`tests/sessionB-entitlements.test.ts`):

Positive: `entitlementsFor('free').maxReports === 2`;
`entitlementsFor('pro').maxReports === null`; `pro`, `unlimited` and
`admin` all return `assistant: true`; `canUploadReport('free', 1)` is
true; `canUploadReport('pro', 500)` is true;
`currencyForCountry('IN') === 'INR'`; `currencyForCountry('US') === 'USD'`.

Negative: `canUploadReport('free', 2)` is **false** (the limit is
inclusive — 2 reports means 2, not 3); an unknown plan string returns
free entitlements (fail closed); `entitlementsFor('free').familyMembers
=== 0`; `currencyForCountry(null)` returns USD, never throws.

Edge: `canUploadReport('free', 0)` is true; `cf-ipcountry` absent
returns null and does not throw; `cf-ipcountry: 'XX'` is treated as
unknown; the lifetime_seats CHECK rejects `claimed > cap`; inserting
the seed row twice is a no-op (idempotent).

**PHASE 1 PLAYWRIGHT** — no UI yet. Run the full existing e2e suite as
a regression check at both viewports. site-coverage 0 orphans, zero
console errors.

Gate: 3-part standard + migration applied + full regression. Commit:
"feat: entitlements model, 2-report free limit, lifetime seat counter,
edge country detection"

---

## PHASE 1B — EXISTING USERS AND DATA

Changing the free limit from 1 to 2 and introducing gating affects
users and reports that already exist. Handle this explicitly.

**1B.1** Count the current state and paste it:
```bash
node --env-file=.dev.vars -e "
const { createClient } = require('@supabase/supabase-js');
const sb = createClient(process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY);
Promise.all([
  sb.from('profiles').select('plan', { count: 'exact', head: true }),
  sb.from('profiles').select('plan'),
  sb.from('reports').select('owner_id'),
]).then(([c, p, r]) => {
  const plans = {};
  for (const row of (p.data ?? [])) plans[row.plan ?? 'null'] =
    (plans[row.plan ?? 'null'] ?? 0) + 1;
  const perUser = {};
  for (const row of (r.data ?? [])) if (row.owner_id)
    perUser[row.owner_id] = (perUser[row.owner_id] ?? 0) + 1;
  const over = Object.values(perUser).filter(n => n > 2).length;
  console.log('profiles by plan:', plans);
  console.log('users with >2 reports:', over);
});
"
```

**1B.2 Decide and document the grandfathering rule.** A free user who
already has more than 2 reports must **not** lose access to them.
The limit governs *new* uploads only — it never hides or deletes
existing reports. Assert this.

**1B.3 A profile with a NULL plan** must be treated as `free`, not
crash. If any exist, backfill them to `'free'` in a one-off idempotent
script (`scripts/backfill-null-plans.ts`, dry-run by default) and add
a NOT NULL default at the DB level in the Phase 1 migration if it is
not already set.

**PHASE 1B TESTS:**

Positive: a free user with 5 existing reports can still view all 5;
a NULL plan resolves to free entitlements; the backfill sets NULL
plans to 'free' and is idempotent.

Negative: the free user with 5 reports **cannot upload a 6th**
(the limit governs new uploads); the backfill does not modify any
non-NULL plan; the backfill in dry-run mode writes nothing.

Edge: a user with exactly 2 reports is at the limit but retains full
access; a user with 0 reports and a NULL plan can upload.

Gate: 3-part standard. Commit: "fix: grandfather existing reports,
backfill NULL plans to free"

---

## PHASE 2 — UPLOAD GATE (report 3 for free users)

**2.1** In `app/api/reports/route.ts`, before creating a report row,
count the user's existing reports and check `canUploadReport`.

If the limit is reached, return **402 Payment Required** with a
structured body the UI can render:
```json
{ "error": "report_limit_reached", "limit": 2, "plan": "free" }
```
Never a 500. Never a silent failure.

**2.2** The upload page must check the limit **before** the user picks
a file — showing the upgrade prompt after they have selected and
uploaded a file is a poor experience. Fetch the count on page load and
render the gated state up front if they are at the limit.

**2.3** Copy for the gated state (S1–S8, no dark patterns):
> "You've analysed your 2 free reports. Upgrade to keep adding reports
> and tracking how your results change."
Then the plan cards. No guilt, no urgency, no health-risk framing.

**2.4 Anonymous/guest uploads** — read how guest reports currently work
(`owner_id IS NULL`). State in writing how the limit applies to a
signed-out user, and implement consistently. A guest who later signs up
must not lose their reports.

**PHASE 2 TESTS** (`tests/sessionB-upload-gate.test.ts`):

Positive: a free user with 0 reports can upload; with 1 report can
upload; a pro user with 50 reports can upload; the API returns 402 with
the structured body when the limit is reached.

Negative: a free user with 2 reports gets 402, **not** 500 and not a
successful upload; the 402 body contains `error`, `limit` and `plan`;
an unauthenticated request is not silently granted unlimited uploads;
the limit counts only that user's own reports (assert another user's
reports do not count toward it).

Edge: a user at exactly the limit who deletes a report can upload
again; a user whose plan changes from free to pro mid-session can
upload immediately without re-login; a report in `failed` status —
decide and document whether it counts toward the limit (recommend: it
does NOT count, since the user got no value) and assert the chosen
behaviour.

**PHASE 2 PLAYWRIGHT** at 390×844 AND 1280×800:
- Free fixture at the limit: `/upload` shows the gated state on load,
  the file picker is not the primary action, the upgrade prompt is
  visible
- Free fixture below the limit: `/upload` works normally
- Pro fixture: `/upload` works normally with no prompt
- Zero console errors, no horizontal scroll at 390px

Gate: 3-part standard + full regression. Commit:
"feat: free tier report limit enforced at upload with 402 and a calm
upgrade prompt"

---

## PHASE 3 — BLUR / UNLOCK COMPONENT AND THE GATING LINE

**3.1** Create `components/LockedSection.tsx` — the single component
used for every gated area. No bespoke blur implementations elsewhere.

Requirements:
- Renders children **blurred and non-interactive** when locked
  (`pointer-events: none`, `user-select: none`, `aria-hidden` on the
  blurred content so screen readers do not read gated text)
- Overlays a calm unlock panel: a short line of what this adds, and a
  button to `/pricing`
- **The blurred content must NOT be readable** — do not rely on CSS
  blur alone for anything sensitive. For gated *text*, render
  placeholder shapes rather than the real string, so the real content
  never reaches the DOM. (CSS blur is trivially removed with dev
  tools; if the real text is in the DOM it is not gated.)
- Never red. Never a countdown. Never fake scarcity.
- Accessible: the unlock button is keyboard reachable and labelled

**3.2 Apply the gating line exactly:**

| Surface | Free sees | Pro sees |
|---|---|---|
| Report values, units, ranges, flags | **Full** | Full |
| Critical / urgent-care message | **Full, always** | Full |
| Comparison table numbers + arrows | **Full** | Full |
| Trend summary ("what this pattern means") | Locked | Full |
| Comparison-derived doctor questions | Locked | Full |
| Doctor-visit PDF | Locked | Full |
| Results assistant | Locked | Full |
| Family profiles | Locked | Full (4) |
| Retest reminders | Locked | Full |

**3.3** Per-parameter doctor questions on the *results* page (the
ones generated from a single report) remain **free** — they are part
of the core promise. Only the *comparison-derived* cross-report
questions are gated. Read `lib/questions/generate.ts` and separate
the two cleanly.

**PHASE 3 TESTS** (`tests/sessionB-gating.test.ts`):

Positive: `LockedSection` renders the unlock panel when locked;
renders children normally when unlocked; a pro user sees the trend
summary; a free user sees the comparison numbers.

Negative — **these are the critical assertions**:
- A free user's **critical value and urgent-care message are NOT
  wrapped in LockedSection** (assert by rendering a report with a
  `critical_high` flag as a free user and confirming the message is
  present and unblurred)
- The gated text is **not present in the DOM** for a free user
  (assert the real trend-summary string does not appear in the
  rendered output — placeholder only)
- No report value, unit, range or flag is ever wrapped in
  LockedSection (assert across the results and comparison components)
- The unlock panel contains no urgency or health-risk language
  (assert against a banned-phrase list including "risk", "urgent",
  "hurry", "expires", "limited time")

Edge: a report with zero flagged values renders the gated sections
without error; a free user with 1 report sees the comparison view's
"need two reports" state, not a lock; an unlocked section for an admin
user behaves identically to pro.

**PHASE 3 PLAYWRIGHT** at 390×844 AND 1280×800, with **both** a free
and a pro fixture:
- Free: results page shows all values clearly; trend summary shows the
  unlock panel; the real gated text is absent from the page body
- Free with a critical value: the urgent message is visible and
  unblurred **above** any upgrade prompt
- Pro: no unlock panels anywhere
- The blurred region is not scrollable/selectable
- Zero console errors, no horizontal scroll at 390px

Gate: 3-part standard + full regression. Commit:
"feat: LockedSection and the free/pro gating line — data always
visible, interpretation gated, safety never gated"

---

## PHASE 4 — DOCTOR-VISIT SUMMARY PDF (the headline paid feature)

This is the artefact that makes the subscription concrete. Someone
carries it into a consultation. It must be genuinely useful on paper.

**4.1** Route: `app/api/reports/[id]/doctor-summary/route.ts`
- Auth required; owner-only (reuse existing RLS patterns)
- Entitlement check: `doctorVisitPdf` — 402 with the structured body
  if not entitled
- Generates HTML then renders to PDF via **Cloudflare Browser
  Rendering REST API** — port the pattern from BornClock's `_pdf.ts`:
  POST `https://api.cloudflare.com/client/v4/accounts/{CF_ACCOUNT_ID}/browser-rendering/pdf`,
  Bearer `BROWSER_RENDERING_TOKEN`, A4, `printBackground: true`,
  10-second timeout, and **verify the response starts with `%PDF-`**
  before returning it.
- **Improvement on BornClock:** if PDF rendering fails, do NOT silently
  return HTML with a 200. Return a clear error the UI can show
  ("We couldn't generate the PDF just now — please try again"), and
  log it loudly. Silent degradation hid a real bug in BornClock.

**4.2 The document — one page where possible, two maximum:**

Header: ReadMyReport, the report date (`report_date`, falling back to
upload date **clearly labelled as such**), lab name if known, and the
person's name if a family member is selected.

Section 1 — **Values needing discussion.** Only flagged parameters.
For each: name, value with unit, the lab's printed range, the flag in
words (not colour alone — this may be printed in greyscale), and the
one-line plain explanation.

Section 2 — **What has changed.** Only if a previous report exists.
Parameter, previous value, current value, direction. Exact numbers.
No percentages, no invented deltas.

Section 3 — **Questions to ask.** The grouped questions, ordered by
importance. This is the part the doctor actually engages with.

Section 4 — **All results.** A compact table of every parameter with
value, unit, range and status, so nothing is hidden from the doctor.

Footer: the standard medical disclaimer (S-6), the generation date,
and a line stating the ranges come from the user's own lab report.

**4.3 Print constraints — this must survive being printed:**
- Status is **colour + icon + word**, never colour alone (greyscale
  printers exist)
- System fonts only (Browser Rendering has no access to your webfonts)
- A4 with sensible margins
- Table headers repeat across pages (`<thead>` with
  `display: table-header-group`)
- No background-dependent legibility

**4.3b Metering and audit.** Record a `usage_events` row when a
doctor PDF is generated (kind `doctor_pdf`) so generation volume is
visible, and an `audit_log` entry for the action. Both must be written
exactly once per generation — a retry after a failed render must not
create a duplicate row. Assert idempotency.

**4.4 UI:** a "Download for your doctor" button on the results page
and on the comparison page. For free users the button is inside a
`LockedSection`. Also usable on mobile — the PDF downloads to the
device, and the on-screen version remains readable if they show the
phone to the doctor instead.

**PHASE 4 TESTS** (`tests/sessionB-doctor-pdf.test.ts`):

Positive: the HTML generator produces a document containing every
flagged parameter; contains the questions; contains the full results
table; contains the disclaimer; a pro user gets a PDF response with a
`%PDF-` header (mock Browser Rendering); the filename is sensible and
contains the report date.

Negative: a free user gets 402, not a PDF; another user's report
returns 403; a failed Browser Rendering call returns a clear error and
**does not** return HTML masquerading as a PDF; the PDF contains no
diagnosis language, no medication name and no dosage; status is never
communicated by colour alone (assert every status cell contains a word).

Edge: a report with zero flagged values produces a valid PDF with an
"all within range" section rather than an empty page; a report with 40
parameters paginates without losing rows (assert the row count in the
generated HTML equals the parameter count); a report with no previous
report omits Section 2 entirely rather than rendering an empty
section; a report with `report_date` null labels the date as the
upload date.

**PHASE 4 PLAYWRIGHT** at 390×844 AND 1280×800:
- Pro fixture: the download button is visible and clickable on both
  the results and comparison pages; clicking triggers a download
  (assert the download event, not the file contents)
- Free fixture: the button is inside a locked section
- Zero console errors, no horizontal scroll at 390px

Gate: 3-part standard + full regression. Commit:
"feat: doctor-visit summary PDF — flagged values, changes, questions,
full results, print-safe"

---

## PHASE 5 — REMAINING GATES

**5.1 Results assistant** — gate on `entitlements.assistant`. A free
user sees the assistant panel with a lock and a one-line description
of what it does. The existing `ai_chat` consent requirement still
applies **on top of** the entitlement — being paid does not bypass
consent.

**5.2 Family profiles** — gate on `entitlements.familyMembers`. A free
user sees the family page with a locked state explaining what it does.
**Critically: if a user previously added family members and is now on
free, their data must NOT be deleted or hidden destructively** — show
it read-only with an unlock prompt to add or edit. Losing someone's
data because they stopped paying is unacceptable.

Enforce the 4-member cap for pro: adding a 5th returns a clear message,
not a crash.

**5.3 Retest reminders** — gate on `entitlements.retestReminders`. The
settings toggle shows as locked for free users. **The reminder job must
skip free users entirely** — never send a paid-feature email to a free
user. Assert this in tests.

**5.4 Trend summary and comparison questions** — apply
`LockedSection` per the Phase 3 table.

**PHASE 5 TESTS** (`tests/sessionB-remaining-gates.test.ts`):

Positive: a pro user with `ai_chat` consent can use the assistant; a
pro user can add up to 4 family members; a pro user can enable retest
reminders.

Negative: a free user cannot invoke the assistant API (402, not a
model call — assert **no Gemini request is made**); a free user's
retest reminder is not queued (assert the job skips them); a pro user
**without** `ai_chat` consent still cannot use the assistant (consent
is not overridden by payment); adding a 5th family member on pro
returns a clear message and does not create the row.

Edge: a user who downgrades from pro to free **keeps** their existing
family members visible read-only (assert the rows still exist and
render); a user with exactly 4 family members can edit but not add;
the assistant lock does not break the results page layout.

**PHASE 5 PLAYWRIGHT** at both viewports with both fixtures:
- Free: assistant locked, family locked, reminders toggle locked
- Pro: all three usable
- A free user who previously had family members still sees them
- Zero console errors, no horizontal scroll at 390px

Gate: 3-part standard + full regression. Commit:
"feat: gate assistant, family and retest reminders; preserve existing
family data on downgrade"

---

## PHASE 6 — PRICING PAGE AND REGISTRATION

**6.0 CACHING WARNING — read before writing the pricing page.**
The pricing page varies by `cf-ipcountry`. If it is statically
prerendered or edge-cached without varying on that header, **one
visitor's country determines the prices every other visitor sees** —
an Indian user could be shown USD prices, or worse, a US user shown
INR prices and charged incorrectly later.

Handle this explicitly. Choose one and state which:
- Render the page statically with **both** currencies present and
  switch client-side based on a country value fetched from a small
  dynamic endpoint (preferred — keeps the page cacheable and SEO-
  indexable), or
- Mark the route dynamic so it is not cached (loses the SEO benefit
  of a prerendered marketing page — only choose this with a reason)

Whichever you choose, add a test asserting that two requests with
different `cf-ipcountry` values produce different displayed currencies.

**6.1 Pricing page** (`app/(marketing)/pricing/page.tsx` — currently
frozen; **unfrozen for this session only**). Read it fully first.

- Two plan cards plus the founding lifetime offer
- Currency from `cf-ipcountry` (INR for India, USD otherwise), with a
  visible manual toggle — the detected currency is a default, not a lock
- Annual shows the honest saving ("₹2,499 a year — save 30% versus
  monthly")
- Founding lifetime shows the **truthful** remaining count from
  `lifetime_seats`. If the count cannot be read, show the offer
  without a number rather than a made-up one. When `claimed >= cap`,
  show a calm sold-out state and hide the buy action.
- A clear free-vs-pro comparison table using the Phase 3 gating line
- **"Safety information is never behind a paywall"** stated plainly on
  this page — it is a genuine differentiator and it is true
- No checkout yet. Buttons link to a placeholder that Session A wires.

**6.2 Registration** — add **name** and **country**:
- Name: required, stored on the profile. It is PII — encrypt at the
  field level using the existing `lib/crypto/fields.ts`, and it must
  **never** reach the AI (the frozen allowlist already guarantees
  this — do not modify `pii-strip.ts`, just confirm name is not in
  the allowlist).
- Country: a select, pre-filled from `cf-ipcountry`, always
  overridable. Store the ISO code.
- No Google OAuth. Email and password only, as now.
- The consent screen flow is unchanged.

**6.3 Settings** — let the user change their name and country.

**PHASE 6 TESTS** (`tests/sessionB-pricing-registration.test.ts`):

Positive: an Indian request renders INR prices; a US request renders
USD; the manual toggle switches currency; the remaining-seats number
matches `lifetime_seats`; registration stores the name encrypted and
the country as an ISO code; settings can update both.

Negative: registration without a name is rejected with a clear message;
the name is stored encrypted, not plaintext (assert
`isEncrypted(stored)`); the name does not appear in any AI payload
(assert against the pii-strip output for a fixture user); the pricing
page shows no fabricated seat count when `lifetime_seats` is
unreadable; `claimed >= cap` hides the buy action.

Edge: `cf-ipcountry` absent renders USD and a working toggle; a name
containing non-ASCII characters (Devanagari, accents) stores and
renders correctly; a very long name does not break the profile UI at
390px; `claimed === cap - 1` shows "1 remaining" correctly.

**PHASE 6 PLAYWRIGHT** at 390×844 AND 1280×800:
- `/pricing` renders both plans and the lifetime offer
- The currency toggle works when clicked
- The comparison table is readable at 390px with no horizontal scroll
- `/signup` shows name and country fields; country is pre-filled
- Zero console errors
- `/pricing` is reachable by clicking from the nav

**PHASE 6 SEO REQUIREMENTS** (pricing is an indexed marketing page —
all 26 rules from PROJECT_CONTEXT apply):
- Exactly one `<h1>`; ≥3 `<h2>`, of which ≥2 are question-form
- Unique `<title>` ≤60 chars and meta description 120–155 chars
- Canonical absolute URL; OpenGraph tags present
- The free-vs-pro comparison uses a real `<table>` with `<th>`
- `FAQPage` JSON-LD if a FAQ block is present, and it must parse
- Reachable from the nav within two clicks (site-coverage 0 orphans)
- Regenerate `sitemap.ts` and `public/llms.txt`, then **restore the
  committed staging artefact** after `cf:build` per the established
  lesson so the production artefact is not accidentally committed

Gate: 3-part standard + `verify:seo` 100% (pricing is an indexed
marketing page — the SEO rules apply) + full regression. Commit:
"feat: pricing page with country-aware currency and truthful seat
count; name and country at registration"

---

## PHASE 7 — DOWNSTREAM SWEEP, FULL VERIFICATION, DEPLOY

**7.1** Work through every row of the Downstream Impact Inventory and
state the outcome of each in writing. Do not skip one because it
"probably still works".

**7.2** All gates green simultaneously:
```bash
npm run lint
npm run typecheck
npm test
npm run verify:pii        # 22/22 + canary — must not regress
npm run verify:content    # 0/0
npm run verify:seo        # 100%
npm run verify:rls        # 7/7
npm run test:e2e          # all specs, site-coverage 0 orphans
npm run build
```

**7.3 Regression matrix — every row must be green before deploy:**

| Area | Check | Result |
|---|---|---|
| Safety | Critical values visible to free users, unblurred | |
| Blur line | No value/unit/range/flag ever blurred | |
| DOM leak | Gated text absent from DOM for free users | |
| Upload gate | 402 at report 3, never 500 | |
| Doctor PDF | Generates, print-safe, gated correctly | |
| Assistant | Gated; consent still required for pro | |
| Family | Existing data preserved on downgrade | |
| Reminders | Free users never emailed | |
| Pricing | Correct currency, truthful seat count | |
| Registration | Name encrypted, never in AI payload | |
| Dark patterns | No urgency/scarcity/guilt copy | |
| Grandfathering | Existing free users keep all their reports | |
| Caching | Pricing varies correctly by country | |
| Metering | usage_events written once per PDF | |
| SEO | /pricing passes all 26 rules | |
| pii-strip | 22/22 + canary unchanged | |
| Frozen parity | flagging.ts copies byte-identical | |

**7.4** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**7.5 Live verification** — paste each result:
- Sign in as `himanshu1305@gmail.com` (plan `unlimited`): the assistant,
  family, reminders and the doctor PDF are all available with no locks
- Temporarily set a test account to `free` and confirm: locks appear,
  report values remain fully visible, the upload gate fires at 3
- `/pricing` renders correct currency and seat count
- All pages load under 1 second with no CPU errors

**7.6** Update `PROJECT_CONTEXT.md`:
- The entitlements model and that all gates read from
  `lib/entitlements.ts`
- The gating line: data always visible, interpretation gated, safety
  never gated
- Free tier is 2 reports **ever**, stored until deleted
- `cf-ipcountry` for country detection — no external geolocation service
- The doctor-visit PDF and its print constraints
- Session A will wire Razorpay and flip `profiles.plan`; the seam is
  that single field
- New lessons

**7.7** Write `SESSION_B_REPORT.md` with the regression matrix results
and the live verification evidence. Push to develop.
