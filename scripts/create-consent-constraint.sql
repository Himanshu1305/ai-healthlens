-- create-consent-constraint.sql
-- Idempotent consent requires a unique key for upsert (user_consents had none).
-- Adds a unique index on (user_id, consent_version_id) so the consent form can
-- ON CONFLICT upsert and re-submits never create duplicate rows.

create unique index if not exists user_consents_user_version_uidx
  on public.user_consents (user_id, consent_version_id);
