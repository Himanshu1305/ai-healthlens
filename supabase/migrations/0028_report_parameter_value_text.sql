-- FINAL task-2 — store the value EXACTLY as printed, plus its operator.
--
-- The structured extractor (EXTRACTION2) reads a detection-limit result printed
-- as "<0.005" or ">10000" and a qualitative result printed as "Non-Reactive".
-- The numeric `value` column keeps 0.005 (for flagging/trends), but the results
-- card was showing the bare number — clinically wrong: "<0.005" (below detection
-- limit) is not a precise measurement of "0.005".
--
-- These two PLAINTEXT columns carry the printed display form so the card can show
-- "<0.005" / "Non-Reactive" without decrypting raw_value (which is encrypted at
-- rest). They are NOT a PII channel: value_text is a value (a number with an
-- operator, or a qualitative word), grounded verbatim in the source by the Layer 2
-- evidence validator; value_operator is a bounded enum.
--
--   value_operator : 'none' (ordinary numeric) | 'lessThan' | 'greaterThan'
--   value_text     : the printed string ("<0.005", "Non-Reactive"); NULL for an
--                    ordinary numeric (the card renders `value` as before).
--
-- Nullable + no backfill: existing rows keep NULL/'none' and render exactly as
-- before. The results-page query reads them DEFENSIVELY (falls back to the base
-- column set if these columns are not yet present), so deploying the code before
-- this migration is applied never breaks the results page.

alter table public.report_parameters
  add column if not exists value_text text,
  add column if not exists value_operator text not null default 'none';

comment on column public.report_parameters.value_text is
  'FINAL: the result value EXACTLY as printed ("<0.005", "Non-Reactive"). Plaintext, non-PII (a value, not a name). NULL for an ordinary numeric.';
comment on column public.report_parameters.value_operator is
  'FINAL: printed operator — none | lessThan | greaterThan. Drives the "<"/">" prefix on the results card for detection-limit values.';
