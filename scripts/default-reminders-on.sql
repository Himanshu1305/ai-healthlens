-- default-reminders-on.sql — post-migration (migrations are frozen).
-- Finding 13: retest reminders must be ON by default for entitled users (the
-- founder's instruction). The assistant is the deliberate EXCEPTION (opt-in,
-- Gemini data) and is NOT touched here.
--
-- Two parts:
--   1. New users default ON (the column default flips false → true). Reminders
--      still only FIRE with email consent + a paid entitlement, so a stored
--      `true` for a free user is inert until they upgrade — which is exactly the
--      founder's "the moment a person becomes Pro these fields get enabled".
--   2. A one-time backfill flips currently-entitled users from the old default
--      false → true. Scoped to entitled plans; only flips false (never an
--      explicit choice already stored as a different value than the old default).
--
-- Apply with: tsx scripts/apply-sql.ts scripts/default-reminders-on.sql
alter table public.profiles alter column retest_reminders set default true;

update public.profiles
   set retest_reminders = true
 where plan in ('pro', 'unlimited', 'admin')
   and retest_reminders = false;
