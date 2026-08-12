-- 0007_chat.sql
-- Grounded chat: sessions + messages. Messages record which reports grounded
-- the answer (grounded_report_ids) for auditability.

create table if not exists public.chat_sessions (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.profiles (id) on delete cascade,
  title      text,
  created_at timestamptz not null default now()
);

create index if not exists chat_sessions_owner_idx
  on public.chat_sessions (owner_id);

create table if not exists public.chat_messages (
  id                 uuid primary key default gen_random_uuid(),
  session_id         uuid not null references public.chat_sessions (id) on delete cascade,
  role               text not null check (role in ('user', 'assistant', 'system')),
  content            text not null,
  grounded_report_ids uuid[] not null default '{}',
  created_at         timestamptz not null default now()
);

create index if not exists chat_messages_session_idx
  on public.chat_messages (session_id);

-- RLS: owner-only.
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;

create policy chat_sessions_owner on public.chat_sessions
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Messages gated by ownership of the parent session.
create or replace function public.owns_chat_session(sid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.chat_sessions s
    where s.id = sid and s.owner_id = auth.uid()
  );
$$;

create policy chat_messages_owner on public.chat_messages
  for all using (public.owns_chat_session(session_id))
  with check (public.owns_chat_session(session_id));
