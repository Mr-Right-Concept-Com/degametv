-- Enable Postgres Changes for every currently existing public table subscribed
-- by src/services/realtimeUpdateService.ts. Keep this migration idempotent so
-- environments with a partially configured publication can safely apply it.
DO $migration$
DECLARE
  v_table text;
  v_tables text[] := ARRAY[
    'content',
    'creator_onboarding_drafts',
    'events',
    'feature_flags',
    'filmmaker_submissions',
    'pages',
    'platform_settings',
    'profiles',
    'screening_tickets',
    'studio_accounts',
    'tickets',
    'user_roles'
  ];
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) THEN
    RAISE EXCEPTION 'required_publication_missing: supabase_realtime';
  END IF;

  FOREACH v_table IN ARRAY v_tables LOOP
    IF to_regclass(format('public.%I', v_table)) IS NOT NULL
       AND NOT EXISTS (
         SELECT 1
         FROM pg_publication_tables
         WHERE pubname = 'supabase_realtime'
           AND schemaname = 'public'
           AND tablename = v_table
       ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
    END IF;
  END LOOP;
END;
$migration$;
