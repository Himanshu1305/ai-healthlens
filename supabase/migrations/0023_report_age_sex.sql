-- 0023_report_age_sex.sql (FIXES2 Phase 4)
-- Adds the patient's AGE BAND and SEX to `reports`, extracted from the report
-- itself (from images via Gemini vision, and from PDFs via report-meta) so
-- doctor questions and content can be genuinely age/sex specific where citable.
--
-- MINIMISATION: we store an age BAND (e.g. '40-49'), NEVER the exact age. There
-- is no product need for the exact figure, and storing less is consistent with
-- the minimisation stance elsewhere. The exact age is converted to a band at
-- extraction and immediately discarded.
--
-- Sex is stored AS PRINTED on the report ('Male' / 'Female' / other), not
-- coerced. Both are nullable — a report that prints neither stores null for both
-- and nothing is inferred (never from a name, a value, or anything else).
--
-- These reach the AI only through the FROZEN pii-strip allowlist, which already
-- accepts a coarse age band and a normalised sex; this migration only populates
-- what that allowlist already permits. Additive + idempotent.

alter table public.reports
  add column if not exists age_band text;

alter table public.reports
  add column if not exists sex text;

comment on column public.reports.age_band is
  'Coarse age band extracted from the report (e.g. ''40-49''). NEVER the exact age. Nullable when the report prints no age.';
comment on column public.reports.sex is
  'Sex as printed on the report (Male/Female/other). Nullable when the report prints no sex; never inferred.';
