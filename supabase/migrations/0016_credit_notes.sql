-- 0016_credit_notes.sql (Session A — refunds)
--
-- Under GST a refund against a tax invoice requires a CREDIT NOTE (you cannot
-- simply reverse the payment and leave the invoice standing — the invoice already
-- reported output tax). Credit notes mirror invoices, draw from their own series
-- RMR/CN/26-27, reference the original invoice, and can never exceed it.
--
-- Idempotent + additive; applied via scripts/apply-sql.ts.

-- Seed the credit-note counter series.
insert into public.invoice_counters (series) values ('RMR/CN/26-27')
  on conflict (series) do nothing;

create table if not exists public.credit_notes (
  id                 uuid primary key default gen_random_uuid(),
  credit_note_no     text unique not null,
  series             text not null,
  seq                bigint not null,
  user_id            uuid references auth.users(id) on delete set null,
  payment_id         text unique not null,        -- one credit note per payment (idempotency key)
  original_invoice_no text not null,
  reason             text,
  tax_mode           text not null check (tax_mode in ('CGST_SGST','IGST','EXPORT')),
  currency           text not null check (currency in ('INR','USD')),
  gross_amount       numeric(12,2) not null,
  taxable_value      numeric(12,2) not null,
  cgst               numeric(12,2) not null default 0,
  sgst               numeric(12,2) not null default 0,
  igst               numeric(12,2) not null default 0,
  fx_rate            numeric(12,4),
  fx_is_fallback     boolean not null default false,
  buyer_name         text,
  buyer_country      text,
  buyer_state        text,
  buyer_state_code   text,
  buyer_gstin        text,
  line_items         jsonb not null,
  created_at         timestamptz not null default now(),
  unique (series, seq),
  constraint credit_notes_foots
    check (round(taxable_value + cgst + sgst + igst, 2) = round(gross_amount, 2)),
  constraint credit_notes_export_shape
    check (tax_mode <> 'EXPORT'
           or (cgst = 0 and sgst = 0 and igst = 0 and fx_rate is not null))
);

create index if not exists credit_notes_user_idx on public.credit_notes (user_id);

-- RLS: a user may read their OWN credit notes; no client writes.
alter table public.credit_notes enable row level security;
drop policy if exists credit_notes_select_own on public.credit_notes;
create policy credit_notes_select_own on public.credit_notes
  for select using (auth.uid() = user_id);

-- issue_credit_note — atomic + idempotent by payment_id, and it can NEVER exceed
-- the original invoice amount (enforced against the referenced invoice).
create or replace function public.issue_credit_note(p jsonb)
returns public.credit_notes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment_id text := p->>'payment_id';
  v_existing   public.credit_notes;
  v_inv_gross  numeric;
  v_seq        bigint;
  v_no         text;
  v_row        public.credit_notes;
begin
  -- Idempotency: one credit note per payment.
  select * into v_existing from public.credit_notes where payment_id = v_payment_id;
  if found then
    return v_existing;
  end if;

  -- The original invoice must exist and the credit can't exceed it.
  select gross_amount into v_inv_gross from public.invoices
    where invoice_no = p->>'original_invoice_no';
  if v_inv_gross is null then
    raise exception 'unknown original invoice: %', p->>'original_invoice_no';
  end if;
  if (p->>'gross')::numeric > v_inv_gross + 0.001 then
    raise exception 'credit note (%) exceeds original invoice (%)',
      (p->>'gross')::numeric, v_inv_gross;
  end if;

  -- Allocate from the credit-note series under a row lock.
  select next_value into v_seq from public.invoice_counters
    where series = 'RMR/CN/26-27' for update;
  if v_seq is null then
    raise exception 'credit-note series not seeded';
  end if;
  v_no := 'RMR/CN/26-27/' || lpad(v_seq::text, greatest(4, char_length(v_seq::text)), '0');

  begin
    insert into public.credit_notes (
      credit_note_no, series, seq, user_id, payment_id, original_invoice_no, reason,
      tax_mode, currency, gross_amount, taxable_value, cgst, sgst, igst, fx_rate, fx_is_fallback,
      buyer_name, buyer_country, buyer_state, buyer_state_code, buyer_gstin, line_items
    ) values (
      v_no, 'RMR/CN/26-27', v_seq, nullif(p->>'user_id','')::uuid, v_payment_id,
      p->>'original_invoice_no', nullif(p->>'reason',''),
      p->>'tax_mode', p->>'currency', (p->>'gross')::numeric, (p->>'taxable')::numeric,
      coalesce((p->>'cgst')::numeric,0), coalesce((p->>'sgst')::numeric,0), coalesce((p->>'igst')::numeric,0),
      nullif(p->>'fx_rate','')::numeric, coalesce((p->>'fx_is_fallback')::boolean,false),
      nullif(p->>'buyer_name',''), nullif(p->>'buyer_country',''), nullif(p->>'buyer_state',''),
      nullif(p->>'buyer_state_code',''), nullif(p->>'buyer_gstin',''),
      coalesce(p->'line_items','[]'::jsonb)
    ) returning * into v_row;
  exception when unique_violation then
    select * into v_row from public.credit_notes where payment_id = v_payment_id;
    return v_row;
  end;

  update public.invoice_counters set next_value = next_value + 1 where series = 'RMR/CN/26-27';
  return v_row;
end;
$$;

revoke all on function public.issue_credit_note(jsonb) from public;
