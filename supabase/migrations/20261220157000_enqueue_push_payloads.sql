-- Add explicit, privacy-safe push payloads to first-party event notifications.
-- Push delivery is queued only for authenticated recipients and only after the
-- native client has registered an OS-authorized device token.
BEGIN;

CREATE OR REPLACE FUNCTION public.enqueue_creator_contribution_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=public,auth,pg_temp
AS $function$
DECLARE
  v_email text;
  v_title text;
  v_name text;
BEGIN
  IF NEW.status<>'paid' OR OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;
  SELECT email INTO v_email FROM auth.users WHERE id=NEW.creator_id;
  IF v_email IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.screening_id IS NOT NULL THEN
    SELECT title INTO v_title FROM public.screenings WHERE id=NEW.screening_id;
  ELSIF NEW.live_stream_id IS NOT NULL THEN
    SELECT title INTO v_title FROM public.live_streams WHERE id=NEW.live_stream_id;
  ELSE
    SELECT title INTO v_title FROM public.content WHERE id=NEW.content_id;
  END IF;
  v_name:=CASE WHEN NEW.is_anonymous THEN 'An anonymous viewer'
    ELSE coalesce(nullif(NEW.contributor_name,''),'A viewer') END;

  INSERT INTO public.event_notification_outbox(
    tenant_id,screening_id,live_stream_id,content_id,recipient_email,recipient_user_id,
    notification_type,idempotency_key,payload,scheduled_for,status
  ) VALUES (
    NEW.tenant_id,NEW.screening_id,NEW.live_stream_id,NEW.content_id,v_email,NEW.creator_id,
    'contribution_received','contribution-paid-'||NEW.id::text,
    jsonb_build_object(
      'subject','You received a new creator contribution on DeGameTV',
      'text',v_name||' sent a contribution for '||coalesce(v_title,'your content')||'.',
      'push',jsonb_build_object(
        'title','New creator contribution',
        'body','A new contribution has arrived for your content.',
        'data',jsonb_build_object(
          'screeningId',NEW.screening_id,
          'liveStreamId',NEW.live_stream_id,
          'contentId',NEW.content_id
        )
      )
    ),
    now(),'pending'
  ) ON CONFLICT(idempotency_key) DO NOTHING;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enqueue_event_cancellation_notifications(p_screening_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=public,auth,pg_temp
AS $function$
DECLARE
  v_count integer;
BEGIN
  IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN
    RAISE EXCEPTION 'service_role_required' USING ERRCODE='42501';
  END IF;
  WITH event_row AS (
    SELECT id,tenant_id,title FROM public.screenings
    WHERE id=p_screening_id AND lifecycle='cancelled'
  ), recipients AS (
    SELECT coalesce(nullif(lower(st.email),''),lower(u.email)) AS email,st.user_id
    FROM public.screening_tickets st
    LEFT JOIN auth.users u ON u.id=st.user_id
    WHERE st.screening_id=p_screening_id AND st.payment_status IN ('completed','paid')
    UNION
    SELECT coalesce(nullif(lower(t.guest_email),''),lower(u.email)) AS email,t.user_id
    FROM public.tickets t
    LEFT JOIN auth.users u ON u.id=t.user_id
    WHERE t.metadata->>'screening_id'=p_screening_id::text
    UNION
    SELECT lower(i.invited_email),i.invited_user_id
    FROM public.event_access_invites i
    WHERE i.screening_id=p_screening_id AND i.status='accepted'
  )
  INSERT INTO public.event_notification_outbox(
    tenant_id,screening_id,recipient_email,recipient_user_id,
    notification_type,idempotency_key,payload,scheduled_for,status
  )
  SELECT e.tenant_id,e.id,r.email,r.user_id,'event_cancelled',
    'event-cancelled-'||e.id::text||'-'||md5(r.email),
    jsonb_build_object(
      'subject','Event cancelled: '||e.title,
      'text','The event "'||e.title||'" has been cancelled. Any eligible ticket refund is being processed through the original payment provider.',
      'push',jsonb_build_object(
        'title','Event cancelled',
        'body','An event you registered for has been cancelled.',
        'data',jsonb_build_object('screeningId',e.id)
      )
    ),
    now(),'pending'
  FROM event_row e CROSS JOIN recipients r
  WHERE r.email IS NOT NULL
  ON CONFLICT(idempotency_key) DO NOTHING;
  GET DIAGNOSTICS v_count=ROW_COUNT;
  RETURN v_count;
END;
$function$;

COMMIT;
