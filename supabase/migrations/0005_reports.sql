-- 0005_reports.sql
-- Reports and their derived rows. CHECK constraints mirror lib/types.ts exactly
-- (ReportStatus, Flag, report_type) — keep them in sync; extend, never rename.

create table if not exists public.reports (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid references public.profiles (id) on delete cascade, -- null = session mode
  member_id     uuid references public.family_members (id) on delete set null,
  report_type   text not null
                  check (report_type in ('blood', 'urine', 'ecg_text', 'radiology_text')),
  report_date   date,
  lab_name_hash text,
  status        text not null default 'queued'
                  check (status in ('queued', 'ocr', 'extracting',
                         'analyzing', 'complete', 'failed')),
  failure_stage text,
  model_used    text,
  tokens_in     int,
  tokens_out    int,
  cost_usd      numeric,
  created_at    timestamptz not null default now()
);

create index if not exists reports_owner_idx on public.reports (owner_id);

create table if not exists public.report_parameters (
  id                    uuid primary key default gen_random_uuid(),
  report_id             uuid not null references public.reports (id) on delete cascade,
  parameter_id          uuid references public.parameters (id) on delete set null,
  raw_name              text,
  raw_value             text,
  value                 numeric,
  unit                  text,
  canonical_value       numeric,
  ref_low               numeric,
  ref_high              numeric,
  ref_source            text,
  flag                  text
                          check (flag in ('low', 'high', 'borderline_low',
                                 'borderline_high', 'normal', 'unparsed',
                                 'critical_low', 'critical_high')),
  extraction_confidence numeric,
  source_location       text,
  quality_flags         text[] not null default '{}',
  created_at            timestamptz not null default now()
);

create index if not exists report_parameters_report_idx
  on public.report_parameters (report_id);

create table if not exists public.analyses (
  id             uuid primary key default gen_random_uuid(),
  report_id      uuid not null references public.reports (id) on delete cascade,
  output         jsonb not null,
  language       text not null default 'en' check (language in ('en', 'hi')),
  model          text,
  prompt_version text,
  created_at     timestamptz not null default now()
);

create index if not exists analyses_report_idx on public.analyses (report_id);

-- OCR snapshots: encrypted raw text kept for a bounded reproducibility window.
create table if not exists public.ocr_snapshots (
  id             uuid primary key default gen_random_uuid(),
  report_id      uuid not null references public.reports (id) on delete cascade,
  encrypted_text bytea not null,
  key_version    int not null default 1,
  created_at     timestamptz not null default now(),
  purge_after    timestamptz not null default (now() + interval '30 days')
);

create index if not exists ocr_snapshots_purge_idx
  on public.ocr_snapshots (purge_after);

-- RLS: owner-only. Children are gated by ownership of the parent report.
alter table public.reports enable row level security;
alter table public.report_parameters enable row level security;
alter table public.analyses enable row level security;
alter table public.ocr_snapshots enable row level security;

create policy reports_select_own on public.reports
  for select using (auth.uid() = owner_id);
create policy reports_insert_own on public.reports
  for insert with check (auth.uid() = owner_id);
create policy reports_update_own on public.reports
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy reports_delete_own on public.reports
  for delete using (auth.uid() = owner_id);

-- Helper predicate: does the current user own the parent report?
create or replace function public.owns_report(rid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.reports r
    where r.id = rid and r.owner_id = auth.uid()
  );
$$;

create policy report_parameters_owner on public.report_parameters
  for all using (public.owns_report(report_id))
  with check (public.owns_report(report_id));

create policy analyses_owner on public.analyses
  for all using (public.owns_report(report_id))
  with check (public.owns_report(report_id));

create policy ocr_snapshots_owner on public.ocr_snapshots
  for all using (public.owns_report(report_id))
  with check (public.owns_report(report_id));
