-- NOTES_SHARED_LINKS.sql — NIGHT5 Task 20 (shareable doctor link).
-- MANUAL Supabase Studio step — do NOT auto-migrate. The code path is dormant-safe
-- (catch + "link not found") until this table exists, so shipping before it is applied
-- never breaks the app.
--
-- A time-limited, read-only share token for a report. The token is a UUID; the row
-- carries the report it points at and when it expires (created_at + 72h). No user
-- identifier beyond the report reference is stored.
create table if not exists public.shared_links (
  token uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists shared_links_report_id_idx on public.shared_links (report_id);
create index if not exists shared_links_expires_at_idx on public.shared_links (expires_at);

-- RLS: the table is read/written only via the service role (server routes). No
-- anon/authenticated policy is granted, so a client can never enumerate tokens.
alter table public.shared_links enable row level security;
