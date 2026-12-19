-- Forward-only: let personal-wallet orders be stored with the payment mode the
-- wallet purchase and refund functions already write and require ('wallet').
-- Before this, guest_payment_orders/live_payment_orders accepted only
-- 'test'/'live', so wallet purchases could not be recorded and
-- refund_personal_wallet_ticket always refused with not_a_wallet_ticket.
-- Guarded against drift: an unexpected constraint or function definition aborts.
DO $migration$
DECLARE
  v_table text;
  v_name text;
  v_definition text;
  v_expected constant text := $c$CHECK ((provider_mode = ANY (ARRAY['test'::text, 'live'::text])))$c$;
BEGIN
  SELECT pg_get_functiondef('public.refund_personal_wallet_ticket(uuid,text)'::regprocedure) INTO v_definition;
  IF position($f$v_order.provider_mode<>'wallet'$f$ IN v_definition)=0
     OR position($f$v_live_order.provider_mode<>'wallet'$f$ IN v_definition)=0 THEN
    RAISE EXCEPTION 'refund_personal_wallet_ticket source drift; refusing payment mode reconciliation';
  END IF;

  FOREACH v_table IN ARRAY ARRAY['guest_payment_orders','live_payment_orders'] LOOP
    v_name := v_table||'_provider_mode_check';
    SELECT pg_get_constraintdef(c.oid) INTO v_definition
      FROM pg_constraint c
     WHERE c.conrelid=format('public.%I',v_table)::regclass AND c.conname=v_name;
    IF v_definition IS NULL THEN
      RAISE EXCEPTION '% is missing; refusing payment mode reconciliation', v_name;
    END IF;
    IF position($w$'wallet'$w$ IN v_definition)>0 THEN
      CONTINUE; -- already reconciled
    END IF;
    IF v_definition<>v_expected THEN
      RAISE EXCEPTION '% definition drift: %', v_name, v_definition;
    END IF;
    EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT %I', v_table, v_name);
    EXECUTE format(
      'ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (provider_mode = ANY (ARRAY[''test''::text, ''live''::text, ''wallet''::text]))',
      v_table, v_name);
    -- The wallet mode belongs to the internal personal-wallet rail only, so an
    -- external provider order can never be refunded into a wallet balance.
    EXECUTE format(
      'ALTER TABLE public.%I ADD CONSTRAINT %I CHECK (provider_mode <> ''wallet'' OR provider = ''personal_wallet'')',
      v_table, v_table||'_wallet_mode_provider_check');
  END LOOP;
END
$migration$;