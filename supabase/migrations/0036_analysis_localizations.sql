-- 0036_analysis_localizations.sql
-- A report's explanation written in the reader's language (checked English stays
-- the source in `analyses`). Additive + idempotent: touches no existing table.
-- The app works without it (readers simply keep the English page).

create table if not exists public.analysis_localizations (
  id              uuid primary key default gen_random_uuid(),
  analysis_id     uuid not null references public.analyses (id) on delete cascade,
  language        text not null
                    check (language in ('hi','bn','te','ta','kn','ml','es','pt','ar')),
  output          jsonb not null,
  model           text,
  fallback_fields int not null default 0,
  created_at      timestamptz not null default now(),
  unique (analysis_id, language)
);

alter table public.analysis_localizations enable row level security;

-- Readable by exactly whoever may read the parent analysis (same owns_report
-- predicate as analyses_owner). No insert/update/delete policy: only the
-- service role writes.
drop policy if exists analysis_localizations_select on public.analysis_localizations;
create policy analysis_localizations_select on public.analysis_localizations
  for select using (
    exists (
      select 1 from public.analyses a
      where a.id = analysis_id and public.owns_report(a.report_id)
    )
  );

-- One generation in flight per (analysis, language). A row is removed on success;
-- failed_at holds back an immediate (paid) retry after a failure.
create table if not exists public.analysis_localization_jobs (
  analysis_id uuid not null references public.analyses (id) on delete cascade,
  language    text not null
                check (language in ('hi','bn','te','ta','kn','ml','es','pt','ar')),
  started_at  timestamptz not null default now(),
  failed_at   timestamptz,
  primary key (analysis_id, language)
);

-- No client access at all: RLS on, zero policies → service role only.
alter table public.analysis_localization_jobs enable row level security;
