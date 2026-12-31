-- 31 Dec 2026 — test low thinking on the explanation call on made-up benchmark
-- PDFs only (marker RMR-BENCH-EXPLAIN-LOW). Real reports are unaffected.
insert into public.feature_flags (key, enabled, note) values
  ('explanation_low_thinking', false, 'Low thinking on the explanation call, for every report'),
  ('explanation_low_thinking_bench', true, 'Low thinking on the explanation call for benchmark PDFs only')
on conflict (key) do nothing;
