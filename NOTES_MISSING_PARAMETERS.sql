-- NIGHT1 Task 4 — missing-parameter frequency logging.
-- DDL for MANUAL execution in Supabase Studio (this project never runs migrations
-- from code). Apply once, then logMissingParameter() in lib/parameters/missing-log.ts
-- begins recording content gaps.
--
-- PRIVACY: this table stores ONLY an anonymized parameter name, an occurrence
-- count, and timestamps. NO patient values, NO report/user ids, NO lab names, NO
-- PII of any kind. Do not add value/owner/report columns to it.

create table if not exists public.missing_parameters (
  name        text primary key,         -- canonical-or-raw parameter name only
  count       integer not null default 0,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now()
);

-- Upsert-and-increment, called by logMissingParameter() via supabase.rpc(...).
create or replace function public.increment_missing_parameter(p_name text)
returns void
language sql
as $$
  insert into public.missing_parameters (name, count, first_seen, last_seen)
  values (p_name, 1, now(), now())
  on conflict (name) do update
    set count = public.missing_parameters.count + 1,
        last_seen = now();
$$;

-- RLS: no anon/auth read or write — this is server-side telemetry only. The RPC
-- runs with the service role used by the extraction pipeline.
alter table public.missing_parameters enable row level security;
-- (No policies added on purpose → only the service role key can read/write.)

-- Ranked content-gap report (run manually when reviewing gaps):
--   select name, count, last_seen from public.missing_parameters order by count desc limit 50;
