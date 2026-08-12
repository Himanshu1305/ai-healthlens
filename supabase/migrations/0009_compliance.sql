-- 0009_compliance.sql
-- Compliance: append-only audit_log + deletion_requests.
--
-- audit_log is INSERT-only for EVERY role: an INSERT policy for all, no update
-- or delete policies at all, and a hard trigger that rejects UPDATE/DELETE even
-- for the service role (true immutability). user_id is a bare uuid (NO FK) so
-- the log survives profile erasure and is never touched by the profiles cascade
-- (which would otherwise collide with the no-mutate trigger).

create table if not exists public.audit_log (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid,               -- intentionally NOT a foreign key (see header)
  action     text not null,
  table_name text,
  target_id  uuid,
  metadata   jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_user_idx on public.audit_log (user_id);

create or replace function public.audit_log_no_mutate()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_log is append-only (% not permitted)', tg_op;
end;
$$;

drop trigger if exists audit_log_immutable on public.audit_log;
create trigger audit_log_immutable
  before update or delete on public.audit_log
  for each row execute function public.audit_log_no_mutate();

alter table public.audit_log enable row level security;

-- Every role may INSERT; users may read their own rows. No UPDATE/DELETE policy.
create policy audit_log_insert_all on public.audit_log
  for insert with check (true);

create policy audit_log_select_own on public.audit_log
  for select using (auth.uid() = user_id);

-- deletion_requests: user-initiated erasure requests. Cascades from profiles.
create table if not exists public.deletion_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  status       text not null default 'pending'
                 check (status in ('pending', 'processing', 'completed', 'cancelled')),
  reason       text,
  requested_at timestamptz not null default now(),
  processed_at timestamptz
);

create index if not exists deletion_requests_user_idx
  on public.deletion_requests (user_id);

alter table public.deletion_requests enable row level security;

create policy deletion_requests_select_own on public.deletion_requests
  for select using (auth.uid() = user_id);

create policy deletion_requests_insert_own on public.deletion_requests
  for insert with check (auth.uid() = user_id);
