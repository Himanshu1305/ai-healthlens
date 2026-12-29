-- 0034_report_input_kind_manual.sql — allow hand-entered reports (/enter-results).
--
-- Widens the reports.input_kind check from 0018 to include 'manual'. No data is
-- changed; existing 'pdf' / 'image' / null rows stay valid. Apply BEFORE the code
-- that writes 'manual' goes live: until then POST /api/reports/manual answers 503
-- "not available yet" and writes nothing.
alter table public.reports
  drop constraint if exists reports_input_kind_check;

alter table public.reports
  add constraint reports_input_kind_check
  check (input_kind in ('pdf', 'image', 'manual'));
