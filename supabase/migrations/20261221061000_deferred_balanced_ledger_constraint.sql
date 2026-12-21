-- Deferred double-entry integrity constraint, isolated from schema bridge.
CREATE OR REPLACE FUNCTION public.assert_balanced_ledger_entry()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $fn$
DECLARE
  v_entry_id uuid;
  v_debits numeric;
  v_credits numeric;
  v_posting_count bigint;
BEGIN
  v_entry_id := COALESCE(NEW.entry_id,OLD.entry_id);
  SELECT COALESCE(sum(amount_minor) FILTER (WHERE side='DEBIT'),0),
         COALESCE(sum(amount_minor) FILTER (WHERE side='CREDIT'),0),
         count(*)
    INTO v_debits,v_credits,v_posting_count
    FROM public.ledger_postings
   WHERE entry_id=v_entry_id;
  IF v_posting_count < 2 OR v_debits <> v_credits THEN
    RAISE EXCEPTION 'ledger entry % is not balanced (debits %, credits %, postings %)',
      v_entry_id,v_debits,v_credits,v_posting_count
      USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_balanced_ledger_entry ON public.ledger_postings;
CREATE CONSTRAINT TRIGGER trg_balanced_ledger_entry
AFTER INSERT OR UPDATE OR DELETE ON public.ledger_postings
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION public.assert_balanced_ledger_entry();

-- Immutable posting guard is kept beside the deferred integrity trigger.
CREATE OR REPLACE FUNCTION public.reject_ledger_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $fn$
BEGIN
  RAISE EXCEPTION 'ledger postings are immutable - post a compensating entry' USING ERRCODE='55000';
END;
$fn$;
DROP TRIGGER IF EXISTS trg_ledger_postings_immutable ON public.ledger_postings;
CREATE TRIGGER trg_ledger_postings_immutable
BEFORE UPDATE OR DELETE ON public.ledger_postings
FOR EACH ROW EXECUTE FUNCTION public.reject_ledger_mutation();
