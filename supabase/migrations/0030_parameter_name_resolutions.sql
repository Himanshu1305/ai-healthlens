-- 0030 — cache of AI name resolutions + working missing-parameter logging.
--
-- parameter_name_resolutions: one row per distinct printed test name (normalized),
-- holding the dictionary canonical_name the constrained resolver chose, or NULL
-- for "not in our dictionary". Each printed name costs one model call, ever.
create table if not exists public.parameter_name_resolutions (
  name_key       text primary key,
  raw_name       text not null,
  canonical_name text,
  created_at     timestamptz not null default now()
);
alter table public.parameter_name_resolutions enable row level security;
-- Service role only (the pipeline); no public policies.

-- missing_parameters existed but nothing ever wrote to it. This function upserts
-- and counts in one round trip.
create table if not exists public.missing_parameters (
  name       text primary key,
  count      integer not null default 0,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now()
);

create or replace function public.log_missing_parameters(p_names text[])
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.missing_parameters as m (name, count, first_seen, last_seen)
  select n, 1, now(), now()
  from (select distinct trim(x) as n from unnest(p_names) as x) s
  where n <> '' and length(n) <= 160
  on conflict (name) do update
    set count = m.count + 1, last_seen = now();
$$;
revoke all on function public.log_missing_parameters(text[]) from public, anon, authenticated;
