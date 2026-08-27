-- 0015_payment_grant.sql (Session A — payments)
--
-- grant_payment: the ONE atomic, idempotent DB transaction that turns a
-- server-VERIFIED payment into a plan grant + an invoice. Called only after the
-- route has verified the HMAC signature and read the authoritative amount from
-- Razorpay (M-2: the server decides, always). SECURITY DEFINER so it can write
-- profiles/lifetime_seats/invoices under RLS.
--
-- Idempotency (M-3): the payments row keyed on razorpay_payment_id is the guard.
-- A replay finds the row already present, RE-GRANTS NOTHING, issues no second
-- invoice, writes no second usage/audit row, and returns already_processed=true.
--
-- Lifetime cap: the seat increment is atomic and cap-respecting (WHERE claimed <
-- cap). If the cap is already reached the seat is NOT incremented past it; the
-- result carries lifetime_capped=true so the caller can flag it for a manual
-- refund (there is no automatic refund — BornClock bug guidance).
--
-- Input is a single jsonb payload; output is jsonb.

create or replace function public.grant_payment(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment_id   text := p->>'payment_id';
  v_user_id      uuid := nullif(p->>'user_id','')::uuid;
  v_product      text := p->>'product';           -- 'subscription' | 'lifetime'
  v_plan         text := p->>'plan';               -- 'pro' | 'unlimited'
  v_series       text := p->>'series';
  v_tax_mode     text := p->>'tax_mode';
  v_currency     text := p->>'currency';
  v_inserted     uuid;
  v_invoice_no   text;
  v_claimed      integer;
  v_capped       boolean := false;
begin
  -- 1. Idempotency guard: insert the payment; a duplicate delivery does nothing.
  insert into public.payments (
    razorpay_payment_id, user_id, subscription_id, order_id, product, amount, currency, status
  ) values (
    v_payment_id, v_user_id, nullif(p->>'subscription_id',''), nullif(p->>'order_id',''),
    v_product, (p->>'amount')::bigint, v_currency, coalesce(p->>'status','captured')
  )
  on conflict (razorpay_payment_id) do nothing
  returning id into v_inserted;

  if v_inserted is null then
    -- Already processed — return the existing invoice, grant nothing again.
    select invoice_no into v_invoice_no from public.invoices where payment_id = v_payment_id;
    return jsonb_build_object('already_processed', true, 'invoice_no', v_invoice_no);
  end if;

  -- 2. Lifetime: claim a seat atomically, never past the cap.
  if v_product = 'lifetime' then
    update public.lifetime_seats
      set claimed = claimed + 1, updated_at = now()
      where id = 'founding' and claimed < cap
      returning claimed into v_claimed;
    if v_claimed is null then
      v_capped := true; -- cap reached; do not exceed (flag for manual refund)
    end if;
  end if;

  -- 3. Grant: set the plan + subscription + place of supply on the correct key
  --    column (profiles.id = auth user id — used consistently). Skip a deleted
  --    account gracefully (0 rows, no crash).
  if v_user_id is not null then
    update public.profiles set
      plan = v_plan,
      subscription_id = nullif(p->>'subscription_id',''),
      subscription_status = nullif(p->>'subscription_status',''),
      subscription_current_period_end = nullif(p->>'period_end','')::timestamptz,
      buyer_country = coalesce(nullif(p->>'buyer_country',''), buyer_country),
      buyer_state = coalesce(nullif(p->>'buyer_state',''), buyer_state),
      buyer_state_code = coalesce(nullif(p->>'buyer_state_code',''), buyer_state_code)
    where id = v_user_id;
  end if;

  -- 4. Invoice (atomic, idempotent numbering).
  select invoice_no into v_invoice_no from public.issue_invoice(
    v_payment_id, v_series, v_user_id,
    nullif(p->>'subscription_id',''), nullif(p->>'order_id',''),
    v_tax_mode, v_currency,
    (p->>'gross')::numeric, (p->>'taxable')::numeric,
    (p->>'cgst')::numeric, (p->>'sgst')::numeric, (p->>'igst')::numeric,
    nullif(p->>'fx_rate','')::numeric,
    nullif(p->>'buyer_name',''), nullif(p->>'buyer_country',''),
    nullif(p->>'buyer_state',''), nullif(p->>'buyer_state_code',''),
    nullif(p->>'buyer_gstin',''), coalesce(p->'line_items','[]'::jsonb)
  );

  -- Record whether the fx_rate was a labelled fallback (export invoices) so the
  -- PDF can state it plainly. A no-op UPDATE on the just-issued row; harmless on
  -- a replay because we returned early above before reaching here.
  if (p->>'fx_is_fallback')::boolean is true then
    update public.invoices set fx_is_fallback = true where payment_id = v_payment_id;
  end if;

  -- 5. Meter + audit, exactly once (only reached on first processing).
  if v_user_id is not null then
    insert into public.usage_events (user_id, kind, period_month)
    values (v_user_id,
            case when v_product = 'lifetime' then 'lifetime' else 'subscription' end,
            to_char(now(), 'YYYY-MM'));
  end if;

  insert into public.audit_log (user_id, action, table_name, target_id, metadata)
  values (v_user_id, 'payment_verified', 'profiles', v_user_id,
          jsonb_build_object('payment_id', v_payment_id, 'product', v_product,
                             'plan', v_plan, 'invoice_no', v_invoice_no,
                             'lifetime_capped', v_capped));

  return jsonb_build_object(
    'already_processed', false,
    'invoice_no', v_invoice_no,
    'lifetime_capped', v_capped,
    'plan', v_plan
  );
end;
$$;

revoke all on function public.grant_payment(jsonb) from public;
