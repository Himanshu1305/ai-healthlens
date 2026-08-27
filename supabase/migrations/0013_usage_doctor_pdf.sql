-- 0013_usage_doctor_pdf.sql (Session B, Phase 4)
-- Meter doctor-visit PDF generation via usage_events. Widen the kind CHECK to
-- add 'doctor_pdf', and add an idempotency guard so a retry never duplicates a
-- row for the same report in the same month.

alter table public.usage_events drop constraint if exists usage_events_kind_check;
alter table public.usage_events add constraint usage_events_kind_check
  check (kind in ('report_analysis', 'chat_message', 'doctor_pdf'));

-- Idempotency: at most one doctor_pdf usage row per (user, report, month). A
-- second successful generation of the same report in the same month is a no-op
-- (ON CONFLICT DO NOTHING), and a retry after a failed render — which writes
-- nothing — never duplicates.
create unique index if not exists usage_events_doctor_pdf_unique
  on public.usage_events (user_id, report_id, period_month)
  where kind = 'doctor_pdf';
