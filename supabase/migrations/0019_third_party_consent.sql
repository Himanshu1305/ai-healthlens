-- 0019_third_party_consent.sql (Camera session, Phases 5 & 6)
-- Third-party consent: when a user uploads or deletes a report that belongs to
-- SOMEONE ELSE (a family member), they attest they are authorised. Recorded in
-- user_consents (never overloading an existing purpose) with the family member
-- it relates to and the typed-name signature.
--
-- Additive + idempotent.

-- 1) New consent purposes (widen the frozen CHECK — migrations are frozen, so a
--    NEW migration re-defines the constraint rather than editing 0003).
alter table public.consent_versions
  drop constraint if exists consent_versions_purpose_check;
alter table public.consent_versions
  add constraint consent_versions_purpose_check
  check (purpose in (
    'analysis', 'longitudinal_storage', 'ai_chat', 'email',
    'minor_data', 'vault_storage',
    'third_party_upload', 'third_party_deletion'
  ));

-- 2) Record WHICH family member the consent relates to + the typed signature.
alter table public.user_consents
  add column if not exists member_id uuid references public.family_members (id) on delete cascade,
  add column if not exists signature text;

-- 3) Re-key uniqueness so ONE user can hold DISTINCT third-party consents for
--    DIFFERENT members (per-member), while the existing member-less onboarding
--    consents stay idempotent. NULLS NOT DISTINCT (PG15+) makes the member-less
--    rows unique on (user, version) exactly as before; member rows are unique on
--    (user, version, member).
drop index if exists public.user_consents_user_version_uidx;
create unique index if not exists user_consents_user_version_uidx
  on public.user_consents (user_id, consent_version_id, member_id) nulls not distinct;
