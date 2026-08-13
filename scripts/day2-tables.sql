-- day2-tables.sql — Phase 5 additions (migrations are frozen). Idempotent.

-- Soft-delete support for family members.
alter table public.family_members
  add column if not exists deleted_at timestamptz;

-- Billing waitlist (payments are not wired yet — Day 4).
create table if not exists public.waitlist (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references public.profiles (id) on delete set null,
  email      text not null,
  plan       text,
  created_at timestamptz not null default now(),
  unique (email, plan)
);

alter table public.waitlist enable row level security;

-- Anyone may add themselves to the waitlist; reads are service-role only.
drop policy if exists waitlist_insert_any on public.waitlist;
create policy waitlist_insert_any on public.waitlist
  for insert to anon, authenticated
  with check (true);
