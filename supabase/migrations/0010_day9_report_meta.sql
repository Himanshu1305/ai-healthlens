-- 0010_day9_report_meta.sql (Day 9)
-- Adds report-derived metadata to `reports`, extracted locally in the new
-- Supabase Edge Function pipeline (NOT by the AI):
--   report_date   — the sample-drawn/collection date parsed from the report.
--                   Distinct from created_at (upload time). Nullable: some
--                   reports print no date and we must not invent one.
--                   (Already declared in 0005; kept here for a clean history.)
--   lab_name      — the laboratory's business name (e.g. "MedPlus", "SRL").
--                   A business name, not personal data → stored in plain text.
--                   lab_name_hash stays for backward compatibility but is no
--                   longer written.
--   panel_summary — array of panel keys present in the report (e.g.
--                   {cbc,lipid,thyroid}), derived in code from the matched
--                   parameter IDs. Not extracted by AI.
-- Additive + idempotent (new nullable columns) — harmless if unused.

alter table public.reports
  add column if not exists report_date date,
  add column if not exists lab_name text,
  add column if not exists panel_summary text[];
