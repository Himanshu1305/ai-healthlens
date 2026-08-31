-- fixes4-newsletter-default-on.sql — post-migration (migrations are frozen).
--
-- Finding G / S4: the newsletter is a PREFERENCE, not health-data consent, so it
-- MAY default on (unlike the three privacy consents, which stay affirmative — S3).
-- The founder asked for the newsletter toggle to be enabled by default. Reminders
-- already default true (scripts/default-reminders-on.sql); this does the same for
-- the newsletter.
--
-- ONLY the column default is flipped, which affects NEW rows only. There is NO
-- backfill UPDATE: an existing user's stored choice must never be silently
-- overwritten by a changed default (FIXES4 4.3). (An explicit false and the old
-- default false are indistinguishable, so backfilling would risk overwriting a
-- real opt-out — we do not.)
--
-- The profiles trigger inserts (id, display_name) only, so this default applies
-- to every new signup. Apply with: tsx scripts/apply-sql.ts scripts/fixes4-newsletter-default-on.sql

alter table public.profiles alter column newsletter set default true;
