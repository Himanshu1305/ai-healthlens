-- 0029_saved_questions.sql
-- Question notebook (Dec 2026, membership Phase 1). A signed-in user can save a
-- question for their next doctor visit and tick it off afterwards. Owner-only
-- (RLS). report_id is a soft link: deleting a report keeps the question.

create table if not exists public.saved_questions (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.profiles (id) on delete cascade,
  report_id   uuid references public.reports (id) on delete set null,
  question    text not null check (char_length(question) between 1 and 500),
  done        boolean not null default false,
  done_at     timestamptz,
  created_at  timestamptz not null default now()
);

create index if not exists saved_questions_owner_idx
  on public.saved_questions (owner_id, done, created_at desc);

-- One copy of the same question per user (saving twice is a no-op).
create unique index if not exists saved_questions_owner_question_uniq
  on public.saved_questions (owner_id, question);

alter table public.saved_questions enable row level security;

create policy saved_questions_select_own on public.saved_questions
  for select using (owner_id = auth.uid());
create policy saved_questions_insert_own on public.saved_questions
  for insert with check (owner_id = auth.uid());
create policy saved_questions_update_own on public.saved_questions
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy saved_questions_delete_own on public.saved_questions
  for delete using (owner_id = auth.uid());
