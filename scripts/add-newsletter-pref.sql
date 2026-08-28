-- add-newsletter-pref.sql — post-migration (migrations are frozen).
-- Adds the opt-in newsletter preference surfaced on the profile page.
-- Consent, not a setting: NOT NULL DEFAULT false (never pre-ticked / opt-out).
-- Apply with: tsx scripts/apply-sql.ts scripts/add-newsletter-pref.sql
alter table public.profiles
  add column if not exists newsletter boolean not null default false;
