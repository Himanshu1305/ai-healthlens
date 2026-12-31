-- 0041 — values shown while the explanation is written (31 Dec 2026, switch
-- early_values). A short list of the report's values, written just before the
-- explanation step and cleared as soon as the report completes or fails. Same
-- owner checks as the status endpoint that returns it.
alter table public.reports add column if not exists preview jsonb;
insert into public.feature_flags (key, enabled, note) values
  ('early_values', false, 'Show the values table while the explanation is written'),
  ('reading_low_thinking', false, 'Low thinking on the PDF reading call, for every report'),
  ('reading_low_thinking_bench', true, 'Low thinking on the reading call for benchmark PDFs only')
on conflict (key) do nothing;
