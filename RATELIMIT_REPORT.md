# RATELIMIT_REPORT.md — Application-Level Upload Rate Limiting

**Session date:** 2026-08-29 · **Branch:** `develop` · **Rollback tag:** `pre-ratelimit`
**Worker Version deployed:** `e22c2677` · **Migration:** `0022_upload_rate_limit.sql`

---

## Why this session existed

A Cloudflare rule already protects `/api/reports` from an unauthenticated IP
flood — 2 requests / 10s per IP, Free plan, dashboard-configured. That edge rule
**cannot see** a logged-in session that scripts uploads: one IP pacing under the
edge limit, or rotating IPs all carrying the same valid session token, passes it
cleanly. Every upload costs Gemini tokens (the image/vision path most of all),
so this session added a **second, application-level layer**: a per-**subject**
limit, independent of IP.

## The two-layer architecture

| Layer | Where | Key | Limit | Scope |
| ----- | ----- | --- | ----- | ----- |
| 1 — edge (pre-existing) | Cloudflare | per IP | 2 / 10s | `/api/reports` |
| 2 — application (this session) | `app/api/reports/route.ts` | per `user_id`, or per hashed guest IP | 3 / 60s | upload entry point |

They do not conflict: different layers, different keys. A request blocked by
Cloudflare never reaches the app code — correct and expected; the app check is a
strict **second** gate for what the edge rule can't see. 3/60s is deliberately
not lower — a real user retries a failed upload or uploads two family members'
reports in quick succession. This is verified by **reading the Cloudflare rule's
scope**, not by testing (the edge can't be exercised from this environment).

## Distinct from the free-tier 402

| | Rate limit (this session) | Free-tier plan limit (decision #78) |
| --- | --- | --- |
| Code | **429** | **402** |
| Body | `{error:'rate_limited', retryAfterSeconds}` | `{error:'report_limit_reached', limit, plan}` |
| Cause | too many uploads too fast | 2-reports-EVER cap reached |
| Message | "You're uploading quickly. Please wait a moment and try again." | "You've reached your free report limit." |

Never conflated — different checks, codes, bodies, and messages. The 429 carries
no user identity, sends a `Retry-After` header, and the message is calm and
non-punitive (most people who hit it are retrying, not attacking) and locks the
submit action, not the page.

## What was built

- **`supabase/migrations/0022_upload_rate_limit.sql`** — `upload_attempts`
  (RLS-on / zero policies → service-role only, like `webhook_events`; `ip_hash`
  never a raw IP) + the **atomic** `check_upload_rate_limit(uuid, text, int,
  int)`. A plain SELECT-then-INSERT is not race-safe; the function takes a
  transaction-scoped `pg_advisory_xact_lock` on the subject, prunes the subject's
  expired rows, counts the window, and inserts **only when permitted** — so a
  double-click / retry race cannot let a 4th request through. Self-pruning per
  subject keeps the table tiny (uploads are rare), so no scheduled sweep is
  needed; `prune_upload_attempts()` exists for an operator who wants one. Both
  functions have EXECUTE revoked from public/anon/authenticated, granted to
  service_role.
- **`lib/upload/rate-limit.ts`** — the thin caller: resolves the subject, extracts
  the client IP (`cf-connecting-ip` → `x-forwarded-for` first hop → `x-real-ip`),
  **salted-SHA-256** hashes a guest IP (never stores it raw), and calls the RPC.
  Fails **open** on an infrastructure RPC error (a DB that can't run the RPC can't
  create the report either → no pipeline cost) — logged.
- **`app/api/reports/route.ts`** — the check runs right after the service client
  is created, **before** the member/attestation and plan gates and **before any
  report row is created**, so a blocked request never triggers the pipeline (no
  Gemini call) and meters nothing.
- **`lib/upload/upload-error.ts`** + `locales/en.json` — the calm S1–S8 message
  and the pure response→message mapper (429→'rate', retry-aware).

## Downstream safety (Phase 3)

- **Cloudflare vs app:** verified by reading the rule scope (above).
- **`usage_events`:** the upload route contains zero `usage_events` references;
  metering happens only downstream of the report INSERT (the Edge Function
  pipeline). A 429 returns before the INSERT → no webhook → no pipeline → nothing
  metered; and the rate RPC inserts into `upload_attempts` only on the ALLOWED
  path, so a blocked request writes nothing at all. Locked in by
  `tests/ratelimit-downstream.test.ts`.

## Tests (33 new)

- `tests/ratelimit-upload.test.ts` (20) — **pure** (body / IP extraction / salted
  hashing / 429-vs-402 distinctness), **route** (mocked: blocked→429, no upload,
  no insert; allowed→201 keyed on user_id), and **live DB** (3-pass/4th-block,
  window reset, guest IP stored HASHED not plaintext, two subjects don't limit
  each other, 60s boundary, prune keeps in-window rows, and the **concurrency
  race** — 8 concurrent same-user calls → exactly 3 allowed).
- `tests/ratelimit-message.test.ts` (11) — mapping, retry-aware selection, copy
  present + calm + S1, distinct-from-plan-limit, banned-tone negatives.
- `tests/ratelimit-downstream.test.ts` (2) — source invariants (no `usage_events`
  in the route; the 429 gate precedes the report INSERT).

## Verification sweep

lint ✅ · tsc ✅ · vitest **2009 passed** (+3 pre-existing `batch2-phase1` live-DB
founder-id failures, lesson #35 — unrelated) · verify:pii 22/22+canary ✅ ·
verify:content 0/0 ✅ · verify:seo 200 ✅ · verify:rls **7/7** (unchanged) ·
test:e2e **390 passed / 1 skipped / 0 failed** · production cf:build ✅.

**Deployed** the Worker only (the Edge Function pipeline was untouched/frozen) —
Version `e22c2677`. **Live-verified:** `/upload` → 200 and renders normally,
homepage → 200 on readmyreport.com.

## Constraints honoured

- Touched only the upload API route + the rate-limit code + one additive
  migration + the message. **Did not touch** `supabase/functions/process-report/`,
  `components/UploadForm.tsx`, the vision extraction code, or anything in
  `content/`.
- No raw IP stored (salted hash only). Rate limit never conflated with the plan
  limit. Limit not set so tight it blocks normal use (3/60s). No frozen file
  edited. `verify:pii` stayed 22/22 + canary.

## Deferred (see PROJECT_CONTEXT Open items)

1. Wiring the specific calm message into the **frozen** `UploadForm.tsx` (a 429
   currently shows the calm generic upload error + retry) — a one-line branch
   when the freeze lifts; copy + mapper + tests already in place.
2. The Playwright "4 rapid uploads → 4th blocked" — depends on (1) and on
   authenticated uploads hitting the real pipeline (outside public-smoke e2e
   scope). The block is instead proven deterministically at the route + live-DB
   level.
