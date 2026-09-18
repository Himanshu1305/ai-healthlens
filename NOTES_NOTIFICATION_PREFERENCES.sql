-- NOTES_NOTIFICATION_PREFERENCES.sql — NIGHT6 Task 10.
-- MANUAL: run once in Supabase Studio (SQL editor). NOT auto-run by any script,
-- migration or deploy. The notification feature is dormant until this runs:
--   - Signup still succeeds (the preference write is a separate, non-fatal update).
--   - Settings shows the toggle at its default (ON) and a write no-ops.
--   - sendEducationalDigest() sends nothing while the column is missing.
--
-- Default true so all existing users are opted in.
-- Users can opt out from Settings.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS
  notification_email_educational boolean NOT NULL DEFAULT true;

-- Verify:
--   SELECT count(*) FILTER (WHERE notification_email_educational) AS opted_in,
--          count(*) FILTER (WHERE NOT notification_email_educational) AS opted_out
--   FROM public.profiles;
