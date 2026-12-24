-- Secure per-creator OAuth connection state and token references for external live destinations.
-- Commit-only: do not apply to production until the migration ledger and rollout approval are reconciled.
-- Raw OAuth tokens and PKCE verifiers are stored only in Supabase Vault; browser roles have no table access.

CREATE TABLE IF NOT EXISTS public.live_destination_oauth_states (
  state_hash text PRIMARY KEY CHECK (state_hash ~ '^[a-f0-9]{64}$'),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_key text NOT NULL CHECK (provider_key ~ '^[a-z][a-z0-9_-]{1,63}$'),
  verifier_secret_ref uuid NOT NULL,
  redirect_uri text NOT NULL CHECK (redirect_uri ~ '^https://'),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 minutes'),
  consumed_at timestamptz,
  CHECK (expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS live_destination_oauth_states_expiry_idx
  ON public.live_destination_oauth_states(expires_at) WHERE consumed_at IS NULL;

CREATE TABLE IF NOT EXISTS public.live_destination_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_key text NOT NULL CHECK (provider_key ~ '^[a-z][a-z0-9_-]{1,63}$'),
  external_account_id text NOT NULL CHECK (length(external_account_id) BETWEEN 1 AND 256),
  external_account_name text,
  granted_scopes text[] NOT NULL DEFAULT '{}',
  access_token_secret_ref uuid,
  refresh_token_secret_ref uuid,
  token_type text NOT NULL DEFAULT 'Bearer',
  token_expires_at timestamptz,
  connection_status text NOT NULL DEFAULT 'connected'
    CHECK (connection_status IN ('connected','expired','revoked','error')),
  connected_at timestamptz NOT NULL DEFAULT now(),
  last_verified_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider_key, external_account_id)
);

CREATE INDEX IF NOT EXISTS live_destination_connections_owner_idx
  ON public.live_destination_connections(user_id, connection_status, provider_key);

ALTER TABLE public.live_destination_oauth_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_destination_oauth_states FORCE ROW LEVEL SECURITY;
ALTER TABLE public.live_destination_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_destination_connections FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.live_destination_oauth_states FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.live_destination_connections FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_destination_oauth_states TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_destination_connections TO service_role;

CREATE OR REPLACE FUNCTION public.create_live_destination_oauth_state(
  p_state_hash text, p_user_id uuid, p_provider_key text, p_verifier text, p_redirect_uri text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','vault','pg_temp'
AS $$
DECLARE v_ref uuid;
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  IF p_state_hash !~ '^[a-f0-9]{64}$' OR p_user_id IS NULL
    OR p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$'
    OR p_verifier !~ '^[A-Za-z0-9._~-]{43,128}$'
    OR p_redirect_uri !~ '^https://' THEN
    RAISE EXCEPTION 'invalid_oauth_state' USING errcode='22023';
  END IF;
  v_ref := vault.create_secret(p_verifier, 'degame-live-oauth-verifier-'||p_state_hash, 'One-time PKCE verifier', null);
  INSERT INTO public.live_destination_oauth_states(state_hash,user_id,provider_key,verifier_secret_ref,redirect_uri)
  VALUES(p_state_hash,p_user_id,p_provider_key,v_ref,p_redirect_uri);
END;
$$;

CREATE OR REPLACE FUNCTION public.consume_live_destination_oauth_state(p_state_hash text)
RETURNS TABLE(user_id uuid, provider_key text, verifier text, redirect_uri text)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','vault','pg_temp'
AS $$
DECLARE v_state public.live_destination_oauth_states%ROWTYPE;
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  UPDATE public.live_destination_oauth_states s
    SET consumed_at=now()
    WHERE s.state_hash=p_state_hash AND s.consumed_at IS NULL AND s.expires_at>now()
    RETURNING s.* INTO v_state;
  IF NOT FOUND THEN RAISE EXCEPTION 'oauth_state_invalid_or_consumed' USING errcode='22023'; END IF;
  RETURN QUERY SELECT v_state.user_id,v_state.provider_key,d.decrypted_secret,v_state.redirect_uri
    FROM vault.decrypted_secrets d WHERE d.id=v_state.verifier_secret_ref;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_live_destination_connection(
  p_user_id uuid, p_provider_key text, p_external_account_id text, p_external_account_name text,
  p_scopes text[], p_access_token text, p_refresh_token text, p_token_type text, p_expires_at timestamptz
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','vault','pg_temp'
AS $$
DECLARE v_id uuid; v_access_ref uuid; v_refresh_ref uuid; v_old_access uuid; v_old_refresh uuid;
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  IF p_user_id IS NULL OR p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$'
    OR nullif(trim(p_external_account_id),'') IS NULL OR nullif(trim(p_access_token),'') IS NULL
    OR coalesce(array_length(p_scopes,1),0)>100 THEN
    RAISE EXCEPTION 'invalid_live_destination_connection' USING errcode='22023';
  END IF;
  SELECT id,access_token_secret_ref,refresh_token_secret_ref INTO v_id,v_old_access,v_old_refresh
    FROM public.live_destination_connections
    WHERE user_id=p_user_id AND provider_key=p_provider_key AND external_account_id=p_external_account_id
    FOR UPDATE;
  v_access_ref := vault.create_secret(p_access_token,'degame-live-access-'||p_provider_key||'-'||p_user_id,'Creator live destination access token',null);
  IF nullif(trim(p_refresh_token),'') IS NOT NULL THEN
    v_refresh_ref := vault.create_secret(p_refresh_token,'degame-live-refresh-'||p_provider_key||'-'||p_user_id,'Creator live destination refresh token',null);
  END IF;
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
      WHERE id=v_id;
  END IF;
  -- Retire superseded token values in Vault; never leave old live credentials usable.
  IF v_old_access IS NOT NULL THEN PERFORM vault.update_secret(v_old_access,'retired-'||gen_random_uuid()::text,null,'Retired credential',null); END IF;
  IF v_old_refresh IS NOT NULL THEN PERFORM vault.update_secret(v_old_refresh,'retired-'||gen_random_uuid()::text,null,'Retired credential',null); END IF;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.list_my_live_destination_connections()
RETURNS TABLE(
  id uuid, provider_key text, external_account_id text, external_account_name text,
  granted_scopes text[], token_expires_at timestamptz, connection_status text,
  connected_at timestamptz, last_verified_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public','pg_temp'
AS $$
  SELECT c.id,c.provider_key,c.external_account_id,c.external_account_name,c.granted_scopes,
    c.token_expires_at,c.connection_status,c.connected_at,c.last_verified_at
  FROM public.live_destination_connections c
  WHERE c.user_id=auth.uid()
  ORDER BY c.provider_key,c.connected_at DESC;
$$;

REVOKE ALL ON FUNCTION public.create_live_destination_oauth_state(text,uuid,text,text,text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.consume_live_destination_oauth_state(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.save_live_destination_connection(uuid,text,text,text,text[],text,text,text,timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.list_my_live_destination_connections() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_live_destination_oauth_state(text,uuid,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.consume_live_destination_oauth_state(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.save_live_destination_connection(uuid,text,text,text,text[],text,text,text,timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION public.list_my_live_destination_connections() TO authenticated;


-- Service-role-only secret access used by the OAuth Edge Function.
CREATE OR REPLACE FUNCTION public.get_live_destination_provider_secrets(p_provider_key text)
RETURNS TABLE(client_secret text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public','vault','pg_temp'
AS $$
  SELECT d.decrypted_secret
  FROM public.service_provider_bindings b
  JOIN vault.decrypted_secrets d ON d.id=b.credential_secret_ref
  WHERE b.capability='live_destinations' AND b.provider_key=p_provider_key
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_live_destination_connection_secrets(p_connection_id uuid,p_user_id uuid)
RETURNS TABLE(provider_key text,external_account_id text,access_token text,refresh_token text,token_expires_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'public','vault','pg_temp'
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  RETURN QUERY
  SELECT c.provider_key,c.external_account_id,a.decrypted_secret,r.decrypted_secret,c.token_expires_at
  FROM public.live_destination_connections c
  LEFT JOIN vault.decrypted_secrets a ON a.id=c.access_token_secret_ref
  LEFT JOIN vault.decrypted_secrets r ON r.id=c.refresh_token_secret_ref
  WHERE c.id=p_connection_id AND c.user_id=p_user_id AND c.connection_status='connected';
END;
$$;

CREATE OR REPLACE FUNCTION public.disconnect_live_destination_connection(p_connection_id uuid,p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','vault','pg_temp'
AS $$
DECLARE v_access uuid; v_refresh uuid;
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  SELECT access_token_secret_ref,refresh_token_secret_ref INTO v_access,v_refresh
    FROM public.live_destination_connections
    WHERE id=p_connection_id AND user_id=p_user_id FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF v_access IS NOT NULL THEN PERFORM vault.update_secret(v_access,'revoked-'||gen_random_uuid()::text,null,'Revoked live destination token',null); END IF;
  IF v_refresh IS NOT NULL THEN PERFORM vault.update_secret(v_refresh,'revoked-'||gen_random_uuid()::text,null,'Revoked live destination refresh token',null); END IF;
  UPDATE public.live_destination_connections SET access_token_secret_ref=NULL,refresh_token_secret_ref=NULL,
    connection_status='revoked',updated_at=now() WHERE id=p_connection_id AND user_id=p_user_id;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.get_live_destination_provider_secrets(text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.get_live_destination_connection_secrets(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.disconnect_live_destination_connection(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.get_live_destination_provider_secrets(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_live_destination_connection_secrets(uuid,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.disconnect_live_destination_connection(uuid,uuid) TO service_role;


-- Per-session destination resources are not live until a media relay and the platform
-- both confirm the stream. This table records only provider-provisioned resources.
CREATE TABLE IF NOT EXISTS public.live_destination_session_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.live_broadcast_sessions(id) ON DELETE CASCADE,
  connection_id uuid NOT NULL REFERENCES public.live_destination_connections(id) ON DELETE CASCADE,
  provider_key text NOT NULL CHECK (provider_key ~ '^[a-z][a-z0-9_-]{1,63}$'),
  external_destination_id text NOT NULL,
  ingest_url_secret_ref uuid,
  stream_key_secret_ref uuid,
  relay_id text,
  relay_provider_key text,
  provider_status text,
  target_status text NOT NULL DEFAULT 'provisioned'
    CHECK (target_status IN ('provisioned','relay_pending','relaying','live','ended','error')),
  last_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id,connection_id)
);
CREATE INDEX IF NOT EXISTS live_destination_session_targets_owner_idx
  ON public.live_destination_session_targets(user_id,session_id,target_status);
ALTER TABLE public.live_destination_session_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_destination_session_targets FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.live_destination_session_targets FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.live_destination_session_targets TO service_role;

CREATE OR REPLACE FUNCTION public.save_live_destination_session_target(
  p_user_id uuid,p_session_id uuid,p_connection_id uuid,p_provider_key text,
  p_external_destination_id text,p_provider_status text,
  p_ingest_url text DEFAULT NULL,p_stream_key text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','vault','pg_temp'
AS $$
DECLARE v_id uuid; v_ingest_ref uuid; v_key_ref uuid; v_old_ingest uuid; v_old_key uuid;
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  IF p_user_id IS NULL OR p_session_id IS NULL OR p_connection_id IS NULL
    OR p_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$' OR nullif(trim(p_external_destination_id),'') IS NULL
    OR (p_ingest_url IS NOT NULL AND (length(p_ingest_url)>2048 OR p_ingest_url !~ '^rtmps?://|^https://'))
    OR (p_stream_key IS NOT NULL AND (length(p_stream_key)>4096 OR p_stream_key ~ '[\r\n]')) THEN
    RAISE EXCEPTION 'invalid_destination_target' USING errcode='22023';
  END IF;
  SELECT id,ingest_url_secret_ref,stream_key_secret_ref INTO v_id,v_old_ingest,v_old_key
    FROM public.live_destination_session_targets
    WHERE session_id=p_session_id AND connection_id=p_connection_id FOR UPDATE;
  IF nullif(trim(p_ingest_url),'') IS NOT NULL THEN
    v_ingest_ref:=vault.create_secret(p_ingest_url,'degame-live-ingest-'||p_provider_key||'-'||p_session_id,'External live destination ingest URL',null);
  END IF;
  IF nullif(trim(p_stream_key),'') IS NOT NULL THEN
    v_key_ref:=vault.create_secret(p_stream_key,'degame-live-stream-key-'||p_provider_key||'-'||p_session_id,'External live destination stream key',null);
  END IF;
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
    WHERE id=v_id;
  END IF;
  IF v_old_ingest IS NOT NULL THEN PERFORM vault.update_secret(v_old_ingest,'retired-'||gen_random_uuid()::text,null,'Retired ingest URL',null); END IF;
  IF v_old_key IS NOT NULL THEN PERFORM vault.update_secret(v_old_key,'retired-'||gen_random_uuid()::text,null,'Retired stream key',null); END IF;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.list_my_live_destination_session_targets(p_session_id uuid DEFAULT NULL)
RETURNS TABLE(
  id uuid,session_id uuid,connection_id uuid,provider_key text,external_destination_id text,
  provider_status text,target_status text,relay_id text,relay_provider_key text,last_verified_at timestamptz,created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public','pg_temp'
AS $$
  SELECT t.id,t.session_id,t.connection_id,t.provider_key,t.external_destination_id,
    t.provider_status,t.target_status,t.relay_id,t.relay_provider_key,t.last_verified_at,t.created_at
  FROM public.live_destination_session_targets t
  WHERE t.user_id=auth.uid() AND (p_session_id IS NULL OR t.session_id=p_session_id)
  ORDER BY t.created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.update_live_destination_session_target(
  p_target_id uuid,p_user_id uuid,p_target_status text,p_provider_status text
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','vault','pg_temp'
AS $$
DECLARE v_ingest uuid; v_key uuid;
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  IF p_target_status NOT IN ('provisioned','relay_pending','relaying','live','ended','error') THEN
    RAISE EXCEPTION 'invalid_destination_target_status' USING errcode='22023';
  END IF;
  SELECT ingest_url_secret_ref,stream_key_secret_ref INTO v_ingest,v_key
    FROM public.live_destination_session_targets WHERE id=p_target_id AND user_id=p_user_id FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF p_target_status='ended' THEN
    IF v_ingest IS NOT NULL THEN PERFORM vault.update_secret(v_ingest,'retired-'||gen_random_uuid()::text,null,'Retired ingest URL',null); END IF;
    IF v_key IS NOT NULL THEN PERFORM vault.update_secret(v_key,'retired-'||gen_random_uuid()::text,null,'Retired stream key',null); END IF;
  END IF;
  UPDATE public.live_destination_session_targets SET target_status=p_target_status,
    provider_status=p_provider_status,last_verified_at=now(),updated_at=now(),
    ingest_url_secret_ref=CASE WHEN p_target_status='ended' THEN NULL ELSE ingest_url_secret_ref END,
    stream_key_secret_ref=CASE WHEN p_target_status='ended' THEN NULL ELSE stream_key_secret_ref END
  WHERE id=p_target_id AND user_id=p_user_id;
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_live_destination_session_target_secrets(p_target_id uuid)
RETURNS TABLE(ingest_url text,stream_key text)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'public','vault','pg_temp'
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  RETURN QUERY SELECT i.decrypted_secret,k.decrypted_secret
  FROM public.live_destination_session_targets t
  LEFT JOIN vault.decrypted_secrets i ON i.id=t.ingest_url_secret_ref
  LEFT JOIN vault.decrypted_secrets k ON k.id=t.stream_key_secret_ref
  WHERE t.id=p_target_id AND t.target_status IN ('provisioned','relay_pending','relaying','live');
END;
$$;

REVOKE ALL ON FUNCTION public.save_live_destination_session_target(uuid,uuid,uuid,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.list_my_live_destination_session_targets(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.update_live_destination_session_target(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_live_destination_session_target(uuid,uuid,uuid,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.list_my_live_destination_session_targets(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_live_destination_session_target(uuid,uuid,text,text) TO service_role;
REVOKE ALL ON FUNCTION public.get_live_destination_session_target_secrets(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.get_live_destination_session_target_secrets(uuid) TO service_role;


CREATE OR REPLACE FUNCTION public.get_live_relay_provider_secrets(p_provider_key text)
RETURNS TABLE(relay_credential text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public','vault','pg_temp'
AS $$
  SELECT d.decrypted_secret
  FROM public.service_provider_bindings b
  JOIN vault.decrypted_secrets d ON d.id=b.credential_secret_ref
  WHERE b.capability='live_relay' AND b.provider_key=p_provider_key
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.set_live_destination_relay_state(
  p_target_id uuid,p_user_id uuid,p_relay_id text,p_relay_provider_key text,
  p_target_status text,p_provider_status text
) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public','pg_temp'
AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN RAISE EXCEPTION 'service_role_required' USING errcode='42501'; END IF;
  IF p_target_status NOT IN ('provisioned','relaying','live','error','ended') THEN
    RAISE EXCEPTION 'invalid_destination_relay_status' USING errcode='22023';
  END IF;
  IF p_target_status IN ('relaying','live') AND (nullif(trim(p_relay_id),'') IS NULL OR p_relay_provider_key !~ '^[a-z][a-z0-9_-]{1,63}$') THEN
    RAISE EXCEPTION 'relay_identity_required' USING errcode='22023';
  END IF;
  UPDATE public.live_destination_session_targets SET
    relay_id=CASE WHEN p_target_status IN ('relaying','live') THEN p_relay_id WHEN p_target_status IN ('provisioned','ended') THEN NULL ELSE relay_id END,
    relay_provider_key=CASE WHEN p_target_status IN ('relaying','live') THEN p_relay_provider_key WHEN p_target_status IN ('provisioned','ended') THEN NULL ELSE relay_provider_key END,
    target_status=p_target_status,provider_status=p_provider_status,last_verified_at=now(),updated_at=now()
  WHERE id=p_target_id AND user_id=p_user_id;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.get_live_relay_provider_secrets(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.get_live_relay_provider_secrets(text) TO service_role;
REVOKE ALL ON FUNCTION public.set_live_destination_relay_state(uuid,uuid,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.set_live_destination_relay_state(uuid,uuid,text,text,text,text) TO service_role;
