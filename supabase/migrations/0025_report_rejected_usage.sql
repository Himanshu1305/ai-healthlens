-- 0025_report_rejected_usage.sql
-- Document gate (MULTIPAGE Part A, Phase 4.4): record a rejected upload — a
-- document that is not a blood/urine lab report — as a distinct, PII-FREE
-- usage_event for founder visibility. It carries no name, no value, no health
-- data: only { user_id?, kind, report_id, period_month }.
--
-- This NEVER counts toward the free-tier limit: the upload gate counts the
-- reports table (status <> 'failed'), never usage_events, and a rejected report
-- is failed('document_type'). Widen the kind CHECK to admit 'report_rejected'.
alter table public.usage_events drop constraint if exists usage_events_kind_check;
alter table public.usage_events add constraint usage_events_kind_check
  check (kind in ('report_analysis','chat_message','doctor_pdf','subscription','lifetime','report_rejected'));
