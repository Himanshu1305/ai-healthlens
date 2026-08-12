-- 0004_dictionary.sql
-- Parameter dictionary: world-readable reference data, service-role-writable.
-- Never contains user data.

create table if not exists public.parameters (
  id              uuid primary key default gen_random_uuid(),
  canonical_name  text not null unique,
  display_name    text not null,
  display_name_hi text,
  category        text,
  canonical_unit  text,
  loinc_code      text,
  verified        boolean not null default false,
  created_at      timestamptz not null default now()
);

create table if not exists public.parameter_synonyms (
  id           uuid primary key default gen_random_uuid(),
  parameter_id uuid not null references public.parameters (id) on delete cascade,
  synonym      text not null,
  source_lab   text,
  unique (parameter_id, synonym, source_lab)
);

create index if not exists parameter_synonyms_synonym_idx
  on public.parameter_synonyms (lower(synonym));

create table if not exists public.unit_conversions (
  id           uuid primary key default gen_random_uuid(),
  parameter_id uuid not null references public.parameters (id) on delete cascade,
  from_unit    text not null,
  to_unit      text not null,
  factor       numeric not null,
  unique (parameter_id, from_unit, to_unit)
);

create table if not exists public.reference_ranges (
  id            uuid primary key default gen_random_uuid(),
  parameter_id  uuid not null references public.parameters (id) on delete cascade,
  source        text not null,
  sex           text check (sex in ('male', 'female', 'any')),
  age_min       int,
  age_max       int,
  low           numeric,
  high          numeric,
  unit          text,
  optimal_low   numeric,
  optimal_high  numeric,
  critical_low  numeric,
  critical_high numeric,
  citation      text,
  verified      boolean not null default false,
  version       text,
  created_at    timestamptz not null default now()
);

create index if not exists reference_ranges_parameter_idx
  on public.reference_ranges (parameter_id);

-- All dictionary tables: select-all, write-service-role (no write policies).
alter table public.parameters enable row level security;
alter table public.parameter_synonyms enable row level security;
alter table public.unit_conversions enable row level security;
alter table public.reference_ranges enable row level security;

create policy parameters_select_all on public.parameters
  for select using (true);
create policy parameter_synonyms_select_all on public.parameter_synonyms
  for select using (true);
create policy unit_conversions_select_all on public.unit_conversions
  for select using (true);
create policy reference_ranges_select_all on public.reference_ranges
  for select using (true);
