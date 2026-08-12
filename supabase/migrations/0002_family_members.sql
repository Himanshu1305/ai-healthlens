-- 0002_family_members.sql
-- Family members: minimal identity. YEAR of birth only (never a full DOB).

create table if not exists public.family_members (
  id                        uuid primary key default gen_random_uuid(),
  owner_id                  uuid not null references public.profiles (id) on delete cascade,
  label                     text not null,
  year_of_birth             int
                              check (year_of_birth is null
                                     or year_of_birth between 1900 and 2100),
  sex                       text check (sex in ('male', 'female', 'other')),
  known_conditions          text[] not null default '{}',
  minor_consent_confirmed_at timestamptz,
  is_minor                  boolean not null default false, -- derived, see trigger
  created_at                timestamptz not null default now()
);

comment on column public.family_members.year_of_birth is
  'YEAR only — a full date of birth must never be stored here.';
comment on column public.family_members.is_minor is
  'Derived from year_of_birth on write (age < 18). Recomputed on each insert/update.';

-- Derive is_minor on write. now() is not immutable, so a stored generated
-- column is impossible; a trigger keeps it consistent at write time.
create or replace function public.set_family_member_is_minor()
returns trigger
language plpgsql
as $$
begin
  new.is_minor :=
    new.year_of_birth is not null
    and (extract(year from now())::int - new.year_of_birth) < 18;
  return new;
end;
$$;

drop trigger if exists set_is_minor on public.family_members;
create trigger set_is_minor
  before insert or update on public.family_members
  for each row execute function public.set_family_member_is_minor();

alter table public.family_members enable row level security;

create policy family_members_select_own on public.family_members
  for select using (auth.uid() = owner_id);

create policy family_members_insert_own on public.family_members
  for insert with check (auth.uid() = owner_id);

create policy family_members_update_own on public.family_members
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy family_members_delete_own on public.family_members
  for delete using (auth.uid() = owner_id);
