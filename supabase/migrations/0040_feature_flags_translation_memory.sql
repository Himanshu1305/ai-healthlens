-- 0040 — speed release B (31 Dec 2026).
-- feature_flags: on/off switches the server reads (service role only; RLS on,
-- no policies, so the public API can neither read nor change them).
create table if not exists public.feature_flags (
  key text primary key,
  enabled boolean not null default true,
  note text,
  updated_at timestamptz not null default now()
);
alter table public.feature_flags enable row level security;
insert into public.feature_flags (key, enabled, note) values
  ('slim_analysis', true, 'Explanation step writes only the fields the page shows'),
  ('lang_shown_only', true, 'Language versions translate only text the page shows'),
  ('lang_memory', true, 'Reuse checked translations of our own library text across reports'),
  ('lang_english_note', true, 'Mark sentences shown in English inside a translated report')
on conflict (key) do nothing;

-- translation_memory: checked translations of OUR OWN library text only (test
-- names, test one-liners, range notes, fixed guide lines). Never report-specific
-- text. Keyed by the exact English text, so any edit to the English is a new key.
create table if not exists public.translation_memory (
  language text not null,
  source_hash text not null,
  source text not null,
  target text not null,
  model text,
  created_at timestamptz not null default now(),
  primary key (language, source_hash)
);
alter table public.translation_memory enable row level security;
