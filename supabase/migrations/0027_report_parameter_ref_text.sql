-- RANGES Phase 2 — store the full printed reference-range TEXT.
--
-- When a lab prints a multi-tier banded range (e.g. cholesterol:
--   "Desirable: <200 · Borderline: 200–239 · High: ≥240")
-- the desirable band becomes ref_low/ref_high (used for flagging), but the user
-- benefits from seeing EVERY band. This column keeps the verbatim printed text so
-- the results page can render all of them. Null for a simple range or none.
--
-- Nullable + no backfill: existing rows keep NULL and render exactly as before.

alter table public.report_parameters
  add column if not exists ref_text text;

comment on column public.report_parameters.ref_text is
  'RANGES: the full printed reference-range text (all bands), verbatim. Null when the lab printed a simple range or none. ref_low/ref_high hold the desirable band used for flagging.';
