-- 0026_extraction_review.sql
-- Extraction-review step (MULTIPAGE Part B, Phase 9). A photographed report pauses
-- after extraction so the user can confirm/correct the transcribed values — the
-- human check against a vision hallucination — before the final analysis call.
--
-- Two additions:
--   1. a new terminal-ish status 'review' (extracted, awaiting the user's confirm)
--   2. reports.review_candidates jsonb — the canonicalised candidate rows +
--      vision usage, held only between extraction and analysis (nulled on
--      completion). Protected by the existing reports RLS (owner-only). It never
--      reaches the AI; the frozen pii-strip allowlist still builds the outbound
--      analysis payload from enumerated numeric fields only.
alter table public.reports drop constraint if exists reports_status_check;
alter table public.reports add constraint reports_status_check
  check (status in ('queued','ocr','extracting','analyzing','complete','failed','review'));

alter table public.reports add column if not exists review_candidates jsonb;
