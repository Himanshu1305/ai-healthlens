-- 0018_report_input_kind.sql (Camera session)
-- Records HOW a report was ingested: from a PDF (local text extraction, free) or
-- from a photograph (Gemini vision, which costs meaningfully more tokens). This
-- makes an image report DISTINGUISHABLE from a PDF report so its higher vision
-- cost can be attributed, WITHOUT writing a second usage_events row — the single
-- report_analysis usage row still links by report_id; attribution is via this
-- column.
--
-- Nullable: existing rows predate this column (treat NULL as the legacy PDF path).
-- Additive + idempotent.

alter table public.reports
  add column if not exists input_kind text
    check (input_kind in ('pdf', 'image'));
