-- NIGHT1B Task 3 — preserve the assay Method per parameter.
-- DDL for MANUAL execution in Supabase Studio (this project never runs migrations
-- from code). Apply once; then wire the two dormant lines noted below.

alter table public.report_parameters
  add column if not exists method text;  -- printed assay method, e.g. "HPLC", "CMIA", "Enzymatic". NULL = none printed.

-- POST-DDL WIRING (do AFTER the column exists, so the insert/select can't error):
--   1. supabase/functions/_shared/pipeline.ts — thread VisionRow.method →
--      CandidateRow → the report_parameters insert payload (method: row.method ?? null).
--   2. The read selects that build the results view + doctor PDF
--      (app/(app)/results/[id]/page.tsx, app/api/reports/[id]/doctor-summary/route.ts)
--      — add `method` to the selected columns so DbReportParameter.method is populated.
-- Until then: the model, the card (data-testid="param-method") and the PDF already
-- RENDER method when present, so nothing breaks — the field simply stays null.
