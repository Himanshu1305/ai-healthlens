# INFRA1_REPORT — Gemini Failover · Assistant Grounding · Admin Dashboard

Session date: 2026-08-29. Branch: `develop`. Rollback tag: `pre-infra1`.

Three independent infrastructure gaps, none touching content, the upload
pipeline, or payments. Executed Phases 0–5 sequentially; committed after each.

---

## What shipped

### Phase 1 — Gemini failover (transport failure only)

- `lib/ai/router.ts` selects a model **tier** (flash/pro/openai); the API **key**
  was chosen in `lib/ai/providers/gemini.ts`, which only ever read
  `GEMINI_API_KEY`. Now every Gemini call — analysis, vision, assistant, plain —
  tries the primary key and, on a **transport failure**, retries **once** on
  `GEMINI_API_KEY_FALLBACK` (a separate GCP project + billing).
- **Transport vs validation distinction** (`isTransportFailure`): a
  quota/auth(401·403)/5xx/timeout/network error is a transport failure → fail
  over (a different key can fix it). A 400/validation problem is **not** — a
  second key would fail identically, so retrying would only mask a real bug and
  double the cost. Content/validation failures never reach this layer (the model
  responded), so failover is impossible for them by construction.
- `callWithKeyFailover`: primary → **at most one** fallback attempt, in order,
  never indefinitely. If **both** keys fail, the fallback error propagates into
  the **existing** `failed('analysis')` path — no new failure path.
- `readEnv()` reads `process.env` then `Deno.env`, so `GEMINI_API_KEY_FALLBACK`
  resolves inside the Edge Function **without** editing the `process-report/` env
  bridge (the founder is manually testing camera code there in parallel — left
  untouched).
- **Which key served each request** is recorded: `gemini_key_used`
  (`'primary'|'fallback'`) threads `analyzeReport` meta → `store.ts` → new
  `analyses` column (migration **0020**). Older rows are NULL → treated as
  primary.
- **Failover logs** carry the `[gemini][FAILOVER]` prefix (grep in `wrangler
  tail` / Supabase function logs).

### Phase 2 — Results assistant grounding

- The three intents (`explain_simpler` / `trend_question` / `doctor_questions`)
  are unchanged; everything else still routes to the scripted `REFUSAL_MESSAGE`
  with **no model call**.
- Gap fixed at the **validator** (the real cause), not by trusting the prompt:
  `explain_simpler` now passes `allowedNumbers` (value + range + digits in the
  name/unit/stored explanation) **and** the computed `flag` to
  `validateAssistantOutput`. So the assistant cannot:
  - **contradict** the computed flag — `contradictsFlag()`: a `high` flag may not
    be re-described as low/normal, a `low` not high/normal, a `normal` not
    high/low, and an **unparsed (uncomparable)** value not high/low/normal at all.
    Verdicts are anchored to a copula / "above|below … range", so a plain range
    statement is not mistaken for a verdict;
  - **name a value** not present in the report → rejected as an invented number;
  - **diagnose / medicate / dose** → the classifier refuses (no model call);
  - **answer about an off-report parameter** → refusal, not an invented answer.
- On a violation: one retry, then the **deterministic grounded fallback** (never
  fails open). `fallbackExplain` states an unparsed value as **uncomparable**
  (never guessed) and keeps a **critical** flag's prompt-to-doctor urgency
  (never softened).
- Refusal path unchanged + calm (S1–S8), asserted.

### Phase 3 — Gated admin route

- New `app/admin/page.tsx`, gated **server-side** on `profiles.plan` (read fresh
  per request) via the pure `lib/admin/access.ts` (`adminGate`/`canAccessAdmin`).
  Only `plan='admin'`; free/pro/unlimited/null fail closed.
- The gate **redirects** (non-admin → `/dashboard`, unauth → `/login`) rather
  than showing a 403 view — the business-sensitive admin area is never revealed
  to a non-admin. `AdminLayout` updated to redirect; the one existing e2e
  assertion updated to match the new gate (not weakened).
- **Site-coverage exclusion (Phase 3.2):** the admin route is intentionally NOT
  in the sitemap, and `site-coverage` enumerates ONLY sitemap routes — so it can
  never be flagged as an orphan. `robots.ts` additionally disallows `/admin/`.
- **Founder decision (Phase 3.2/3 positive):** the founder account stays
  `unlimited`, **NOT** `admin`. `admin` == unlimited entitlements **plus** the
  business dashboard (a strictly higher privilege), granted deliberately in
  Studio — never auto-assigned. To view metrics the founder flips a dedicated
  account (or their own) to `plan='admin'`.

### Phase 4 — Admin business metrics

Four cards, **aggregate numbers only** — no individual name, email, or report
value ever reaches the page (a business dashboard, not a data browser).

| Card | Metrics | Query approach |
|---|---|---|
| **Users** | Total signups; new in 7/30d; Free/Pro/Unlimited/Admin; by country | HEAD exact-counts (bounded) + `admin_country_breakdown()` group-by (null → "Unknown" bucket → **sums to total**) |
| **Reports** | Total; Complete/Failed/Still-processing; new in 7/30d; PDF/Photo/Unknown | HEAD counts; processing = total − complete − failed; unknownKind = total − pdf − image |
| **Conversion & revenue** | Free users at the 2-report limit; conversion rate (paid ÷ total); paid users; active subscriptions; founding seats claimed/cap; revenue this month by currency | `admin_free_users_at_limit()` (join+having); pure rate math; HEAD count `subscription_status='active'`; `lifetime_seats` row; `admin_revenue_this_month()` (sum per currency, minor units) |
| **Content signal** | Top 10 parameters by occurrence across all real reports | `admin_top_parameters(10)` — group-by counting canonical display name or raw printed name (unmatched handled), ordered desc |

- `lib/admin/metrics.ts` is **pure** (labels, ordering, conversion math,
  zero-states, the country→total invariant). `lib/admin/queries.ts` is the
  server-only data layer (service role; selects **no** identity column).
- Migration **0021** adds the four `SECURITY INVOKER` aggregate functions;
  `EXECUTE` **revoked** from public/anon/authenticated and **granted** to
  `service_role` only — a signed-in user can never call them (no RLS bypass).
- Design system honoured: paper/ink/botanical-green, Fraunces headings,
  responsive grid, **no red** (no critical values), mobile-first, no h-scroll at
  390px. Plain-language labels (S1–S8).

---

## Regression matrix

| Gate | Baseline (Phase 0) | Final (Phase 5) |
|---|---|---|
| `lint` | clean | clean |
| `typecheck` | clean | clean |
| `vitest` | 1923 pass / 3 pre-existing live-DB fail | 1976 pass / 3 pre-existing live-DB fail |
| `verify:pii` | 22/22 + canary | 22/22 + canary |
| `verify:content` | 0/0 | 0/0 |
| `verify:seo` | 200 PASS | 200 PASS |
| `verify:rls` | 7/7 | 7/7 |
| `test:e2e` | (baseline not re-run) | see Phase 5 (0 orphans; admin excluded) |
| `build` | — | success (`/admin` dynamic) |

New tests: `infra1-failover` (14), `infra1-assistant-grounding` (18),
`infra1-admin-access` (15), `infra1-admin-metrics` (13); Playwright
`infra1-admin-dashboard.spec.ts` (admin/non-admin × 390 + 1280, unauth, demote
edge). The 3 failing tests are the documented pre-existing live-DB assertions in
`tests/batch2-phase1.test.ts` (lesson #35 — the fresh paid project has 0
profiles), unrelated to this session.

---

## Admin dashboard — final layout (screenshot-equivalent)

```
Business dashboard
Aggregate numbers only — no individual names, emails or report contents.

┌───────────────────────────────┐  ┌───────────────────────────────┐
│ Users                         │  │ Reports                       │
│  Total signups            N   │  │  Total processed          N   │
│  New in the last 7 days   N   │  │  New in the last 7 days   N   │
│  New in the last 30 days  N   │  │  New in the last 30 days  N   │
│  BY PLAN                       │  │  BY STATUS                     │
│   Free / Pro / Unlimited/Admin │  │   Complete / Failed / …proc.   │
│  BY COUNTRY                     │  │  BY UPLOAD TYPE                │
│   IN 5 · US 3 · Unknown 2 …    │  │   PDF / Photo / Unknown        │
└───────────────────────────────┘  └───────────────────────────────┘
┌───────────────────────────────┐  ┌───────────────────────────────┐
│ Conversion and revenue        │  │ Content signal                │
│  Free users at limit      N   │  │  MOST COMMON PARAMETERS        │
│  Conversion rate         X %  │  │   1. Hemoglobin           N    │
│  Paid users               N   │  │   2. Glucose              N    │
│  Active subscriptions     N   │  │   … top 10 …                   │
│  Founding seats   12 of 100   │  │                               │
│  REVENUE THIS MONTH            │  │                               │
│   INR ₹…   ·   USD $…          │  │                               │
└───────────────────────────────┘  └───────────────────────────────┘
```

Two columns at ≥768px; single column (stacked) at 390px, no horizontal scroll.

---

## Open items / operational notes

1. **Set the fallback secret to actually enable failover.** The code no-ops
   safely when `GEMINI_API_KEY_FALLBACK` is absent (safe default). To enable it
   in production it must be set as a **Worker** secret AND — because the pipeline
   runs in the Edge Function — an **Edge Function** secret:
   `supabase secrets set GEMINI_API_KEY_FALLBACK=… --project-ref ayoqespnnkoqkxdahihv`.
2. **Noticing a sustained double-failure (manual monitoring until Sentry, Phase
   1.6).** No alerting infra was built (Sentry deferred). To notice a real outage
   rather than one bad request: grep function/`wrangler tail` logs for
   `[gemini][FAILOVER]`; a burst of "BOTH keys failed" lines, OR reports stuck at
   `status='failed'` with `failure_stage='analysis'`, OR a spike in
   `select gemini_key_used, count(*) from analyses where created_at > now() -
   interval '1 hour' group by 1` toward `fallback` — all indicate the fallback
   key is failing too.
3. **GAP (Phase 2.5) — the assistant does NOT meter `usage_events`.**
   `app/api/assistant/route.ts` inserts `{ event_type:'ai_chat', metadata }`, but
   `usage_events` has no `event_type`/`metadata` columns, its `kind` CHECK
   excludes `'ai_chat'`, and `period_month` is `NOT NULL` — the insert fails and
   is swallowed by its `try/catch`. Recorded, not fixed (out of scope). A future
   session should either widen the `kind` CHECK to add `'ai_chat'` and insert
   `{ user_id, kind:'ai_chat', period_month }`, or drop the metering call.
4. **Migrations 0020 + 0021 applied to the live paid project**
   (`ayoqespnnkoqkxdahihv`) via `apply-sql.ts` — additive, idempotent, verified
   (column present; four RPCs present and returning).
