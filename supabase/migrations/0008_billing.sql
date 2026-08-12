-- 0008_billing.sql
-- Billing. webhook_events is service-role ONLY (no policies at all). Providers:
-- razorpay | mor (merchant-of-record). usage_events meters entitlements.

create table if not exists public.subscriptions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  provider        text not null check (provider in ('razorpay', 'mor')),
  provider_sub_id text,
  plan            text,
  status          text,
  period_end      timestamptz,
  raw             jsonb,
  created_at      timestamptz not null default now()
);

create index if not exists subscriptions_user_idx
  on public.subscriptions (user_id);

create table if not exists public.webhook_events (
  id           uuid primary key default gen_random_uuid(),
  provider     text not null,
  event_id     text not null unique,
  type         text,
  processed_at timestamptz,
  raw          jsonb,
  received_at  timestamptz not null default now()
);

create table if not exists public.usage_events (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  kind         text not null check (kind in ('report_analysis', 'chat_message')),
  report_id    uuid references public.reports (id) on delete set null,
  period_month text not null, -- 'YYYY-MM'
  created_at   timestamptz not null default now()
);

create index if not exists usage_events_user_period_idx
  on public.usage_events (user_id, period_month);

-- subscriptions: user may read own; writes are service-role only (billing).
alter table public.subscriptions enable row level security;
create policy subscriptions_select_own on public.subscriptions
  for select using (auth.uid() = user_id);

-- usage_events: user may read own; writes are service-role only (metering).
alter table public.usage_events enable row level security;
create policy usage_events_select_own on public.usage_events
  for select using (auth.uid() = user_id);

-- webhook_events: service-role entirely. RLS on, zero policies → no anon/auth access.
alter table public.webhook_events enable row level security;
