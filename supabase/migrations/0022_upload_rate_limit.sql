-- 0022_upload_rate_limit.sql (ratelimit session)
-- Application-level, per-USER (and per-guest-IP) upload rate limiting — the
-- SECOND layer behind the Cloudflare per-IP rule. Cloudflare stops an
-- unauthenticated IP flood; it does NOT stop a logged-in session (one IP, or
-- rotating IPs with a valid token) scripting uploads. Every upload costs Gemini
-- tokens (the image path especially), so we cap uploads at 3 per 60 seconds per
-- subject, independent of IP.
--
-- This is SEPARATE from the free-tier 2-reports-EVER plan limit (a 402). A
-- rate-limited request is a 429 — a different failure with a different message.
--
-- Bookkeeping only: no client ever reads or writes this table (RLS on, zero
-- policies → service-role only, exactly like webhook_events). ip_hash is a
-- salted hash, never a raw IP (T-rule: minimise what is retained).

create table if not exists public.upload_attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade,
  ip_hash     text,             -- for guest uploads; hashed, never raw
  created_at  timestamptz not null default now()
);

create index if not exists upload_attempts_user_time
  on public.upload_attempts (user_id, created_at);
create index if not exists upload_attempts_ip_time
  on public.upload_attempts (ip_hash, created_at);

-- No client access at all — service role only.
alter table public.upload_attempts enable row level security;

-- Row expiry: we rely on the row count staying SMALL because uploads are
-- inherently rare (the free tier stores 2 reports EVER, and this very limit caps
-- a subject at 3 rows per 60s window). As belt-and-suspenders the check function
-- below PRUNES a subject's own expired rows on every call, so per-subject rows
-- never accumulate beyond one window. A separate scheduled sweep is therefore
-- unnecessary; prune_upload_attempts() exists for an operator who wants one.
create or replace function public.prune_upload_attempts(p_older_than_hours int default 24)
returns bigint
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_deleted bigint;
begin
  delete from public.upload_attempts
  where created_at < now() - make_interval(hours => greatest(1, p_older_than_hours));
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- The atomic rate-limit check. A plain SELECT-then-INSERT from the app is NOT
-- race-safe: two requests from the same user arriving within milliseconds (a
-- double-click or a retry race) could both read count=2 and both insert a 4th
-- row. This function makes the count-then-insert atomic PER SUBJECT via a
-- transaction-scoped advisory lock keyed on the subject, so concurrent calls for
-- the same user (or same guest IP) serialise and a 4th request can never slip
-- through. Different subjects hash to different lock keys and never block each
-- other.
--
-- Returns (allowed, retry_after_seconds). On a block, retry_after_seconds is how
-- long until the OLDEST in-window attempt expires and a slot frees (>= 1).
create or replace function public.check_upload_rate_limit(
  p_user_id        uuid,
  p_ip_hash        text,
  p_limit          int default 3,
  p_window_seconds int default 60
)
returns table (allowed boolean, retry_after_seconds int)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_cutoff timestamptz := now() - make_interval(secs => greatest(1, p_window_seconds));
  v_count  int;
  v_oldest timestamptz;
begin
  -- Serialise concurrent calls for the SAME subject (double-click / retry race).
  if p_user_id is not null then
    perform pg_advisory_xact_lock(hashtext('upload_rl:u:' || p_user_id::text));
  else
    perform pg_advisory_xact_lock(hashtext('upload_rl:ip:' || coalesce(p_ip_hash, '')));
  end if;

  -- Prune this subject's own expired rows (keeps the table self-cleaning).
  delete from public.upload_attempts a
  where a.created_at < v_cutoff
    and (
      (p_user_id is not null and a.user_id = p_user_id)
      or (p_user_id is null and a.ip_hash = p_ip_hash)
    );

  -- Count this subject's attempts still inside the window.
  select count(*), min(a.created_at)
    into v_count, v_oldest
  from public.upload_attempts a
  where a.created_at >= v_cutoff
    and (
      (p_user_id is not null and a.user_id = p_user_id)
      or (p_user_id is null and a.ip_hash = p_ip_hash)
    );

  if v_count >= greatest(1, p_limit) then
    return query
      select false,
             greatest(
               1,
               ceil(
                 extract(
                   epoch from (v_oldest + make_interval(secs => greatest(1, p_window_seconds)) - now())
                 )
               )::int
             );
    return;
  end if;

  -- Permitted: record the attempt before proceeding, inside the same locked txn.
  insert into public.upload_attempts (user_id, ip_hash)
  values (p_user_id, p_ip_hash);

  return query select true, 0;
end;
$$;

-- Lock down: the check + prune functions are server-side (service role) only.
do $$
declare fn text;
begin
  foreach fn in array array[
    'public.check_upload_rate_limit(uuid, text, int, int)',
    'public.prune_upload_attempts(int)'
  ] loop
    execute format('revoke all on function %s from public', fn);
    execute format('revoke all on function %s from anon', fn);
    execute format('revoke all on function %s from authenticated', fn);
    execute format('grant execute on function %s to service_role', fn);
  end loop;
end $$;
