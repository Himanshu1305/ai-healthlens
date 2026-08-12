-- 0006_vault.sql
-- Vault: opt-in storage of original documents. consented_at is NOT NULL —
-- a vault document may not exist without a recorded consent timestamp.

create table if not exists public.vault_documents (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references public.profiles (id) on delete cascade,
  member_id    uuid references public.family_members (id) on delete set null,
  report_id    uuid references public.reports (id) on delete set null,
  storage_path text not null,
  encrypted    boolean not null default true,
  consented_at timestamptz not null,
  created_at   timestamptz not null default now()
);

create index if not exists vault_documents_owner_idx
  on public.vault_documents (owner_id);

alter table public.vault_documents enable row level security;

create policy vault_documents_select_own on public.vault_documents
  for select using (auth.uid() = owner_id);
create policy vault_documents_insert_own on public.vault_documents
  for insert with check (auth.uid() = owner_id);
create policy vault_documents_update_own on public.vault_documents
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy vault_documents_delete_own on public.vault_documents
  for delete using (auth.uid() = owner_id);
