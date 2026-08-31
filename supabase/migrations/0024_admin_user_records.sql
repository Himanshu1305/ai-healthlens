-- 0024_admin_user_records.sql (account session — admin console user records)
--
-- Operational user records for the admin console (finding G). The founder set
-- the privacy line explicitly: the console is for admin/ops only. This function
-- returns ONLY operational fields — email, plan, signup date, last login, report
-- COUNT, country, subscription status/id. It NEVER returns any report content,
-- parameter value, flag, extracted patient name, analysis text or uploaded file.
-- (report_count is a COUNT — never a row, value or name.)
--
-- SECURITY DEFINER: email + last_sign_in_at live in auth.users, which the
-- app/service role cannot read via PostgREST. The function reads them in the DB
-- and returns the joined operational view. EXECUTE is REVOKED from
-- public/anon/authenticated and GRANTED to service_role only, so a signed-in
-- user can never call it. Additive + idempotent; touches no table or RLS policy.

create or replace function public.admin_user_records()
returns table (
  id uuid,
  email text,
  plan text,
  country_code text,
  subscription_status text,
  subscription_id text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  report_count bigint
)
language sql
security definer
stable
set search_path = public
as $$
  select
    p.id,
    u.email::text                     as email,
    p.plan,
    p.country_code,
    p.subscription_status,
    p.subscription_id,
    p.created_at,
    u.last_sign_in_at,
    coalesce(r.n, 0)::bigint          as report_count
  from public.profiles p
  join auth.users u on u.id = p.id
  left join (
    select owner_id, count(*)::bigint as n
    from public.reports
    group by owner_id
  ) r on r.owner_id = p.id
  order by p.created_at desc;
$$;

revoke all on function public.admin_user_records() from public;
revoke all on function public.admin_user_records() from anon;
revoke all on function public.admin_user_records() from authenticated;
grant execute on function public.admin_user_records() to service_role;
