-- 0020_gemini_key_used.sql (infra1 — Gemini failover)
-- Record which Gemini API key served each analysis, so a founder can see from
-- the database whether the primary→fallback failover is firing.
--   'primary'  — the primary GEMINI_API_KEY served the request (normal).
--   'fallback' — the primary hit a TRANSPORT failure (quota/auth/5xx/timeout)
--                and the request succeeded on GEMINI_API_KEY_FALLBACK.
-- Additive + idempotent (a new nullable column) — harmless if unused. Older
-- analyses have NULL (predate failover); the app treats NULL as 'primary'.
--
-- To notice a SUSTAINED double-failure (a real outage, not one bad request)
-- without alerting infra (Sentry deferred): count fallback usage over a window —
--   select gemini_key_used, count(*) from public.analyses
--   where created_at > now() - interval '1 hour' group by 1;
-- a spike in 'fallback', or reports stuck at status='failed' with
-- failure_stage='analysis', both indicate the fallback key may also be failing.
-- The log signal is the '[gemini][FAILOVER]' prefix in the function logs.

alter table public.analyses
  add column if not exists gemini_key_used text
    check (gemini_key_used in ('primary', 'fallback'));
