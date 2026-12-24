import { createClient } from "npm:@supabase/supabase-js@2";
import { defaultCorsHeaders } from "../_shared/cors.ts";
import {
  buildOAuthAuthorizationUrl, createOAuthChallenge, createOAuthState, createOAuthVerifier,
  exchangeOAuthCode, refreshOAuthToken, revokeOAuthToken, type OAuthProviderConfig,
} from "../_shared/live-destination-oauth.ts";
import { readPath } from "../_shared/providers/runtime.ts";
import { executeCreatorDestinationOperation, type DestinationUserOperation } from "../_shared/live-destination-user-adapter.ts";
import { executeSimulcastRelayOperation, type RelayOperation } from "../_shared/simulcast-relay-adapter.ts";

const cors = { ...defaultCorsHeaders, "Content-Type": "application/json" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const safeUrl = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password && !url.hash; }
  catch { return false; }
};
const sha256 = async (value: string) => {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  return [...bytes].map(byte => byte.toString(16).padStart(2, "0")).join("");
};
const providerConfig = (settings: Record<string, unknown>): OAuthProviderConfig => {
  if (!safeUrl(settings.oauth_authorization_url) || !safeUrl(settings.oauth_token_url)
    || !safeUrl(settings.oauth_redirect_uri) || typeof settings.oauth_client_id !== "string"
    || !Array.isArray(settings.oauth_scopes) || settings.oauth_scopes.length === 0
    || !["client_secret_post", "client_secret_basic"].includes(String(settings.oauth_token_auth_method))) throw new Error("LIVE_DESTINATION_OAUTH_NOT_CONFIGURED");
  return {
    authorization_url: settings.oauth_authorization_url, token_url: settings.oauth_token_url,
    redirect_uri: settings.oauth_redirect_uri, client_id: settings.oauth_client_id,
    scopes: settings.oauth_scopes.filter((scope): scope is string => typeof scope === "string"),
    token_auth_method: settings.oauth_token_auth_method as OAuthProviderConfig["token_auth_method"],
    ...(safeUrl(settings.oauth_revoke_url) ? { revoke_url: settings.oauth_revoke_url } : {}),
    ...(settings.oauth_revoke_auth_method === "none" || settings.oauth_revoke_auth_method === "client_secret_basic" || settings.oauth_revoke_auth_method === "client_secret_post" ? { revoke_auth_method: settings.oauth_revoke_auth_method } : {}),
  };
};
const headersForIdentity = (settings: Record<string, unknown>) => {
  const result: Record<string, string> = { Accept: "application/json" };
  const configured = settings.oauth_identity_headers;
  const clientId = typeof settings.oauth_client_id === "string" ? settings.oauth_client_id : "";
  if (configured && typeof configured === "object" && !Array.isArray(configured)) {
    for (const [key, value] of Object.entries(configured as Record<string, unknown>)) {
      if (!/^[A-Za-z0-9-]{1,64}$/.test(key) || typeof value !== "string" || /[\r\n]/.test(value)) throw new Error("LIVE_DESTINATION_IDENTITY_HEADERS_INVALID");
      result[key] = value.replaceAll("{{oauth_client_id}}", clientId);
    }
  }
  return result;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anon || !serviceKey) return json({ error: "Live destination OAuth is unavailable." }, 503);
  const service = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  if (req.method === "GET") {
    const incoming = new URL(req.url), state = incoming.searchParams.get("state") ?? "", code = incoming.searchParams.get("code") ?? "";
    if (!state || !code || incoming.searchParams.has("error")) return json({ error: "External authorization was cancelled or invalid." }, 400);
    const consumed = await service.rpc("consume_live_destination_oauth_state", { p_state_hash: await sha256(state) });
    const stateRow = Array.isArray(consumed.data) ? consumed.data[0] : null;
    if (consumed.error || !stateRow || typeof stateRow.user_id !== "string" || typeof stateRow.provider_key !== "string"
      || typeof stateRow.verifier !== "string" || typeof stateRow.redirect_uri !== "string") return json({ error: "OAuth state expired or already used." }, 400);
    const { data: binding, error: bindingError } = await service.from("service_provider_bindings").select("settings")
      .eq("capability", "live_destinations").eq("provider_key", stateRow.provider_key).eq("enabled", true).is("removed_at", null).maybeSingle();
    if (bindingError || !binding) return json({ error: "Destination provider is no longer available." }, 503);
    const settings = binding.settings as Record<string, unknown>;
    try {
      const config = providerConfig(settings);
      if (config.redirect_uri !== stateRow.redirect_uri || !safeUrl(settings.oauth_identity_url)
        || typeof settings.oauth_identity_id_path !== "string" || !settings.oauth_identity_id_path.trim()) throw new Error("LIVE_DESTINATION_IDENTITY_NOT_CONFIGURED");
      const secretResult = await service.rpc("get_live_destination_provider_secrets", { p_provider_key: stateRow.provider_key });
      const clientSecret = Array.isArray(secretResult.data) ? secretResult.data[0]?.client_secret : null;
      if (secretResult.error || typeof clientSecret !== "string" || !clientSecret) throw new Error("LIVE_DESTINATION_CLIENT_SECRET_MISSING");
      const tokens = await exchangeOAuthCode(config, { code, verifier: stateRow.verifier, clientSecret });
      const identityResponse = await fetch(settings.oauth_identity_url, {
        method: "GET", headers: { ...headersForIdentity(settings), Authorization: "Bearer " + tokens.access_token },
        redirect: "error", signal: AbortSignal.timeout(12000),
      });
      const identity: unknown = await identityResponse.json().catch(() => null);
      if (!identityResponse.ok) throw new Error("LIVE_DESTINATION_IDENTITY_LOOKUP_FAILED");
      const externalId = readPath(identity, settings.oauth_identity_id_path);
      const externalName = typeof settings.oauth_identity_name_path === "string" ? readPath(identity, settings.oauth_identity_name_path) : null;
      if (typeof externalId !== "string" && typeof externalId !== "number") throw new Error("LIVE_DESTINATION_IDENTITY_RESPONSE_INVALID");
      const saved = await service.rpc("save_live_destination_connection", {
        p_user_id: stateRow.user_id, p_provider_key: stateRow.provider_key, p_external_account_id: String(externalId),
        p_external_account_name: typeof externalName === "string" ? externalName.slice(0, 256) : null,
        p_scopes: Array.isArray(tokens.scope) ? tokens.scope : typeof tokens.scope === "string" ? tokens.scope.split(/\s+/).filter(Boolean) : config.scopes,
        p_access_token: tokens.access_token, p_refresh_token: tokens.refresh_token ?? null, p_token_type: tokens.token_type,
        p_expires_at: typeof tokens.expires_in === "number" ? new Date(Date.now() + tokens.expires_in * 1000).toISOString() : null,
      });
      if (saved.error) throw new Error("LIVE_DESTINATION_CONNECTION_SAVE_FAILED");
      if (typeof settings.oauth_success_redirect_url === "string" && safeUrl(settings.oauth_success_redirect_url)) {
        const target = new URL(settings.oauth_success_redirect_url); target.searchParams.set("destination", stateRow.provider_key); target.searchParams.set("connected", "1");
        return Response.redirect(target.toString(), 303);
      }
      return json({ connected: true, provider: stateRow.provider_key });
    } catch (error) {
      if (typeof settings.oauth_error_redirect_url === "string" && safeUrl(settings.oauth_error_redirect_url)) {
        const target = new URL(settings.oauth_error_redirect_url); target.searchParams.set("destination", stateRow.provider_key); target.searchParams.set("connected", "0");
        return Response.redirect(target.toString(), 303);
      }
      return json({ error: error instanceof Error ? error.message : "Destination connection failed." }, 400);
    }
  }

  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json({ error: "Authentication required." }, 401);
  const caller = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await caller.auth.getUser();
  if (authError || !user) return json({ error: "Authentication required." }, 401);
  const { data: creatorRole } = await service.from("user_roles").select("user_id").eq("user_id", user.id).in("role", ["creator", "super_admin"]).maybeSingle();
  if (!creatorRole) return json({ error: "Creator account access is required." }, 403);
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.action !== "string") return json({ error: "Invalid request." }, 400);

  if (body.action === "catalog") {
    const [providers, connections, targets, sessions, relayProviders] = await Promise.all([
      service.from("service_provider_bindings").select("provider_key,settings").eq("capability", "live_destinations").eq("enabled", true).is("removed_at", null),
      caller.rpc("list_my_live_destination_connections"),
      caller.rpc("list_my_live_destination_session_targets", { p_session_id: null }),
      service.from("live_broadcast_sessions").select("id,title,lifecycle_state").or(`created_by.eq.${user.id},creator_id.eq.${user.id}`)
        .in("lifecycle_state", ["TESTING", "WAITING_FOR_SFU", "LIVE_OPEN", "LIVE_GATED"]).order("created_at", { ascending: false }).limit(20),
      service.from("service_provider_bindings").select("provider_key").eq("capability", "live_relay").eq("enabled", true)
        .eq("is_live", true).eq("health_status", "healthy").is("removed_at", null).limit(1),
    ]);
    if (providers.error || connections.error || targets.error || sessions.error || relayProviders.error) return json({ error: "Destination catalogue unavailable." }, 503);
    const available = (providers.data ?? []).filter(row => {
      const settings = row.settings as Record<string, unknown>;
      return safeUrl(settings.oauth_authorization_url) && safeUrl(settings.oauth_token_url)
        && safeUrl(settings.oauth_redirect_uri) && safeUrl(settings.oauth_identity_url);
    }).map(row => {
      const settings = row.settings as Record<string, unknown>;
      return { providerKey: row.provider_key, label: typeof settings.display_name === "string" ? settings.display_name : row.provider_key,
        connectionMode: typeof settings.connection_mode === "string" ? settings.connection_mode : "oauth2" };
    });
    return json({ providers: available, connections: connections.data ?? [], targets: targets.data ?? [], sessions: sessions.data ?? [], relayReady: (relayProviders.data ?? []).length > 0 });
  }

  if (body.action === "start") {
    if (typeof body.providerKey !== "string" || !/^[a-z][a-z0-9_-]{1,63}$/.test(body.providerKey)) return json({ error: "Invalid destination provider." }, 400);
    const { data: binding, error } = await service.from("service_provider_bindings").select("settings")
      .eq("capability", "live_destinations").eq("provider_key", body.providerKey).eq("enabled", true).is("removed_at", null).maybeSingle();
    if (error || !binding) return json({ error: "This destination is not configured by the platform administrator." }, 404);
    try {
      const settings = binding.settings as Record<string, unknown>, config = providerConfig(settings);
      if (!safeUrl(settings.oauth_identity_url) || typeof settings.oauth_identity_id_path !== "string" || !settings.oauth_identity_id_path.trim()) throw new Error("LIVE_DESTINATION_IDENTITY_NOT_CONFIGURED");
      const secretResult = await service.rpc("get_live_destination_provider_secrets", { p_provider_key: body.providerKey });
      const clientSecret = Array.isArray(secretResult.data) ? secretResult.data[0]?.client_secret : null;
      if (secretResult.error || typeof clientSecret !== "string" || !clientSecret) throw new Error("LIVE_DESTINATION_CLIENT_SECRET_MISSING");
      const state = createOAuthState(), verifier = createOAuthVerifier(), challenge = await createOAuthChallenge(verifier);
      const persisted = await service.rpc("create_live_destination_oauth_state", {
        p_state_hash: await sha256(state), p_user_id: user.id, p_provider_key: body.providerKey, p_verifier: verifier, p_redirect_uri: config.redirect_uri,
      });
      if (persisted.error) throw new Error("LIVE_DESTINATION_STATE_PERSIST_FAILED");
      return json({ authorizationUrl: buildOAuthAuthorizationUrl(config, { state, codeChallenge: challenge }) });
    } catch (error) { return json({ error: error instanceof Error ? error.message : "Destination authorization could not start." }, 503); }
  }

  if (body.action === "destination-operation") {
    const operation = body.operation;
    const allowed = ["create_destination", "delete_destination", "destination_health", "destination_status"];
    if (typeof body.connectionId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.connectionId)
      || typeof body.sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.sessionId)
      || typeof operation !== "string" || !allowed.includes(operation)) return json({ error: "Invalid destination operation." }, 400);
    const { data: session } = await service.from("live_broadcast_sessions")
      .select("id,title,description,lifecycle_state,created_by,creator_id").eq("id", body.sessionId)
      .or(`created_by.eq.${user.id},creator_id.eq.${user.id}`).maybeSingle();
    if (!session || !["TESTING", "WAITING_FOR_SFU", "LIVE_OPEN", "LIVE_GATED"].includes(String(session.lifecycle_state))) {
      return json({ error: "A creator-owned active live session is required." }, 403);
    }
    const secrets = await service.rpc("get_live_destination_connection_secrets", { p_connection_id: body.connectionId, p_user_id: user.id });
    const connection = Array.isArray(secrets.data) ? secrets.data[0] : null;
    if (secrets.error || !connection || typeof connection.provider_key !== "string" || typeof connection.external_account_id !== "string" || typeof connection.access_token !== "string") {
      return json({ error: "Connected destination account not found." }, 404);
    }
    const { data: binding } = await service.from("service_provider_bindings")
      .select("provider_key,base_url,endpoints,settings,enabled,removed_at").eq("capability", "live_destinations")
      .eq("provider_key", connection.provider_key).eq("enabled", true).is("removed_at", null).maybeSingle();
    if (!binding || typeof binding.base_url !== "string") return json({ error: "Destination provider is not enabled." }, 503);
    const { data: target } = await service.from("live_destination_session_targets").select("id,external_destination_id,relay_id")
      .eq("user_id", user.id).eq("session_id", session.id).eq("connection_id", body.connectionId).maybeSingle();
    if (operation !== "create_destination" && !target) return json({ error: "This session has no provisioned destination for the selected account." }, 404);
    if (operation === "delete_destination" && target?.relay_id) return json({ error: "Stop the active simulcast relay before removing this destination." }, 409);
    if (operation === "delete_destination" && typeof (binding.endpoints as Record<string, unknown>).delete_destination !== "string") {
      const retired = await service.rpc("update_live_destination_session_target", {
        p_target_id: target!.id, p_user_id: user.id, p_target_status: "ended", p_provider_status: "removed_locally",
      });
      if (retired.error || retired.data !== true) return json({ error: "Could not retire local destination credentials." }, 502);
      return json({ result: { ok: true, providerKey: connection.provider_key, status: "removed_locally", message: "The platform has no delete API; DeGame removed this destination from the session and retired its stored ingest credentials." } });
    }
    try {
      let accessToken = connection.access_token as string;
      const tokenExpiresAt = typeof connection.token_expires_at === "string" ? Date.parse(connection.token_expires_at) : NaN;
      if (Number.isFinite(tokenExpiresAt) && tokenExpiresAt <= Date.now() + 60_000) {
        if (typeof connection.refresh_token !== "string" || !connection.refresh_token) throw new Error("LIVE_DESTINATION_TOKEN_EXPIRED");
        const settings = binding.settings as Record<string, unknown>;
        const config = providerConfig(settings);
        const secretResult = await service.rpc("get_live_destination_provider_secrets", { p_provider_key: connection.provider_key });
        const clientSecret = Array.isArray(secretResult.data) ? secretResult.data[0]?.client_secret : null;
        if (typeof clientSecret !== "string" || !clientSecret) throw new Error("LIVE_DESTINATION_CLIENT_SECRET_MISSING");
        const refreshed = await refreshOAuthToken(config, { refreshToken: connection.refresh_token, clientSecret });
        const saved = await service.rpc("save_live_destination_connection", {
          p_user_id: user.id, p_provider_key: connection.provider_key, p_external_account_id: connection.external_account_id,
          p_external_account_name: null, p_scopes: Array.isArray(refreshed.scope) ? refreshed.scope
            : typeof refreshed.scope === "string" ? refreshed.scope.split(/\\s+/).filter(Boolean) : null,
          p_access_token: refreshed.access_token, p_refresh_token: refreshed.refresh_token ?? connection.refresh_token,
          p_token_type: refreshed.token_type,
          p_expires_at: typeof refreshed.expires_in === "number" ? new Date(Date.now() + refreshed.expires_in * 1000).toISOString() : null,
        });
        if (saved.error) throw new Error("LIVE_DESTINATION_TOKEN_REFRESH_SAVE_FAILED");
        accessToken = refreshed.access_token;
      }
      const result = await executeCreatorDestinationOperation({
        provider_key: binding.provider_key, base_url: binding.base_url,
        endpoints: binding.endpoints as Record<string, unknown>, settings: binding.settings as Record<string, unknown>,
      }, {
        operation: operation as DestinationUserOperation, accessToken,
        idempotencyKey: "degame:" + session.id + ":" + body.connectionId + ":" + operation,
        externalAccountId: connection.external_account_id,
        ...(target ? { externalDestinationId: target.external_destination_id } : {}),
        ...(operation === "create_destination" ? { streamId: session.id, title: session.title, description: session.description ?? "" } : {}),
      });
      if (operation === "create_destination") {
        if (!result.externalDestinationId) throw new Error("DESTINATION_PROVIDER_RESPONSE_INCOMPLETE");
        const saved = await service.rpc("save_live_destination_session_target", {
          p_user_id: user.id, p_session_id: session.id, p_connection_id: body.connectionId,
          p_provider_key: connection.provider_key, p_external_destination_id: result.externalDestinationId,
          p_provider_status: result.status ?? null, p_ingest_url: result.ingestUrl ?? null, p_stream_key: result.streamKey ?? null,
        });
        if (saved.error) throw new Error("DESTINATION_TARGET_SAVE_FAILED");
      } else if (operation === "delete_destination" && target) {
        await service.rpc("update_live_destination_session_target", {
          p_target_id: target.id, p_user_id: user.id, p_target_status: "ended", p_provider_status: result.status ?? "deleted",
        });
      } else if (operation === "destination_status" && target) {
        const settings = binding.settings as Record<string, unknown>;
        const liveValues = Array.isArray(settings.destination_live_status_values) ? settings.destination_live_status_values : [];
        const endedValues = Array.isArray(settings.destination_ended_status_values) ? settings.destination_ended_status_values : [];
        const targetStatus = target.relay_id ? (typeof result.status === "string" && liveValues.includes(result.status) ? "live" : "relaying")
          : typeof result.status === "string" && liveValues.includes(result.status) ? "live"
          : typeof result.status === "string" && endedValues.includes(result.status) ? "ended" : "provisioned";
        await service.rpc("update_live_destination_session_target", {
          p_target_id: target.id, p_user_id: user.id, p_target_status: targetStatus, p_provider_status: result.status ?? null,
        });
      }
      return json({ result: { ok: true, providerKey: result.providerKey, externalDestinationId: result.externalDestinationId, status: result.status, message: result.message } });
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Destination operation failed." }, 502);
    }
  }

  if (body.action === "start-relay" || body.action === "stop-relay" || body.action === "relay-status") {
    const action = body.action;
    if (typeof body.targetId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.targetId)
      || typeof body.sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.sessionId)) return json({ error: "Invalid simulcast target." }, 400);
    const { data: session } = await service.from("live_broadcast_sessions")
      .select("id,live_stream_id,lifecycle_state,created_by,creator_id").eq("id", body.sessionId)
      .or(`created_by.eq.${user.id},creator_id.eq.${user.id}`).maybeSingle();
    if (!session) return json({ error: "Creator-owned live session not found." }, 404);
    const { data: target } = await service.from("live_destination_session_targets")
      .select("id,session_id,connection_id,provider_key,external_destination_id,target_status,relay_id,relay_provider_key")
      .eq("id", body.targetId).eq("user_id", user.id).eq("session_id", session.id).maybeSingle();
    if (!target) return json({ error: "Destination target not found." }, 404);
    const isStart = action === "start-relay";
    if (isStart && (!["LIVE_OPEN", "LIVE_GATED"].includes(String(session.lifecycle_state)) || !session.live_stream_id)) {
      return json({ error: "Simulcast can start only for an active live session with a linked media stream." }, 409);
    }
    if (isStart && target.target_status !== "provisioned") return json({ error: "Destination must be provisioned and not already relaying." }, 409);
    if (!isStart && (typeof target.relay_id !== "string" || typeof target.relay_provider_key !== "string")) {
      return json({ error: "No active relay is recorded for this destination." }, 404);
    }
    let relayBindingQuery = service.from("service_provider_bindings")
      .select("provider_key,enabled,is_live,health_status,base_url,endpoints,settings,removed_at")
      .eq("capability", "live_relay");
    if (isStart) relayBindingQuery = relayBindingQuery.eq("enabled", true).eq("is_live", true).is("removed_at", null)
      .eq("health_status", "healthy").order("priority", { ascending: true }).limit(1);
    else relayBindingQuery = relayBindingQuery.eq("provider_key", target.relay_provider_key);
    const { data: relayBinding } = await relayBindingQuery.maybeSingle();
    if (!relayBinding || typeof relayBinding.base_url !== "string") return json({ error: "A healthy live simulcast relay provider is not configured." }, 503);
    const relaySecretResult = await service.rpc("get_live_relay_provider_secrets", { p_provider_key: relayBinding.provider_key });
    const relayCredential = Array.isArray(relaySecretResult.data) ? relaySecretResult.data[0]?.relay_credential : null;
    if (relaySecretResult.error || typeof relayCredential !== "string" || !relayCredential) return json({ error: "Relay provider Vault credential is unavailable." }, 503);
    const relayProvider = {
      provider_key: relayBinding.provider_key, capability: "live_relay", enabled: relayBinding.enabled,
      is_live: relayBinding.is_live, base_url: relayBinding.base_url,
      endpoints: relayBinding.endpoints as Record<string, unknown>, settings: relayBinding.settings as Record<string, unknown>,
      credential: relayCredential,
    };
    try {
      if (isStart) {
        const { data: stream } = await service.from("live_streams").select("id,playback_url,lifecycle_status")
          .eq("id", session.live_stream_id).maybeSingle();
        if (!stream || stream.lifecycle_status !== "LIVE" || typeof stream.playback_url !== "string") {
          return json({ error: "The DeGame media source is not confirmed live or has no playback source." }, 409);
        }
        const targetSecrets = await service.rpc("get_live_destination_session_target_secrets", { p_target_id: target.id });
        const secrets = Array.isArray(targetSecrets.data) ? targetSecrets.data[0] : null;
        if (targetSecrets.error || !secrets || typeof secrets.ingest_url !== "string" || typeof secrets.stream_key !== "string") {
          return json({ error: "Destination ingest credentials are unavailable in Vault." }, 503);
        }
        const mode = body.mode === "TEASER_CUTOFF" ? "TEASER_CUTOFF" : "FULL_MIRROR";
        const relay = await executeSimulcastRelayOperation(relayProvider, {
          operation: "start_relay", sessionId: session.id, sourceUrl: stream.playback_url,
          destination: { targetId: target.id, providerKey: target.provider_key, externalDestinationId: target.external_destination_id,
            ingestUrl: secrets.ingest_url, streamKey: secrets.stream_key },
          mode, idempotencyKey: "degame-relay:" + session.id + ":" + target.id,
        });
        const saved = await service.rpc("set_live_destination_relay_state", {
          p_target_id: target.id, p_user_id: user.id, p_relay_id: relay.relayId,
          p_relay_provider_key: relay.providerKey, p_target_status: "relaying", p_provider_status: relay.status,
        });
        if (saved.error || saved.data !== true) {
          await executeSimulcastRelayOperation(relayProvider, { operation: "stop_relay", sessionId: session.id,
            relayId: relay.relayId, idempotencyKey: "degame-relay-compensate:" + target.id }).catch(() => null);
          throw new Error("LIVE_RELAY_STATE_PERSIST_FAILED");
        }
        return json({ relay: { relayId: relay.relayId, status: relay.status, providerKey: relay.providerKey } });
      }
      const operation: RelayOperation = action === "stop-relay" ? "stop_relay" : "relay_status";
      const relay = await executeSimulcastRelayOperation(relayProvider, {
        operation, sessionId: session.id, relayId: target.relay_id,
        idempotencyKey: "degame-relay:" + session.id + ":" + target.id + ":" + operation,
      });
      const settings = relayBinding.settings as Record<string, unknown>;
      const active = Array.isArray(settings.relay_active_status_values) ? settings.relay_active_status_values : [];
      const stopped = Array.isArray(settings.relay_stopped_status_values) ? settings.relay_stopped_status_values : [];
      const nextState = action === "stop-relay" || stopped.includes(relay.status) ? "provisioned"
        : active.includes(relay.status) ? "relaying" : "error";
      const saved = await service.rpc("set_live_destination_relay_state", {
        p_target_id: target.id, p_user_id: user.id,
        p_relay_id: nextState === "relaying" ? relay.relayId : null,
        p_relay_provider_key: nextState === "relaying" ? relay.providerKey : null,
        p_target_status: nextState, p_provider_status: relay.status,
      });
      if (saved.error || saved.data !== true) throw new Error("LIVE_RELAY_STATE_PERSIST_FAILED");
      return json({ relay: { relayId: relay.relayId, status: relay.status, providerKey: relay.providerKey, targetStatus: nextState } });
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Simulcast relay operation failed." }, 502);
    }
  }

  if (body.action === "disconnect") {
    if (typeof body.connectionId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.connectionId)) return json({ error: "Invalid connection." }, 400);
    const secrets = await service.rpc("get_live_destination_connection_secrets", { p_connection_id: body.connectionId, p_user_id: user.id });
    const row = Array.isArray(secrets.data) ? secrets.data[0] : null;
    if (secrets.error || !row || typeof row.provider_key !== "string" || typeof row.access_token !== "string") return json({ error: "Connection not found or already disconnected." }, 404);
    const { data: binding } = await service.from("service_provider_bindings").select("settings")
      .eq("capability", "live_destinations").eq("provider_key", row.provider_key).maybeSingle();
    const settings = (binding?.settings ?? {}) as Record<string, unknown>;
    try {
      let providerRevoked = false;
      if (safeUrl(settings.oauth_revoke_url)) {
        const config = providerConfig(settings);
        let clientSecret: string | undefined;
        if (config.revoke_auth_method !== "none") {
          const secretResult = await service.rpc("get_live_destination_provider_secrets", { p_provider_key: row.provider_key });
          const resolved = Array.isArray(secretResult.data) ? secretResult.data[0]?.client_secret : null;
          if (typeof resolved !== "string" || !resolved) throw new Error("LIVE_DESTINATION_CLIENT_SECRET_MISSING");
          clientSecret = resolved;
        }
        await revokeOAuthToken(config, { token: row.access_token, clientSecret });
        providerRevoked = true;
      }
      const disconnected = await service.rpc("disconnect_live_destination_connection", { p_connection_id: body.connectionId, p_user_id: user.id });
      if (disconnected.error || disconnected.data !== true) throw new Error("LIVE_DESTINATION_DISCONNECT_FAILED");
      return json({ disconnected: true, providerRevoked, ...(providerRevoked ? {} : { warning: "DeGame credentials were retired locally. This platform has no configured revocation endpoint; also remove DeGame from the platform's connected-app settings." }) });
    } catch (error) { return json({ error: error instanceof Error ? error.message : "Destination disconnect failed." }, 502); }
  }
  return json({ error: "Unsupported action." }, 400);
});
