# ReadMyReport — Application-Level Upload Rate Limiting

## HOW TO USE
Read this file completely before doing anything. Execute phases 0–4
sequentially. Commit after every numbered milestone. Do not ask for
approval.

---

## WHY THIS SESSION EXISTS

A Cloudflare-level rate limiting rule already protects
`/api/reports` from unauthenticated IP-based abuse — 2 requests per
10 seconds per IP, deployed on the Free plan.

**That does not cover an authenticated user scripting uploads.** A
logged-in session making repeated legitimate-looking requests from a
single IP, or from rotating IPs with a valid session token, passes the
Cloudflare rule cleanly. Every upload — PDF or image — costs Gemini
tokens, and the image path (added in the camera session) costs
meaningfully more than PDF text extraction, which is free.

This session adds a per-user limit, independent of IP, as the second
layer.

---

## ⚠️ SEQUENCING

The founder is manually testing the camera upload feature right now.

```bash
cd ~/Development/ai-healthlens
git log --oneline -3 && git status
```
Working tree must be clean before starting. **If a session is
running, STOP.**

**This session must not touch:** `supabase/functions/process-report/`,
`components/UploadForm.tsx`, the vision extraction code, or anything
in `content/`. It touches exactly one thing — the request-handling
entry point of the upload API route — and the rate-limit check itself.

---

## GLOBAL RULES

**Read before write.** Read `PROJECT_CONTEXT.md` fully. Then read:
`app/api/reports/route.ts` fully, `lib/entitlements.ts`,
`lib/pricing.ts`, `supabase/migrations/` (list only, add new only),
`locales/en.json`.

**Commit after every numbered milestone.**

**Fix-and-retest protocol.** On any failure: read the actual error,
diagnose the real cause, fix, rerun. After five genuine attempts on
one failure, log it in `PROJECT_CONTEXT.md` Open items and continue.
Do not abandon a phase before five attempts, and do not spend more
than five on one failure. **Never delete a failing test. Never weaken
an assertion.**

**FROZEN:** `lib/pipeline/pii-strip.ts`, `scrub.ts`, `flagging.ts`.
`verify:pii` must stay 22/22 + canary.

**Plain-language standard S1–S8** for the rate-limit error message —
calm and actionable, never alarming, never framed as a punishment.

---

## PHASE 0 — PRE-FLIGHT

**0.1** Confirm sequencing. Paste `git log --oneline -3` and
`git status`.

**0.2** Perform every read. Baseline:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls
```
Record exact counts.

**0.3** Tag: `git tag pre-ratelimit && git push origin pre-ratelimit`

Commit: "ratelimit: pre-flight baseline".

---

## PHASE 1 — THE LIMIT

**1.1** New migration:
```sql
CREATE TABLE IF NOT EXISTS upload_attempts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  ip_hash     text,             -- for guest uploads; hashed, never raw
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS upload_attempts_user_time
  ON upload_attempts (user_id, created_at);
CREATE INDEX IF NOT EXISTS upload_attempts_ip_time
  ON upload_attempts (ip_hash, created_at);
```
RLS: no client access at all — service role only, this table exists
purely for rate-limit bookkeeping.

**Row expiry:** add a cleanup approach — either a scheduled delete of
rows older than 24 hours, or rely on the row count staying small
because uploads are inherently rare. State which and why.

**1.2** In `app/api/reports/route.ts`, before creating a report row:

- **Authenticated users:** query `upload_attempts` for rows with this
  `user_id` in the last 60 seconds. If count ≥ 3, return 429 with a
  structured body:
  ```json
  { "error": "rate_limited", "retryAfterSeconds": N }
  ```
- **Guest (unauthenticated) uploads:** same check keyed on a hashed
  IP rather than user_id — never store the raw IP (T-rule: minimise
  what is retained).
- On a permitted request, insert a row into `upload_attempts` before
  proceeding.

**Three per 60 seconds, not lower.** A real user can retry a failed
upload or upload two family members' reports in quick succession. The
limit exists to stop scripted abuse, not to frustrate normal use.

**1.3 This is separate from and additional to the 2-reports-ever free
tier limit.** A rate-limited request and a plan-limited request are
different failures with different messages — do not conflate the 402
(plan limit) and 429 (rate limit) paths.

**PHASE 1 TESTS** (`tests/ratelimit-upload.test.ts`):

Positive: a user's first 3 uploads within 60 seconds all succeed; a
4th within the window returns 429; after 60 seconds a new upload
succeeds again.

Negative — critical: a rate-limited request never reaches the Gemini
call (assert no vision/analysis call is made); the 429 response never
contains another user's data; a guest IP is stored hashed, never in
plaintext (assert against the stored value); the rate limit and the
free-tier 402 are distinct codes and distinct messages.

Edge: two different users uploading simultaneously do not rate-limit
each other; a user exactly at the boundary (3rd request at 59.9s) is
handled consistently; the cleanup approach does not delete rows that
are still within an active window; **two requests from the same user
arriving within milliseconds of each other (a double-click or a retry
race) do not both pass the check and both insert** — the count-then-
insert must be atomic enough that a race cannot let a 4th request
through. State how this is achieved (an atomic upsert with a count
constraint, a database function, or a serializable check) rather than
assuming a plain SELECT-then-INSERT is race-safe, since it is not.

**PHASE 1 PLAYWRIGHT** at 390×844 and 1280×800: 4 rapid uploads from
one fixture session show the 4th blocked with a calm message; zero
console errors; no horizontal scroll.

Gate: 3-part standard + `verify:rls` 7/7 + full vitest suite re-run
to confirm no regression in the existing upload-gate tests from
Session B. Commit: "feat: per-user and per-guest-IP upload rate
limiting, 3 per 60 seconds".

---

## PHASE 2 — THE USER-FACING MESSAGE

**2.1** Add to `locales/en.json`, S1–S8 compliant:
> "You're uploading quickly. Please wait a moment and try again."

No blame, no "abuse", no punitive tone — most people who hit this are
not attackers, they are retrying a failed upload.

**2.2** The upload page shows this calmly, with the retry time if
available, and does not lock the whole page — just the submit action.

**PHASE 2 TESTS:**

Positive: the message renders in place of a generic error; the
upload button becomes available again after the window passes.

Negative: the message does not use the words "abuse", "blocked",
"banned", or "violation" (assert against the banned-tone list).

Gate: 3-part standard. Commit: "content: calm rate-limit message".

---

## PHASE 3 — DOWNSTREAM CHECK

**3.1** Confirm the Cloudflare-level rule and this application-level
check do not conflict — a request blocked by Cloudflare never reaches
this code at all, which is correct and expected; state that this is
verified by reading the Cloudflare rule's scope, not by testing (it
cannot be tested from this environment).

**3.2** Confirm `usage_events` is not double-written when a request is
rate-limited before reaching the pipeline (it should not be written at
all for a blocked request — nothing happened yet).

Gate: 3-part standard. Commit: "ratelimit: downstream check".

---

## PHASE 4 — VERIFICATION AND DEPLOY

**4.1** All gates green:
```bash
npm run lint && npm run typecheck && npm test && \
npm run verify:pii && npm run verify:content && \
npm run verify:seo && npm run verify:rls && \
npm run test:e2e && npm run build
```

**4.2** Deploy:
```bash
NEXT_PUBLIC_PUBLISH_ENV=production npm run cf:build && npm run cf:deploy
```

**4.3** Live check:
```bash
curl -o /dev/null -sw "%{http_code}\n" https://readmyreport.com/upload
```
200, and confirm the page still loads normally.

**4.4** Update `PROJECT_CONTEXT.md` with the two-layer rate-limit
architecture (Cloudflare IP-level + application user-level) and the
distinction from the free-tier 402. Write `RATELIMIT_REPORT.md`. Push
to develop.

---

## ⛔ WHAT THIS SESSION MUST NOT DO

- Must not touch the upload form, camera code, or pipeline
- Must not store a raw (unhashed) IP address
- Must not conflate the rate limit with the free-tier plan limit
- Must not set the limit so tight that normal use is blocked
- Must not edit any frozen file
