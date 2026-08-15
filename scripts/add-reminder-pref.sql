-- add-reminder-pref.sql — post-migration (migrations are frozen).
-- Adds the opt-in retest-reminder preference used by the settings toggle.
-- Apply with: tsx scripts/apply-sql.ts scripts/add-reminder-pref.sql
alter table public.profiles
  add column if not exists retest_reminders boolean not null default false;
