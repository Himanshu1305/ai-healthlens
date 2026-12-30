-- 0039 — make cost and speed visible (31 Dec 2026).
-- reports: per-step timings and the concrete model that served the report.
-- analysis_localizations: what writing a report in another language cost and
-- how long each batch took. Counts only — no report text is stored here.
alter table public.reports add column if not exists stage_ms jsonb;
alter table public.reports add column if not exists model_version text;
alter table public.analysis_localizations add column if not exists tokens_in integer;
alter table public.analysis_localizations add column if not exists tokens_out integer;
alter table public.analysis_localizations add column if not exists cost_usd numeric;
alter table public.analysis_localizations add column if not exists duration_ms integer;
alter table public.analysis_localizations add column if not exists batches jsonb;
alter table public.analysis_localizations add column if not exists model_version text;
