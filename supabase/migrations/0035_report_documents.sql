-- 0035_report_documents.sql
-- Plain-language explanations of NON-lab medical documents (discharge summary,
-- prescription, radiology report). One row per report. The explanation is the
-- code-validated model output (plain-language text plus short quotes from the
-- document with recognised identifiers removed). The file itself is never stored.
--
-- Additive and idempotent. Independent of other pending migrations. Until it is
-- applied, the app and the Edge Function behave exactly as before (non-lab
-- documents are rejected with failure_stage = 'document_type').

create table if not exists public.report_documents (
  id          uuid primary key default gen_random_uuid(),
  report_id   uuid not null unique references public.reports (id) on delete cascade,
  doc_type    text not null
                check (doc_type in ('discharge_summary', 'prescription', 'radiology_report')),
  explanation jsonb not null,
  created_at  timestamptz not null default now()
);

-- Same RLS pattern as report_parameters (0005): owner-only via the parent report.
-- Anonymous reports are read server-side with the service role, after the same
-- access check as the results page.
alter table public.report_documents enable row level security;

drop policy if exists report_documents_owner on public.report_documents;
create policy report_documents_owner on public.report_documents
  for all using (public.owns_report(report_id))
  with check (public.owns_report(report_id));
