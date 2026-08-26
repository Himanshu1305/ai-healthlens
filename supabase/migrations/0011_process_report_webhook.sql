-- 0011_process_report_webhook.sql (Day 9)
-- Auto-trigger the process-report Edge Function when a report is inserted with
-- status='queued'. Replaces the Worker self-call (which never completed the
-- pipeline — a Worker isolate is killed ~3s after it responds, and
-- ctx.waitUntil does not extend it).
--
-- Uses pg_net (async, non-blocking): net.http_post enqueues the request in a
-- background worker so the INSERT never waits and a slow/unreachable function
-- never rolls back the row.
--
-- The Edge Function URL and the shared secret are NOT hardcoded here. They live
-- in a locked-down config table (private schema, not exposed to PostgREST,
-- revoked from client roles). The single config row is inserted out-of-band so
-- the secret never lands in version control (documented in PROJECT_CONTEXT.md →
-- Runbook). current config missing → the trigger no-ops rather than firing a
-- misconfigured request.

create extension if not exists pg_net;

create schema if not exists private;

create table if not exists private.pipeline_config (
  id                integer primary key default 1 check (id = 1),
  edge_function_url text not null,
  internal_secret   text not null
);

-- Never expose the secret to client roles / PostgREST.
revoke all on private.pipeline_config from anon, authenticated;

create or replace function public.trigger_process_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cfg private.pipeline_config%rowtype;
begin
  if new.status <> 'queued' then
    return new;
  end if;
  select * into cfg from private.pipeline_config where id = 1;
  if found and cfg.edge_function_url is not null and cfg.internal_secret is not null then
    perform net.http_post(
      url := cfg.edge_function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-internal-secret', cfg.internal_secret
      ),
      body := jsonb_build_object('reportId', new.id)
    );
  end if;
  return new;
end;
$$;

-- AFTER INSERT only — a later status UPDATE must NOT re-fire the pipeline.
drop trigger if exists on_report_queued on public.reports;
create trigger on_report_queued
  after insert on public.reports
  for each row
  execute function public.trigger_process_report();
