-- create-profiles-trigger.sql
-- Auto-create a profiles row whenever a new auth.users row is created.
-- Idempotent (CREATE OR REPLACE + DROP TRIGGER IF EXISTS). This reinforces the
-- Night-1 migration trigger and is safe to re-run. The consent page relies on
-- the presence/absence of a profiles row to distinguish new vs returning users.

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
