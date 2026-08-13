-- allow-admin-plan.sql — permit plan = 'admin' for the admin dictionary UI.
-- Migrations are frozen; this post-migration DDL widens the profiles plan CHECK
-- to include 'admin' (set manually via the service role / Studio). Idempotent.

alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles
  add constraint profiles_plan_check
  check (plan in ('free', 'pro', 'unlimited', 'admin'));
