-- 0044 — Jan 2027 safety + privacy fixes.
--
-- 1. "Get help now" danger limits ship OFF. The limits live in code
--    (lib/pipeline/critical-limits.ts); a doctor reviews them, then this flag
--    is switched on.
-- 2. Uploaded report files: an hourly sweep deletes any file in the private
--    `intake` bucket older than 2 hours (the pipeline deletes files within
--    seconds; this catches failed/stuck/deleted reports the pipeline missed).

insert into public.feature_flags (key, enabled, note)
values ('critical_limits', false, 'Get-help-now danger limits (lib/pipeline/critical-limits.ts). Turn on only after a doctor has reviewed the limits.')
on conflict (key) do nothing;

-- Names of intake files older than the given age. Service role only.
create or replace function public.intake_stale_paths(max_age_minutes int default 120)
returns table (name text)
language sql
stable
security definer
set search_path = storage, public
as $$
  select o.name
  from storage.objects o
  where o.bucket_id = 'intake'
    and o.created_at < now() - make_interval(mins => greatest(max_age_minutes, 30))
  order by o.created_at
  limit 1000;
$$;

revoke all on function public.intake_stale_paths(int) from public, anon, authenticated;
grant execute on function public.intake_stale_paths(int) to service_role;

create or replace function private.sweep_intake()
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
    url := 'https://readmyreport.com/api/cron/intake-sweep',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-internal-secret', cfg.internal_secret
    ),
    body := '{}'::jsonb
  );
end;
$$;

revoke all on function private.sweep_intake() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'rmr-intake-sweep') then
    perform cron.unschedule('rmr-intake-sweep');
  end if;
  perform cron.schedule('rmr-intake-sweep', '17 * * * *', 'select private.sweep_intake()');
end;
$$;
