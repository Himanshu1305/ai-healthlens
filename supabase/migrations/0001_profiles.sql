-- 0001_profiles.sql
-- Profiles: 1:1 with auth.users. Root of the user-data cascade — deleting an
-- auth user cascades to profiles, and every user-data table cascades from here,
-- enabling one-statement erasure.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  display_name    text,
  country_code    text,
  plan            text not null default 'free'
                    check (plan in ('free', 'pro', 'unlimited')),
  plan_period_end timestamptz,
  language        text not null default 'en',
  created_at      timestamptz not null default now()
);

comment on column public.profiles.plan is
  'Managed by the billing service (service role) only — see guard_premium_columns.';

-- Auto-create a profile row when a new auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Guard: non-service-role writes to plan / plan_period_end raise. PostgREST
-- issues `set role` per request, so current_user reliably distinguishes callers
-- (service_role vs authenticated vs anon); privileged DB roles may still write.
--
-- MUST be SECURITY INVOKER (the default): under SECURITY DEFINER, current_user
-- resolves to the function owner (postgres) and the allowlist check would always
-- pass, silently disabling the guard.
create or replace function public.guard_premium_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.plan is distinct from old.plan
      or new.plan_period_end is distinct from old.plan_period_end) then
    if current_user not in ('service_role', 'supabase_admin', 'postgres') then
      raise exception
        'plan / plan_period_end are managed by the billing service only';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_premium_columns on public.profiles;
create trigger guard_premium_columns
  before update on public.profiles
  for each row execute function public.guard_premium_columns();

-- RLS: default-deny, owner-only.
alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles
  for select using (auth.uid() = id);

create policy profiles_insert_own on public.profiles
  for insert with check (auth.uid() = id);

create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
-- (no delete policy: deletion flows through auth.users cascade / deletion_requests)
