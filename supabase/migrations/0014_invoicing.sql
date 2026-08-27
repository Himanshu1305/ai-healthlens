-- 0014_invoicing.sql (Session A — payments)
--
-- The invoicing layer, as a REAL, APPLIED migration (the BornClock bug that must
-- not recur: there, the invoice DDL lived only in unapplied NOTES-*.sql files and
-- customers paid with no invoice generated). Everything here is idempotent so it
-- can be applied via scripts/apply-sql.ts over the already-migrated live DB.
--
-- NOTE on webhook_events: the idempotency guard already exists from 0008_billing
-- (event_id text NOT NULL UNIQUE, RLS on with zero policies → service-role only).
-- A duplicate delivery hits 23505 on that unique constraint. We do NOT redefine
-- it here to avoid schema drift; the payment code inserts { provider, event_id,
-- type, raw } and treats 23505 as "already processed".

-- ── invoice_counters ────────────────────────────────────────────────────────
-- A plain table, NOT a Postgres SEQUENCE, so a rolled-back insert never burns a
-- number (a sequence's nextval is non-transactional).
create table if not exists public.invoice_counters (
  series      text primary key,
  next_value  bigint not null default 1
);

insert into public.invoice_counters (series) values
  ('RMR/26-27'), ('RMR/EXP/26-27')
on conflict (series) do nothing;

-- ── invoices ────────────────────────────────────────────────────────────────
create table if not exists public.invoices (
  id               uuid primary key default gen_random_uuid(),
  invoice_no       text unique not null,
  series           text not null,
  seq              bigint not null,
  user_id          uuid references auth.users(id) on delete set null,
  payment_id       text unique not null,     -- idempotency key
  subscription_id  text,
  order_id         text,
  tax_mode         text not null
                   check (tax_mode in ('CGST_SGST','IGST','EXPORT')),
  currency         text not null check (currency in ('INR','USD')),
  gross_amount     numeric(12,2) not null,
  taxable_value    numeric(12,2) not null,
  cgst             numeric(12,2) not null default 0,
  sgst             numeric(12,2) not null default 0,
  igst             numeric(12,2) not null default 0,
  fx_rate          numeric(12,4),
  buyer_name       text,
  buyer_country    text,
  buyer_state      text,
  buyer_state_code text,
  buyer_gstin      text,
  fx_is_fallback   boolean not null default false,
  line_items       jsonb not null,
  created_at       timestamptz not null default now(),
  unique (series, seq),
  constraint invoices_foots
    check (round(taxable_value + cgst + sgst + igst, 2)
           = round(gross_amount, 2)),
  constraint invoices_export_shape
    check (tax_mode <> 'EXPORT'
           or (cgst = 0 and sgst = 0 and igst = 0 and fx_rate is not null))
);

-- Additive for an already-created invoices table (the CREATE above is a no-op
-- once the table exists). Records whether the stored fx_rate was a live rate or
-- a labelled fallback, so the PDF can state that plainly (BornClock bug #5).
alter table public.invoices
  add column if not exists fx_is_fallback boolean not null default false;

create index if not exists invoices_user_idx on public.invoices (user_id);

-- ── payments (ledger) ───────────────────────────────────────────────────────
create table if not exists public.payments (
  id                  uuid primary key default gen_random_uuid(),
  razorpay_payment_id text unique not null,
  user_id             uuid references auth.users(id) on delete set null,
  subscription_id     text,
  order_id            text,
  product             text not null,   -- 'subscription' | 'lifetime'
  amount              bigint not null, -- smallest unit
  currency            text not null,
  status              text not null,
  created_at          timestamptz not null default now()
);

create index if not exists payments_user_idx on public.payments (user_id);

-- ── profiles: place-of-supply + subscription columns ────────────────────────
alter table public.profiles
  add column if not exists buyer_country                 text,
  add column if not exists buyer_state                   text,
  add column if not exists buyer_state_code              text,
  add column if not exists subscription_id               text,
  add column if not exists subscription_status           text,
  -- The end of the period the user has PAID for. A cancelled subscription keeps
  -- access until this instant; the downgrade sweep only acts after it passes.
  add column if not exists subscription_current_period_end timestamptz;

-- ── usage_events: record subscription/lifetime events (idempotently) ────────
alter table public.usage_events drop constraint if exists usage_events_kind_check;
alter table public.usage_events add constraint usage_events_kind_check
  check (kind in ('report_analysis','chat_message','doctor_pdf','subscription','lifetime'));

-- ── RLS ─────────────────────────────────────────────────────────────────────
-- invoices: a user may read their OWN; no client writes (service role bypasses).
alter table public.invoices enable row level security;
drop policy if exists invoices_select_own on public.invoices;
create policy invoices_select_own on public.invoices
  for select using (auth.uid() = user_id);

-- payments: a user may read their OWN; no client writes.
alter table public.payments enable row level security;
drop policy if exists payments_select_own on public.payments;
create policy payments_select_own on public.payments
  for select using (auth.uid() = user_id);

-- invoice_counters: service-role ONLY. RLS on, zero policies → no anon/auth read.
alter table public.invoice_counters enable row level security;

-- ── issue_invoice RPC ───────────────────────────────────────────────────────
-- SECURITY DEFINER, atomic, and idempotent by payment_id:
--   • if an invoice already exists for that payment_id, return it unchanged
--     (a retry must NOT allocate a second number)
--   • otherwise lock the counter row, take next_value, insert, then increment —
--     all in one transaction; a rolled-back insert never burns a number
--   • on a unique-violation race, return the row that won
create or replace function public.issue_invoice(
  p_payment_id       text,
  p_series           text,
  p_user_id          uuid,
  p_subscription_id  text,
  p_order_id         text,
  p_tax_mode         text,
  p_currency         text,
  p_gross_amount     numeric,
  p_taxable_value    numeric,
  p_cgst             numeric,
  p_sgst             numeric,
  p_igst             numeric,
  p_fx_rate          numeric,
  p_buyer_name       text,
  p_buyer_country    text,
  p_buyer_state      text,
  p_buyer_state_code text,
  p_buyer_gstin      text,
  p_line_items       jsonb
) returns public.invoices
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.invoices;
  v_seq      bigint;
  v_no       text;
  v_row      public.invoices;
begin
  -- Idempotency: existing invoice for this payment wins, unchanged.
  select * into v_existing from public.invoices where payment_id = p_payment_id;
  if found then
    return v_existing;
  end if;

  -- Lock the counter row for the series and read the next number.
  select next_value into v_seq from public.invoice_counters
    where series = p_series for update;
  if v_seq is null then
    raise exception 'unknown invoice series: %', p_series;
  end if;

  -- Pad to a MINIMUM of 4 digits, but never truncate: plain lpad(x, 4, '0')
  -- truncates a 5-digit sequence (lpad('10000', 4) = '1000'). Widen the target
  -- length to the number's own length once it exceeds 4 digits.
  v_no := p_series || '/' || lpad(v_seq::text, greatest(4, char_length(v_seq::text)), '0');

  begin
    insert into public.invoices (
      invoice_no, series, seq, user_id, payment_id, subscription_id, order_id,
      tax_mode, currency, gross_amount, taxable_value, cgst, sgst, igst, fx_rate,
      buyer_name, buyer_country, buyer_state, buyer_state_code, buyer_gstin, line_items
    ) values (
      v_no, p_series, v_seq, p_user_id, p_payment_id, p_subscription_id, p_order_id,
      p_tax_mode, p_currency, p_gross_amount, p_taxable_value,
      coalesce(p_cgst, 0), coalesce(p_sgst, 0), coalesce(p_igst, 0), p_fx_rate,
      p_buyer_name, p_buyer_country, p_buyer_state, p_buyer_state_code, p_buyer_gstin, p_line_items
    ) returning * into v_row;
  exception when unique_violation then
    -- Lost a race on payment_id — return the row that won (no number burned;
    -- we have not incremented the counter yet).
    select * into v_row from public.invoices where payment_id = p_payment_id;
    return v_row;
  end;

  -- Only burn the number once the insert has actually succeeded.
  update public.invoice_counters set next_value = next_value + 1
    where series = p_series;

  return v_row;
end;
$$;

-- The RPC runs as its owner (service_role/postgres). Grant execute to the service
-- role only — never to anon/authenticated (grants are server-side only).
revoke all on function public.issue_invoice(
  text, text, uuid, text, text, text, text, numeric, numeric, numeric, numeric,
  numeric, numeric, text, text, text, text, text, jsonb
) from public;
