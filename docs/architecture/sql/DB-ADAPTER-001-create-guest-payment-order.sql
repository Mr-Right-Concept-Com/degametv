-- SUPERSEDED PROPOSAL — do not apply. Current checkout uses create_guest_payment_order_v3; the legacy create_guest_payment_order RPC has no current source caller and is retired by the forward-only DB-ADAPTER-003 proposal. This file is retained as historical design context only.
-- PROPOSAL ONLY — not a Supabase migration and not applied to the linked project.
-- Target: replace the named-provider allowlist in public.create_guest_payment_order.
-- Keep the current service-role guard, screening ownership/status checks, ticket insert and guest order insert.
-- Currency remains restricted to NGN/USD in this slice because the current price snapshot divides minor units by 100.
-- Move currency exponent/support policy to the canonical currency registry in a separate reviewed slice.

create or replace function public.create_guest_payment_order(
  p_provider text,
  p_reference text,
  p_screening_id uuid,
  p_tenant_id uuid,
  p_email text,
  p_amount_minor bigint,
  p_currency text,
  p_location text,
  p_ticket_code text,
  p_watch_code text
)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_ticket uuid;
  v_role text := current_setting('request.jwt.claim.role', true);
  v_lifecycle text;
  v_provider text := lower(trim(p_provider));
  v_currency text := upper(trim(p_currency));
begin
  if v_role <> 'service_role' then
    raise exception 'forbidden';
  end if;

  if p_amount_minor <= 0 or v_currency not in ('NGN', 'USD') then
    raise exception 'invalid_order';
  end if;

  -- Opaque capability binding check: no provider names or vendor-specific SQL branches.
  if not exists (
    select 1
    from public.service_provider_bindings b
    where b.capability = 'payments'
      and b.provider_key = v_provider
      and b.enabled = true
      and b.health_status = 'healthy'
      and b.removed_at is null
      and coalesce(b.settings->'supported_currencies', '[]'::jsonb) ? v_currency
  ) then
    raise exception 'payment_provider_unavailable_or_currency_unsupported';
  end if;

  if p_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$' then
    raise exception 'invalid_email';
  end if;

  select lifecycle
    into v_lifecycle
  from public.screenings
  where id = p_screening_id
    and tenant_id = p_tenant_id
    and status = 'published';

  if not found then
    raise exception 'screening_unavailable';
  end if;

  insert into public.screening_tickets(
    tenant_id, screening_id, user_id, email, ticket_code, location, price,
    currency, addons, payment_status, payment_method, payment_reference,
    watch_code, ticket_kind
  )
  values (
    p_tenant_id, p_screening_id, null, lower(trim(p_email)), p_ticket_code,
    p_location, p_amount_minor::numeric / 100, v_currency, '[]'::jsonb,
    'pending', v_provider, p_reference, p_watch_code,
    case when v_lifecycle = 'replay' then 'replay' else 'live' end
  )
  returning id into v_ticket;

  insert into public.guest_payment_orders(
    ticket_id, provider, provider_reference, email, amount_minor, currency
  )
  values (
    v_ticket, v_provider, p_reference, lower(trim(p_email)),
    p_amount_minor, v_currency
  );

  return v_ticket;
end;
$function$;
