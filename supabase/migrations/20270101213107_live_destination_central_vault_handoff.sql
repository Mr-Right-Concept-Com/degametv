-- Move live destination OAuth, ingest and relay credentials to DeGame Central Vault.
-- PostgreSQL retains opaque scope UUIDs only; raw credentials never enter DB rows or RPC results.

CREATE OR REPLACE FUNCTION public.create_live_destination_oauth_state(
  p_state_hash text, p_user_id uuid, p_provider_key text, p_verifier text, p_redirect_uri text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','pg_temp'
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  IF p_state_hash !~ '^[a-f0-9]{64}$' OR p_user_id IS NULL
    OR p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$'
    OR p_verifier IS NULL OR p_verifier !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    OR p_redirect_uri !~ '^https://' THEN
    RAISE EXCEPTION 'invalid_oauth_state' USING errcode='22023';
  END IF;
  INSERT INTO public.live_destination_oauth_states(state_hash,user_id,provider_key,verifier_secret_ref,redirect_uri)
  VALUES(p_state_hash,p_user_id,p_provider_key,p_verifier::uuid,p_redirect_uri);
END;
$$;

CREATE OR REPLACE FUNCTION public.consume_live_destination_oauth_state(p_state_hash text)
RETURNS TABLE(user_id uuid, provider_key text, verifier text, redirect_uri text)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','pg_temp'
AS $$
DECLARE v_state public.live_destination_oauth_states%ROWTYPE;
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  UPDATE public.live_destination_oauth_states s
    SET consumed_at=now()
    WHERE s.state_hash=p_state_hash AND s.consumed_at IS NULL AND s.expires_at>now()
    RETURNING s.* INTO v_state;
  IF NOT FOUND THEN RAISE EXCEPTION 'oauth_state_invalid_or_consumed' USING errcode='22023'; END IF;
  RETURN QUERY SELECT v_state.user_id,v_state.provider_key,v_state.verifier_secret_ref::text,v_state.redirect_uri;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_live_destination_connection(
  p_user_id uuid, p_provider_key text, p_external_account_id text, p_external_account_name text,
  p_scopes text[], p_access_token text, p_refresh_token text, p_token_type text, p_expires_at timestamptz
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','pg_temp'
AS $$
DECLARE v_id uuid; v_access_ref uuid; v_refresh_ref uuid;
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  IF p_user_id IS NULL OR p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$'
    OR nullif(trim(p_external_account_id),'') IS NULL
    OR p_access_token IS NULL OR p_access_token !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    OR (nullif(trim(p_refresh_token),'') IS NOT NULL AND (p_refresh_token !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' OR p_refresh_token <> p_access_token))
    OR coalesce(array_length(p_scopes,1),0)>100 THEN
    RAISE EXCEPTION 'invalid_live_destination_connection' USING errcode='22023';
  END IF;
  v_access_ref := p_access_token::uuid;
  v_refresh_ref := nullif(p_refresh_token,'')::uuid;
  SELECT id INTO v_id FROM public.live_destination_connections
    WHERE user_id=p_user_id AND provider_key=p_provider_key AND external_account_id=p_external_account_id
    FOR UPDATE;
  IF v_id IS NULL THEN
    INSERT INTO public.live_destination_connections(
      user_id,provider_key,external_account_id,external_account_name,granted_scopes,
      access_token_secret_ref,refresh_token_secret_ref,token_type,token_expires_at,last_verified_at
    ) VALUES(p_user_id,p_provider_key,p_external_account_id,p_external_account_name,coalesce(p_scopes,'{}'),
      v_access_ref,v_refresh_ref,coalesce(nullif(p_token_type,''),'Bearer'),p_expires_at,now())
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.live_destination_connections SET external_account_name=coalesce(p_external_account_name,external_account_name),
      granted_scopes=coalesce(p_scopes,granted_scopes),access_token_secret_ref=v_access_ref,
      refresh_token_secret_ref=v_refresh_ref,token_type=coalesce(nullif(p_token_type,''),'Bearer'),
      token_expires_at=p_expires_at,connection_status='connected',last_verified_at=now(),updated_at=now()
      WHERE id=v_id AND user_id=p_user_id;
  END IF;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.disconnect_live_destination_connection(p_connection_id uuid,p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','pg_temp'
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  UPDATE public.live_destination_connections SET access_token_secret_ref=NULL,refresh_token_secret_ref=NULL,
    connection_status='revoked',updated_at=now()
  WHERE id=p_connection_id AND user_id=p_user_id AND connection_status='connected';
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_live_destination_session_target(
  p_user_id uuid,p_session_id uuid,p_connection_id uuid,p_provider_key text,
  p_external_destination_id text,p_provider_status text,
  p_ingest_url text DEFAULT NULL,p_stream_key text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','pg_temp'
AS $$
DECLARE v_id uuid; v_ingest_ref uuid; v_key_ref uuid;
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  IF p_user_id IS NULL OR p_session_id IS NULL OR p_connection_id IS NULL
    OR p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$' OR nullif(trim(p_external_destination_id),'') IS NULL
    OR (nullif(trim(p_ingest_url),'') IS NOT NULL AND p_ingest_url !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
    OR (nullif(trim(p_stream_key),'') IS NOT NULL AND (p_stream_key !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' OR p_stream_key <> p_ingest_url))
    OR ((nullif(trim(p_ingest_url),'') IS NULL) <> (nullif(trim(p_stream_key),'') IS NULL)) THEN
    RAISE EXCEPTION 'invalid_destination_target' USING errcode='22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.live_destination_connections c
    WHERE c.id=p_connection_id AND c.user_id=p_user_id AND c.connection_status='connected')
    OR NOT EXISTS (SELECT 1 FROM public.live_broadcast_sessions s
      WHERE s.id=p_session_id AND (s.created_by=p_user_id OR s.creator_id=p_user_id)) THEN
    RAISE EXCEPTION 'destination_owner_mismatch' USING errcode='42501';
  END IF;
  v_ingest_ref := nullif(p_ingest_url,'')::uuid;
  v_key_ref := nullif(p_stream_key,'')::uuid;
  SELECT id INTO v_id FROM public.live_destination_session_targets
    WHERE session_id=p_session_id AND connection_id=p_connection_id FOR UPDATE;
  IF v_id IS NULL THEN
    INSERT INTO public.live_destination_session_targets(
      user_id,session_id,connection_id,provider_key,external_destination_id,
      ingest_url_secret_ref,stream_key_secret_ref,provider_status,last_verified_at
    ) VALUES(p_user_id,p_session_id,p_connection_id,p_provider_key,p_external_destination_id,
      v_ingest_ref,v_key_ref,p_provider_status,now())
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.live_destination_session_targets SET
      external_destination_id=p_external_destination_id,ingest_url_secret_ref=v_ingest_ref,
      stream_key_secret_ref=v_key_ref,provider_status=p_provider_status,
      target_status='provisioned',last_verified_at=now(),updated_at=now()
    WHERE id=v_id AND user_id=p_user_id;
  END IF;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_live_destination_session_target(
  p_target_id uuid,p_user_id uuid,p_target_status text,p_provider_status text
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','pg_temp'
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  IF p_target_status NOT IN ('provisioned','relay_pending','relaying','live','ended','error') THEN
    RAISE EXCEPTION 'invalid_destination_target_status' USING errcode='22023';
  END IF;
  UPDATE public.live_destination_session_targets SET target_status=p_target_status,
    provider_status=p_provider_status,last_verified_at=now(),updated_at=now(),
    ingest_url_secret_ref=CASE WHEN p_target_status='ended' THEN NULL ELSE ingest_url_secret_ref END,
    stream_key_secret_ref=CASE WHEN p_target_status='ended' THEN NULL ELSE stream_key_secret_ref END
  WHERE id=p_target_id AND user_id=p_user_id;
  RETURN FOUND;
END;
$$;

-- No Edge Function may retrieve provider or creator credentials from Supabase Vault.
DROP FUNCTION IF EXISTS public.get_live_destination_provider_secrets(text);
DROP FUNCTION IF EXISTS public.get_live_destination_connection_secrets(uuid,uuid);
DROP FUNCTION IF EXISTS public.get_live_destination_session_target_secrets(uuid);
DROP FUNCTION IF EXISTS public.get_live_relay_provider_secrets(text);

COMMENT ON COLUMN public.live_destination_oauth_states.verifier_secret_ref IS
  'Opaque DeGame Central Vault scope UUID; not a secret value or a Supabase Vault object id.';
COMMENT ON COLUMN public.live_destination_connections.access_token_secret_ref IS
  'Opaque DeGame Central Vault bundle-scope UUID; access and refresh token bytes exist only in Central Vault.';
COMMENT ON COLUMN public.live_destination_connections.refresh_token_secret_ref IS
  'Opaque DeGame Central Vault bundle-scope UUID shared with access_token_secret_ref when a refresh token exists.';
COMMENT ON COLUMN public.live_destination_session_targets.ingest_url_secret_ref IS
  'Opaque DeGame Central Vault target-bundle scope UUID; ingest URL and stream key bytes exist only in Central Vault.';
COMMENT ON COLUMN public.live_destination_session_targets.stream_key_secret_ref IS
  'Opaque DeGame Central Vault target-bundle scope UUID shared with ingest_url_secret_ref.';

REVOKE ALL ON FUNCTION public.create_live_destination_oauth_state(text,uuid,text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.consume_live_destination_oauth_state(text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.save_live_destination_connection(uuid,text,text,text,text[],text,text,text,timestamptz) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.disconnect_live_destination_connection(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.save_live_destination_session_target(uuid,uuid,uuid,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.update_live_destination_session_target(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.create_live_destination_oauth_state(text,uuid,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.consume_live_destination_oauth_state(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.save_live_destination_connection(uuid,text,text,text,text[],text,text,text,timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.disconnect_live_destination_connection(uuid,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.save_live_destination_session_target(uuid,uuid,uuid,text,text,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.update_live_destination_session_target(uuid,uuid,text,text) TO service_role;
