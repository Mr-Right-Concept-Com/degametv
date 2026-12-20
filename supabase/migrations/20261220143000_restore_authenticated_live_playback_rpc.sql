-- The live playback edge handler validates the viewer with Auth and calls this
-- owner-scoped SECURITY DEFINER RPC using that viewer JWT. Restore only the
-- authenticated grant removed by the broad SECURITY DEFINER hardening pass.
-- The function itself derives auth.uid(), locks the viewer's own ticket and
-- enforces event, territory, expiry and concurrency constraints.
REVOKE ALL ON FUNCTION public.authorize_screening_ticket_playback(uuid,text,text,text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.authorize_screening_ticket_playback(uuid,text,text,text)
  TO authenticated;
