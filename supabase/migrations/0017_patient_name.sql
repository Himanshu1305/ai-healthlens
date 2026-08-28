-- 0017_patient_name.sql (Camera session)
-- Adds the patient's name to `reports`, extracted from the report itself
-- (from images via Gemini vision, and from PDFs via report-meta) so a person
-- managing reports for family members can tell whose report is whose.
--
-- STORED ENCRYPTED. The value is personal data and is written already-encrypted
-- by the pipeline via lib/crypto/fields.ts (the `v1:<iv>:<tag>:<ciphertext>`
-- composite), exactly as report_parameters.raw_value is. It is displayed to the
-- user (decrypted server-side) and on the doctor PDF, and is NEVER placed in the
-- AI analysis payload (the frozen pii-strip allowlist builds that from scratch).
--
-- Nullable: many reports print no readable name, and inventing one is worse than
-- leaving it empty. Additive + idempotent — harmless if unused.

alter table public.reports
  add column if not exists patient_name text;
