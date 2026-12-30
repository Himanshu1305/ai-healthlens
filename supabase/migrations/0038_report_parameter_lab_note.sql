-- 0038 — the lab's own printed note for one test (e.g. the paragraph a lab prints
-- under HOMA-IR), captured verbatim at extraction and shown under that test.
-- Nullable; most tests have none. Existing RLS on report_parameters covers it.
alter table public.report_parameters add column if not exists lab_note text;
