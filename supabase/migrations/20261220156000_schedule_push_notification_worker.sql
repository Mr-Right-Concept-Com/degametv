-- Schedule the private push outbox dispatcher at one-minute cadence.
-- The worker is safe to invoke with an empty queue and uses the Vault-backed
-- internal worker secret rather than a credential embedded in cron SQL.
DO $schedule_push_worker$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job WHERE jobname='degame-push-notification-dispatch' AND active
  ) THEN
    PERFORM cron.schedule(
      'degame-push-notification-dispatch',
      '* * * * *',
      $job$
        SELECT net.http_post(
          url := (
            SELECT (setting_value #>> '{}') || '/functions/v1/dispatch-push-notifications'
            FROM public.platform_settings
            WHERE setting_key='public_site_url'
          ),
          headers := jsonb_build_object(
            'Content-Type','application/json',
            'x-internal-worker-token',public.get_event_notification_worker_secret()
          ),
          body := jsonb_build_object('limit',50),
          timeout_milliseconds := 25000
        );
      $job$
    );
  END IF;
END;
$schedule_push_worker$;
