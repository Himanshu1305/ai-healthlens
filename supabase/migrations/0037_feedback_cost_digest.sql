-- 0037_feedback_cost_digest.sql — Friends & Family beta support.
--
-- 1. public.feedback: thumbs + comments from reports and the /feedback page.
--    Written ONLY by the server (service role) via POST /api/feedback; no client
--    role can read or write it (RLS on, no policies).
-- 2. Fix reports.cost_usd: earlier code stored (tokens/1000)*0.15 (~40x the
--    real US$ cost). Recompute at the standard Gemini Flash list price
--    ($1.50/M in, $7.50/M out). Vision tokens were never stored separately, so
--    any tokens implied by the old figure beyond tokens_in+tokens_out are
--    priced as output (the conservative side).
-- 3. Daily founder email: pg_cron calls POST /api/cron/daily-report at
--    02:30 UTC (08:00 IST) with the internal secret already kept in
--    private.pipeline_config (never hardcoded here).

-- 1 ------------------------------------------------------------------------
create table if not exists public.feedback (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  user_id     uuid references auth.users(id) on delete set null,
  report_id   uuid references public.reports(id) on delete set null,
  kind        text not null check (kind in ('report', 'general')),
  rating      text check (rating in ('up', 'down')),
  message     text check (char_length(message) <= 2000),
  page        text check (char_length(page) <= 300),
  locale      text check (char_length(locale) <= 10),
  email       text check (char_length(email) <= 254),
  ip_hash     text check (char_length(ip_hash) <= 128),
  check (rating is not null or (message is not null and char_length(btrim(message)) > 0))
);

create index if not exists feedback_created_at_idx on public.feedback (created_at desc);
create index if not exists feedback_ip_hash_created_idx on public.feedback (ip_hash, created_at desc);

alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

-- 2 ------------------------------------------------------------------------
update public.reports
set cost_usd = round(
  (
    coalesce(tokens_in, 0) * 1.5
    + coalesce(tokens_out, 0) * 7.5
    + greatest(0, cost_usd / 0.00015 - coalesce(tokens_in, 0) - coalesce(tokens_out, 0)) * 7.5
  ) / 1000000.0,
  6
)
where cost_usd is not null and cost_usd > 0;

-- 3 ------------------------------------------------------------------------
create extension if not exists pg_cron;

create or replace function private.send_daily_report()
returns void
language plpgsql
security definer
set search_path = public, private
as $$
declare
  cfg private.pipeline_config%rowtype;
begin
  select * into cfg from private.pipeline_config where id = 1;
  if not found or cfg.internal_secret is null then
    return;
  end if;
  perform net.http_post(
    url := 'https://readmyreport.com/api/cron/daily-report',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-internal-secret', cfg.internal_secret
    ),
    body := '{}'::jsonb
  );
end;
$$;

revoke all on function private.send_daily_report() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'rmr-daily-report') then
    perform cron.unschedule('rmr-daily-report');
  end if;
  perform cron.schedule('rmr-daily-report', '30 2 * * *', 'select private.send_daily_report()');
end;
$$;
