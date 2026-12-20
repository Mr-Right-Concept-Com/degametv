DO $migration$
DECLARE
  v_table record;
  v_name text;
BEGIN
  FOR v_table IN
    SELECT c.oid::regclass AS relation
    FROM pg_class c
    JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relkind IN ('r','p')
  LOOP
    IF has_table_privilege('anon',v_table.relation,'TRUNCATE')
       OR has_table_privilege('anon',v_table.relation,'REFERENCES')
       OR has_table_privilege('anon',v_table.relation,'TRIGGER')
       OR has_table_privilege('authenticated',v_table.relation,'TRUNCATE')
       OR has_table_privilege('authenticated',v_table.relation,'REFERENCES')
       OR has_table_privilege('authenticated',v_table.relation,'TRIGGER') THEN
      EXECUTE format('REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE %s FROM anon, authenticated',v_table.relation);
    END IF;
    IF has_table_privilege('anon',v_table.relation,'TRUNCATE')
       OR has_table_privilege('anon',v_table.relation,'REFERENCES')
       OR has_table_privilege('anon',v_table.relation,'TRIGGER')
       OR has_table_privilege('authenticated',v_table.relation,'TRUNCATE')
       OR has_table_privilege('authenticated',v_table.relation,'REFERENCES')
       OR has_table_privilege('authenticated',v_table.relation,'TRIGGER') THEN
      RAISE EXCEPTION 'structural client privilege on % is inherited from another role; refusing to continue',v_table.relation;
    END IF;
  END LOOP;
  FOREACH v_name IN ARRAY ARRAY['payments','payment_gateways','tickets','screening_tickets'] LOOP
    IF to_regclass(format('public.%I',v_name)) IS NULL THEN
      RAISE EXCEPTION 'public.% is missing; refusing privilege reconciliation',v_name;
    END IF;
    EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM anon',v_name);
  END LOOP;
  IF NOT has_table_privilege('anon','public.creator_gift_catalog','SELECT') THEN
    RAISE EXCEPTION 'public creator gift catalogue read is missing; refusing to continue';
  END IF;
END
$migration$;