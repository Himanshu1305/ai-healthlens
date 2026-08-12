-- 0003_consent.sql
-- Consent: versioned consent documents + per-user, per-purpose grants.
-- Purposes: analysis, longitudinal_storage, ai_chat, email, minor_data, vault_storage.

create table if not exists public.consent_versions (
  id           uuid primary key default gen_random_uuid(),
  purpose      text not null
                 check (purpose in ('analysis', 'longitudinal_storage',
                        'ai_chat', 'email', 'minor_data', 'vault_storage')),
  version      text not null,
  body_md      text not null,
  lang         text not null default 'en',
  published_at timestamptz not null default now(),
  unique (purpose, version, lang)
);

create table if not exists public.user_consents (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles (id) on delete cascade,
  consent_version_id uuid not null references public.consent_versions (id),
  granted            boolean not null,
  granted_at         timestamptz,
  revoked_at         timestamptz,
  created_at         timestamptz not null default now()
);

create index if not exists user_consents_user_idx
  on public.user_consents (user_id);

-- consent_versions: world-readable (published legal text), service-role-writable.
alter table public.consent_versions enable row level security;

create policy consent_versions_select_all on public.consent_versions
  for select using (true);
-- (no insert/update/delete policies: only the service role, which bypasses RLS)

-- user_consents: owner-only.
alter table public.user_consents enable row level security;

create policy user_consents_select_own on public.user_consents
  for select using (auth.uid() = user_id);

create policy user_consents_insert_own on public.user_consents
  for insert with check (auth.uid() = user_id);

create policy user_consents_update_own on public.user_consents
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
