-- 0012_lifetime_seats.sql (Session B)
-- Founding-lifetime seat counter. Additive and harmless if unused. The pricing
-- page reads the remaining seats to show a TRUTHFUL count; Session A (payments)
-- will increment `claimed` via the service role when a lifetime seat is sold.

create table if not exists public.lifetime_seats (
  id         text primary key default 'founding',
  cap        integer not null default 100,
  claimed    integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint lifetime_seats_claimed_within_cap check (claimed <= cap)
);

-- Idempotent seed of the single founding row.
insert into public.lifetime_seats (id) values ('founding')
  on conflict (id) do nothing;

-- RLS: readable by anyone (the pricing page shows remaining seats), writable
-- only by the service role. The service role BYPASSES RLS, so we add a public
-- SELECT policy and NO write policy — authenticated/anon users can read but
-- never insert/update/delete.
alter table public.lifetime_seats enable row level security;

drop policy if exists lifetime_seats_select_all on public.lifetime_seats;
create policy lifetime_seats_select_all on public.lifetime_seats
  for select using (true);

-- profiles.plan is already `not null default 'free'` (migration 0001), so a NULL
-- plan cannot be written at the DB level. Code still treats null defensively via
-- lib/entitlements.entitlementsFor (fails closed to free).
