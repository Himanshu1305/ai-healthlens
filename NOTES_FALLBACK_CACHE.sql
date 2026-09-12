-- NIGHT23 Task 5 — Tier-2 fallback cache.
-- DDL for MANUAL execution in Supabase Studio (never run migrations from code).
-- getCachedFallback / setCachedFallback are dormant-safe until this is applied.

create table if not exists public.parameter_fallbacks (
  name         text primary key,            -- canonical parameter name (post-canonicalization)
  description  text not null,               -- the one-sentence, T2-passed fallback
  generated_at timestamptz not null default now(),
  t2_passed    boolean not null default true
);

-- Server-side only (the extraction pipeline's service role writes; reads happen
-- server-side too). No anon/auth policies → service-role-only.
alter table public.parameter_fallbacks enable row level security;
