-- 0021_admin_metrics.sql (infra1 — admin business dashboard)
-- Read-only AGGREGATE helpers for the admin dashboard. The bounded metrics
-- (per-plan / per-status / per-kind counts, signups-by-date, totals) are cheap
-- COUNT queries issued from the app; the UNBOUNDED group-bys and the join/having
-- metric live here so the DB does the aggregation (never a raw-row fetch+loop).
--
-- SECURITY: these are SECURITY INVOKER (default). They are called ONLY by the
-- server-side SERVICE ROLE (which bypasses RLS), so they see all rows. EXECUTE is
-- REVOKED from public/anon/authenticated and GRANTED to service_role only, so a
-- signed-in user can never call them to read business aggregates. They return
-- ONLY counts/sums — never a name, email, or report value (no PII).
-- Additive + idempotent; does not touch any table or existing RLS policy.

-- Signups by country (incl. a NULL bucket, so the breakdown SUMS TO the total
-- user count). A country with zero users is simply absent.
create or replace function public.admin_country_breakdown()
returns table (code text, n bigint)
language sql
stable
set search_path = public
as $$
  select country_code as code, count(*)::bigint as n
  from public.profiles
  group by country_code;
$$;

-- The most frequently occurring parameters across ALL reports. Counts by the
-- canonical display name when matched, else the raw printed name (an unmatched
-- parameter is handled gracefully, never dropped). Ordered by count desc.
create or replace function public.admin_top_parameters(p_limit int default 10)
returns table (name text, n bigint)
language sql
stable
set search_path = public
as $$
  select coalesce(pa.display_name, rp.raw_name, '(unnamed)') as name,
         count(*)::bigint as n
  from public.report_parameters rp
  left join public.parameters pa on pa.id = rp.parameter_id
  group by coalesce(pa.display_name, rp.raw_name, '(unnamed)')
  order by n desc, name asc
  limit greatest(1, coalesce(p_limit, 10));
$$;

-- Revenue booked THIS calendar month, summed per currency (amounts are already
-- in the smallest unit — paise/cents — so they must not be summed across
-- currencies). Only successful ('captured'/'paid') payments count.
create or replace function public.admin_revenue_this_month()
returns table (currency text, total_minor bigint)
language sql
stable
set search_path = public
as $$
  select currency, coalesce(sum(amount), 0)::bigint as total_minor
  from public.payments
  where created_at >= date_trunc('month', now())
    and lower(status) in ('captured', 'paid', 'authorized', 'success')
  group by currency;
$$;

-- Free-tier users who have hit the 2-report limit: free-plan profiles with at
-- least 2 non-failed reports (the exact upload-gate condition).
create or replace function public.admin_free_users_at_limit()
returns bigint
language sql
stable
set search_path = public
as $$
  select count(*)::bigint
  from public.profiles p
  where p.plan = 'free'
    and (
      select count(*) from public.reports r
      where r.owner_id = p.id and r.status <> 'failed'
    ) >= 2;
$$;

-- Lock down: server-side service role only.
do $$
declare fn text;
begin
  foreach fn in array array[
    'public.admin_country_breakdown()',
    'public.admin_top_parameters(int)',
    'public.admin_revenue_this_month()',
    'public.admin_free_users_at_limit()'
  ] loop
    execute format('revoke all on function %s from public', fn);
    execute format('revoke all on function %s from anon', fn);
    execute format('revoke all on function %s from authenticated', fn);
    execute format('grant execute on function %s to service_role', fn);
  end loop;
end $$;
