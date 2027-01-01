-- 1 Jan 2027 — shadow test of the free (code-only) reader: per-report comparison
-- with the AI reader. Counts, lab name and test names only; no values, no PII.
alter table public.reports add column if not exists shadow_compare jsonb;
insert into public.feature_flags (key, enabled, note) values
  ('free_reader_shadow', true, 'Run the free reader beside the AI on text PDFs and store the comparison (no user impact)')
on conflict (key) do nothing;
