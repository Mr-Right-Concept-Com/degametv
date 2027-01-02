import { createClient } from "npm:@supabase/supabase-js@2";
import { defaultCorsHeaders } from "../_shared/cors.ts";
import {
  buildOAuthAuthorizationUrl, createOAuthChallenge, createOAuthState, createOAuthVerifier,
  exchangeOAuthCode, refreshOAuthToken, revokeOAuthToken, type OAuthProviderConfig,
} from "../_shared/live-destination-oauth.ts";
import { readPath } from "../_shared/providers/runtime.ts";
import { resolveCentralVaultSecret, saveCentralVaultSecret, revokeCentralVaultSecret } from "../_shared/central-vault.ts";
import { resolveRuntimeApiBase } from "../_shared/runtime-api-config.ts";
import { executeCreatorDestinationOperation, type DestinationUserOperation } from "../_shared/live-destination-user-adapter.ts";
import { executeSimulcastRelayOperation, type RelayOperation } from "../_shared/simulcast-relay-adapter.ts";

const cors = { ...defaultCorsHeaders, "Content-Type": "application/json" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const safeUrl = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password && !url.hash; }
  catch { return false; }
};
const safeIngestUrl = (value: unknown): value is string => {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return ["rtmp:", "rtmps:", "https:"].includes(url.protocol) && Boolean(url.hostname)
      && !url.username && !url.password && !url.hash;
  } catch { return false; }
};
const safeStreamKey = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 4096 && !/[\r\n]/.test(value);
const sha256 = async (value: string) => {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  return [...bytes].map(byte => byte.toString(16).padStart(2, "0")).join("");
};
const providerConfig = (settings: Record<string, unknown>): OAuthProviderConfig => {
  if (!safeUrl(settings.oauth_authorization_url) || !safeUrl(settings.oauth_token_url)
    || !safeUrl(settings.oauth_redirect_uri) || typeof settings.oauth_client_id !== "string"
    || !Array.isArray(settings.oauth_scopes) || settings.oauth_scopes.length === 0
    || !["client_secret_post", "client_secret_basic", "none"].includes(String(settings.oauth_token_auth_method))) throw new Error("LIVE_DESTINATION_OAUTH_NOT_CONFIGURED");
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
  const { data: apiSetting } = await service.from("platform_settings").select("setting_value")
    .eq("setting_key", "degame_api_endpoint").eq("is_public", false).maybeSingle();
  const runtimeApi = resolveRuntimeApiBase(
    Deno.env.get("DEGAME_API_URL") ?? Deno.env.get("DEGAME_CANONICAL_RUNTIME_URL"), apiSetting?.setting_value,
  );
  const vaultApiUrl = runtimeApi.ok ? runtimeApi.url : null;
  const vaultAssertionKey = Deno.env.get("DEGAME_VAULT_RESOLVE_HMAC_KEY") ?? Deno.env.get("DEGAME_VAULT_SERVICE_TOKEN");
  const scopeKey = (prefix: string, reference: string) => `${prefix}_${reference.replace(/-/g, "").toLowerCase()}`;
  const resolveProviderSecret = (capability: string, providerKey: string) => resolveCentralVaultSecret({
    apiUrl: vaultApiUrl, assertionKey: vaultAssertionKey, capability, providerKey, secretKind: "live",
  });
  const resolveCreatorSecret = (capability: "live_destination_oauth" | "live_destination_session", providerKey: string, actorId: string) =>
    resolveCentralVaultSecret({ apiUrl: vaultApiUrl, assertionKey: vaultAssertionKey, capability, providerKey, actorId, secretKind: "live" });
  const saveCreatorSecret = (capability: "live_destination_oauth" | "live_destination_session", providerKey: string, actorId: string, secret: string) =>
    saveCentralVaultSecret({ apiUrl: vaultApiUrl, assertionKey: vaultAssertionKey, capability, providerKey, actorId, secret });
  const revokeCreatorSecret = (capability: "live_destination_oauth" | "live_destination_session", providerKey: string, actorId: string) =>
    revokeCentralVaultSecret({ apiUrl: vaultApiUrl, assertionKey: vaultAssertionKey, capability, providerKey, actorId });
  const retryRevoke = async (capability: "live_destination_oauth" | "live_destination_session", providerKey: string, actorId: string) => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try { await revokeCreatorSecret(capability, providerKey, actorId); return; }
      catch (error) { lastError = error; if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 150 * (attempt + 1))); }
    }
    throw lastError instanceof Error ? lastError : new Error("CENTRAL_VAULT_REVOKE_FAILED");
  };
  const resolveConnectionBundle = async (connection: Record<string, unknown>, actorId: string) => {
    const reference = typeof connection.access_token_secret_ref === "string" ? connection.access_token_secret_ref : null;
    if (!reference) return null;
    const raw = await resolveCreatorSecret("live_destination_oauth", scopeKey("connection", reference), actorId);
    if (!raw) return null;
    let bundle: unknown;
    try { bundle = JSON.parse(raw); } catch { throw new Error("LIVE_DESTINATION_CREDENTIAL_BUNDLE_INVALID"); }
    if (!bundle || typeof bundle !== "object" || Array.isArray(bundle)
      || typeof (bundle as Record<string, unknown>).accessToken !== "string") throw new Error("LIVE_DESTINATION_CREDENTIAL_BUNDLE_INVALID");
    const refresh = (bundle as Record<string, unknown>).refreshToken;
    const refreshRef = typeof connection.refresh_token_secret_ref === "string" ? connection.refresh_token_secret_ref : null;
    if (refreshRef && refreshRef !== reference) throw new Error("LIVE_DESTINATION_CREDENTIAL_REFERENCE_MISMATCH");
    return { accessToken: (bundle as Record<string, unknown>).accessToken as string,
      refreshToken: typeof refresh === "string" && refresh ? refresh : null };
  };
  const revokeConnectionBundle = async (connection: Record<string, unknown>, actorId: string) => {
    const refs = new Set([connection.access_token_secret_ref, connection.refresh_token_secret_ref].filter((value): value is string => typeof value === "string" && value.length > 0));
    for (const reference of refs) await retryRevoke("live_destination_oauth", scopeKey("connection", reference), actorId);
  };
  const persistConnectionBundle = async (input: {
    userId: string; providerKey: string; externalAccountId: string; externalAccountName: string | null;
    scopes: string[] | null; accessToken: string; refreshToken: string | null; tokenType: string | null; expiresAt: string | null;
  }) => {
    const { data: existing, error: lookupError } = await service.from("live_destination_connections")
      .select("access_token_secret_ref,refresh_token_secret_ref")
      .eq("user_id", input.userId).eq("provider_key", input.providerKey).eq("external_account_id", input.externalAccountId).maybeSingle();
    if (lookupError) throw new Error("LIVE_DESTINATION_CONNECTION_LOOKUP_FAILED");
    let nextRefresh = input.refreshToken;
    if (!nextRefresh && existing?.access_token_secret_ref) {
      const oldBundle = await resolveConnectionBundle(existing as Record<string, unknown>, input.userId);
      nextRefresh = oldBundle?.refreshToken ?? null;
    }
    const reference = crypto.randomUUID();
    const scope = scopeKey("connection", reference);
    let secretStored = false;
    try {
      secretStored = true;
      await saveCreatorSecret("live_destination_oauth", scope, input.userId,
        JSON.stringify({ accessToken: input.accessToken, refreshToken: nextRefresh }));
      const saved = await service.rpc("save_live_destination_connection", {
        p_user_id: input.userId, p_provider_key: input.providerKey, p_external_account_id: input.externalAccountId,
        p_external_account_name: input.externalAccountName, p_scopes: input.scopes,
        p_access_token: reference, p_refresh_token: nextRefresh ? reference : null,
        p_token_type: input.tokenType, p_expires_at: input.expiresAt,
      });
      if (saved.error || typeof saved.data !== "string") throw new Error("LIVE_DESTINATION_CONNECTION_SAVE_FAILED");
    } catch (error) {
      if (secretStored) await retryRevoke("live_destination_oauth", scope, input.userId).catch(() => null);
      throw error;
    }
    const oldRefs = new Set([existing?.access_token_secret_ref, existing?.refresh_token_secret_ref]
      .filter((value): value is string => typeof value === "string" && value.length > 0 && value !== reference));
    for (const oldRef of oldRefs) {
      await retryRevoke("live_destination_oauth", scopeKey("connection", oldRef), input.userId)
        .catch(() => console.error("CENTRAL_VAULT_SUPERSEDED_CONNECTION_SECRET_CLEANUP_PENDING", { providerKey: input.providerKey }));
    }
  };
  const resolveTargetBundle = async (target: Record<string, unknown>, actorId: string) => {
    const ingestRef = typeof target.ingest_url_secret_ref === "string" ? target.ingest_url_secret_ref : null;
    const streamRef = typeof target.stream_key_secret_ref === "string" ? target.stream_key_secret_ref : null;
    if (!ingestRef && !streamRef) return null;
    if (ingestRef !== streamRef) throw new Error("LIVE_DESTINATION_TARGET_REFERENCE_MISMATCH");
    const raw = await resolveCreatorSecret("live_destination_session", scopeKey("target", ingestRef!), actorId);
    if (!raw) return null;
    let bundle: unknown;
    try { bundle = JSON.parse(raw); } catch { throw new Error("LIVE_DESTINATION_TARGET_BUNDLE_INVALID"); }
    if (!bundle || typeof bundle !== "object" || Array.isArray(bundle)) throw new Error("LIVE_DESTINATION_TARGET_BUNDLE_INVALID");
    const value = bundle as Record<string, unknown>;
    return { ingestUrl: typeof value.ingestUrl === "string" ? value.ingestUrl : null,
      streamKey: typeof value.streamKey === "string" ? value.streamKey : null };
  };
  const revokeTargetBundle = async (target: Record<string, unknown>, actorId: string) => {
    const refs = new Set([target.ingest_url_secret_ref, target.stream_key_secret_ref].filter((value): value is string => typeof value === "string" && value.length > 0));
    for (const reference of refs) await retryRevoke("live_destination_session", scopeKey("target", reference), actorId);
  };
  const persistTargetBundle = async (input: {
    userId: string; sessionId: string; connectionId: string; providerKey: string; externalDestinationId: string;
    providerStatus: string | null; ingestUrl: string | null; streamKey: string | null;
  }) => {
    const { data: existing, error: lookupError } = await service.from("live_destination_session_targets")
      .select("id,ingest_url_secret_ref,stream_key_secret_ref")
      .eq("user_id", input.userId).eq("session_id", input.sessionId).eq("connection_id", input.connectionId).maybeSingle();
    if (lookupError) throw new Error("LIVE_DESTINATION_TARGET_LOOKUP_FAILED");
    const previous = existing ? await resolveTargetBundle(existing as Record<string, unknown>, input.userId) : null;
    const ingestUrl = input.ingestUrl ?? previous?.ingestUrl ?? null;
    const streamKey = input.streamKey ?? previous?.streamKey ?? null;
    let reference: string | null = null;
    if (ingestUrl || streamKey) {
      reference = crypto.randomUUID();
      try {
        await saveCreatorSecret("live_destination_session", scopeKey("target", reference), input.userId,
          JSON.stringify({ ingestUrl, streamKey }));
      } catch (error) {
        await retryRevoke("live_destination_session", scopeKey("target", reference), input.userId).catch(() => null);
        throw error;
      }
    }
    let saved;
    try {
      saved = await service.rpc("save_live_destination_session_target", {
        p_user_id: input.userId, p_session_id: input.sessionId, p_connection_id: input.connectionId,
        p_provider_key: input.providerKey, p_external_destination_id: input.externalDestinationId,
        p_provider_status: input.providerStatus, p_ingest_url: reference, p_stream_key: reference,
      });
      if (saved.error || typeof saved.data !== "string") throw new Error("DESTINATION_TARGET_SAVE_FAILED");
    } catch (error) {
      if (reference) await retryRevoke("live_destination_session", scopeKey("target", reference), input.userId).catch(() => null);
      throw error;
    }
    const oldRefs = new Set([existing?.ingest_url_secret_ref, existing?.stream_key_secret_ref]
      .filter((value): value is string => typeof value === "string" && value.length > 0 && value !== reference));
    for (const oldRef of oldRefs) {
      await retryRevoke("live_destination_session", scopeKey("target", oldRef), input.userId)
        .catch(() => console.error("CENTRAL_VAULT_SUPERSEDED_TARGET_SECRET_CLEANUP_PENDING", { providerKey: input.providerKey }));
    }
    return saved.data;
  };

  if (req.method === "GET") {
    const incoming = new URL(req.url), state = incoming.searchParams.get("state") ?? "", code = incoming.searchParams.get("code") ?? "";
    if (!state || !code || incoming.searchParams.has("error")) return json({ error: "External authorization was cancelled or invalid." }, 400);
    const consumed = await service.rpc("consume_live_destination_oauth_state", { p_state_hash: await sha256(state) });
    const stateRow = Array.isArray(consumed.data) ? consumed.data[0] : null;
    if (consumed.error || !stateRow || typeof stateRow.user_id !== "string" || typeof stateRow.provider_key !== "string"
      || typeof stateRow.verifier !== "string" || typeof stateRow.redirect_uri !== "string") return json({ error: "OAuth state expired or already used." }, 400);
    const verifierScope = scopeKey("state", stateRow.verifier);
    let settings: Record<string, unknown> = {};
    try {
      const { data: binding, error: bindingError } = await service.from("service_provider_bindings").select("settings")
        .eq("capability", "live_destinations").eq("provider_key", stateRow.provider_key).eq("enabled", true).is("removed_at", null).maybeSingle();
      if (bindingError || !binding) throw new Error("LIVE_DESTINATION_PROVIDER_UNAVAILABLE");
      settings = binding.settings as Record<string, unknown>;
      const config = providerConfig(settings);
      if (config.redirect_uri !== stateRow.redirect_uri || !safeUrl(settings.oauth_identity_url)
        || typeof settings.oauth_identity_id_path !== "string" || !settings.oauth_identity_id_path.trim()) throw new Error("LIVE_DESTINATION_IDENTITY_NOT_CONFIGURED");
      const verifier = await resolveCreatorSecret("live_destination_oauth", verifierScope, stateRow.user_id);
      if (!verifier) throw new Error("LIVE_DESTINATION_VERIFIER_MISSING");
      const clientSecret = config.token_auth_method === "none" ? undefined : (await resolveProviderSecret("live_destinations", stateRow.provider_key)) ?? undefined;
      if (config.token_auth_method !== "none" && !clientSecret) throw new Error("LIVE_DESTINATION_CLIENT_SECRET_MISSING");
      const tokens = await exchangeOAuthCode(config, { code, verifier, clientSecret });
      const identityResponse = await fetch(settings.oauth_identity_url, {
        method: "GET", headers: { ...headersForIdentity(settings), Authorization: "Bearer " + tokens.access_token },
        redirect: "error", signal: AbortSignal.timeout(12000),
      });
      const identity: unknown = await identityResponse.json().catch(() => null);
      if (!identityResponse.ok) throw new Error("LIVE_DESTINATION_IDENTITY_LOOKUP_FAILED");
      const externalId = readPath(identity, settings.oauth_identity_id_path);
      const externalName = typeof settings.oauth_identity_name_path === "string" ? readPath(identity, settings.oauth_identity_name_path) : null;
      if (typeof externalId !== "string" && typeof externalId !== "number") throw new Error("LIVE_DESTINATION_IDENTITY_RESPONSE_INVALID");
      await persistConnectionBundle({
        userId: stateRow.user_id, providerKey: stateRow.provider_key, externalAccountId: String(externalId),
        externalAccountName: typeof externalName === "string" ? externalName.slice(0, 256) : null,
        scopes: Array.isArray(tokens.scope) ? tokens.scope : typeof tokens.scope === "string" ? tokens.scope.split(/\s+/).filter(Boolean) : config.scopes,
        accessToken: tokens.access_token, refreshToken: tokens.refresh_token ?? null, tokenType: tokens.token_type,
        expiresAt: typeof tokens.expires_in === "number" ? new Date(Date.now() + tokens.expires_in * 1000).toISOString() : null,
      });
      await retryRevoke("live_destination_oauth", verifierScope, stateRow.user_id).catch(() =>
        console.error("CENTRAL_VAULT_CONSUMED_OAUTH_STATE_CLEANUP_PENDING", { providerKey: stateRow.provider_key }));
      if (typeof settings.oauth_success_redirect_url === "string" && safeUrl(settings.oauth_success_redirect_url)) {
        const target = new URL(settings.oauth_success_redirect_url); target.searchParams.set("destination", stateRow.provider_key); target.searchParams.set("connected", "1");
        return Response.redirect(target.toString(), 303);
      }
      return json({ connected: true, provider: stateRow.provider_key });
    } catch (error) {
      await retryRevoke("live_destination_oauth", verifierScope, stateRow.user_id).catch(() => null);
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

  if (body.action === "vault_data_plane_self_test") {
    const { data: adminRole, error: adminRoleError } = await service.from("user_roles").select("user_id")
      .eq("user_id", user.id).eq("role", "super_admin").maybeSingle();
    if (adminRoleError || !adminRole) return json({ error: "Super administrator access required." }, 403);
    if (!vaultApiUrl) return json({ success: false, error: "MISSING_DEGAME_API_URL" }, 503);
    if (!vaultAssertionKey?.trim()) return json({ success: false, error: "MISSING_DEGAME_VAULT_ASSERTION_KEY" }, 503);

    const providerKey = scopeKey("connection", crypto.randomUUID());
    const secret = `degame-vault-data-plane-self-test:${crypto.randomUUID()}`;
    let saved = false;
    let resolved = false;
    let revoked = false;
    let cleanupNeeded = false;
    let failure = "";
    try {
      cleanupNeeded = true;
      await saveCreatorSecret("live_destination_oauth", providerKey, user.id, secret);
      saved = true;
      const roundTrip = await resolveCreatorSecret("live_destination_oauth", providerKey, user.id);
      if (roundTrip !== secret) throw new Error("CENTRAL_VAULT_SELF_TEST_RESOLVE_MISMATCH");
      resolved = true;
    } catch (error) {
      failure = error instanceof Error ? error.message : "VAULT_DATA_PLANE_SELF_TEST_FAILED";
    } finally {
      if (cleanupNeeded) {
        try {
          await retryRevoke("live_destination_oauth", providerKey, user.id);
          revoked = true;
        } catch {
          failure = failure || "VAULT_DATA_PLANE_SELF_TEST_CLEANUP_FAILED";
          console.error("CENTRAL_VAULT_DATA_PLANE_SELF_TEST_CLEANUP_PENDING", { providerKey });
        }
      }
    }
    const success = saved && resolved && revoked;
    return json({
      success,
      stages: { save: saved, resolve: resolved, revoke: revoked, cleanup: revoked },
      ...(success ? {} : { error: failure || "VAULT_DATA_PLANE_SELF_TEST_FAILED" }),
    }, success ? 200 : 503);
  }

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
    const verifierRef = crypto.randomUUID(), verifierScope = scopeKey("state", verifierRef);
    try {
      const settings = binding.settings as Record<string, unknown>, config = providerConfig(settings);
      if (!safeUrl(settings.oauth_identity_url) || typeof settings.oauth_identity_id_path !== "string" || !settings.oauth_identity_id_path.trim()) throw new Error("LIVE_DESTINATION_IDENTITY_NOT_CONFIGURED");
      const clientSecret = await resolveProviderSecret("live_destinations", body.providerKey);
      if (!clientSecret) throw new Error("LIVE_DESTINATION_CLIENT_SECRET_MISSING");
      const state = createOAuthState(), verifier = createOAuthVerifier(), challenge = await createOAuthChallenge(verifier);
      await saveCreatorSecret("live_destination_oauth", verifierScope, user.id, verifier);
      const persisted = await service.rpc("create_live_destination_oauth_state", {
        p_state_hash: await sha256(state), p_user_id: user.id, p_provider_key: body.providerKey,
        p_verifier: verifierRef, p_redirect_uri: config.redirect_uri,
      });
      if (persisted.error) {
        await retryRevoke("live_destination_oauth", verifierScope, user.id).catch(() => null);
        throw new Error("LIVE_DESTINATION_STATE_PERSIST_FAILED");
      }
      return json({ authorizationUrl: buildOAuthAuthorizationUrl(config, { state, codeChallenge: challenge }) });
    } catch (error) {
      await retryRevoke("live_destination_oauth", verifierScope, user.id).catch(() => null);
      return json({ error: error instanceof Error ? error.message : "Destination authorization could not start." }, 503);
    }
  }

  if (body.action === "destination-operation") {
    const operation = body.operation;
    const allowed = ["create_destination", "delete_destination", "destination_health", "destination_status"];
    if (typeof body.connectionId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.connectionId)
      || typeof body.sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.sessionId)
      || typeof operation !== "string" || !allowed.includes(operation)) return json({ error: "Invalid destination operation." }, 400);
    const { data: session, error: sessionError } = await service.from("live_broadcast_sessions")
      .select("id,title,description,lifecycle_state,created_by,creator_id").eq("id", body.sessionId)
      .or(`created_by.eq.${user.id},creator_id.eq.${user.id}`).maybeSingle();
    if (sessionError || !session || !["TESTING", "WAITING_FOR_SFU", "LIVE_OPEN", "LIVE_GATED"].includes(String(session.lifecycle_state))) {
      return json({ error: "A creator-owned active live session is required." }, 403);
    }
    const { data: connection, error: connectionError } = await service.from("live_destination_connections")
      .select("id,provider_key,external_account_id,external_account_name,granted_scopes,token_type,token_expires_at,connection_status,access_token_secret_ref,refresh_token_secret_ref")
      .eq("id", body.connectionId).eq("user_id", user.id).eq("connection_status", "connected").maybeSingle();
    if (connectionError || !connection || typeof connection.provider_key !== "string" || typeof connection.external_account_id !== "string") {
      return json({ error: "Connected destination account not found." }, 404);
    }
    const credentials = await resolveConnectionBundle(connection as Record<string, unknown>, user.id);
    if (!credentials) return json({ error: "Connected destination credentials are unavailable in Central Vault." }, 503);
    const { data: binding, error: bindingError } = await service.from("service_provider_bindings")
      .select("provider_key,base_url,endpoints,settings,enabled,removed_at").eq("capability", "live_destinations")
      .eq("provider_key", connection.provider_key).eq("enabled", true).is("removed_at", null).maybeSingle();
    if (bindingError || !binding || typeof binding.base_url !== "string") return json({ error: "Destination provider is not enabled." }, 503);
    const { data: target, error: targetError } = await service.from("live_destination_session_targets")
      .select("id,external_destination_id,relay_id,ingest_url_secret_ref,stream_key_secret_ref")
      .eq("user_id", user.id).eq("session_id", session.id).eq("connection_id", body.connectionId).maybeSingle();
    if (targetError) return json({ error: "Destination target could not be loaded." }, 503);
    if (operation !== "create_destination" && !target) return json({ error: "This session has no provisioned destination for the selected account." }, 404);
    if ((operation === "delete_destination" || operation === "create_destination") && target?.relay_id) return json({ error: "Stop the active simulcast relay before changing this destination." }, 409);
    const settings = binding.settings as Record<string, unknown>;
    const config = providerConfig(settings);
    let accessToken = credentials.accessToken;
    const expiry = typeof connection.token_expires_at === "string" ? Date.parse(connection.token_expires_at) : Number.NaN;
    if (Number.isFinite(expiry) && expiry <= Date.now() + 60_000) {
      if (!credentials.refreshToken) return json({ error: "Destination authorization has expired and cannot be refreshed. Reconnect the account." }, 409);
      const clientSecret = config.token_auth_method === "none" ? undefined : await resolveProviderSecret("live_destinations", connection.provider_key);
      if (config.token_auth_method !== "none" && !clientSecret) throw new Error("LIVE_DESTINATION_CLIENT_SECRET_MISSING");
      const refreshed = await refreshOAuthToken(config, { refreshToken: credentials.refreshToken, clientSecret: clientSecret ?? undefined });
      await persistConnectionBundle({
        userId: user.id, providerKey: connection.provider_key, externalAccountId: connection.external_account_id,
        externalAccountName: connection.external_account_name ?? null,
        scopes: Array.isArray(refreshed.scope) ? refreshed.scope : typeof refreshed.scope === "string" ? refreshed.scope.split(/\s+/).filter(Boolean) : connection.granted_scopes ?? null,
        accessToken: refreshed.access_token, refreshToken: refreshed.refresh_token ?? credentials.refreshToken,
        tokenType: refreshed.token_type ?? connection.token_type ?? "Bearer",
        expiresAt: typeof refreshed.expires_in === "number" ? new Date(Date.now() + refreshed.expires_in * 1000).toISOString() : connection.token_expires_at ?? null,
      });
      accessToken = refreshed.access_token;
    }
    const result = await executeCreatorDestinationOperation({
      provider_key: binding.provider_key, base_url: binding.base_url,
      endpoints: binding.endpoints as Record<string, unknown>, settings,
    }, {
      operation: operation as DestinationUserOperation, accessToken,
      idempotencyKey: "degame:" + session.id + ":" + body.connectionId + ":" + operation,
      externalAccountId: connection.external_account_id,
      ...(target ? { externalDestinationId: target.external_destination_id } : {}),
      ...(operation === "create_destination" ? { streamId: session.id, title: session.title, description: session.description ?? "" } : {}),
    });
    let targetId: string | null = target?.id ?? null;
    if (operation === "create_destination") {
      if (!result.externalDestinationId) throw new Error("DESTINATION_PROVIDER_RESPONSE_INCOMPLETE");
      const ingestUrl = result.ingestUrl == null ? null : safeIngestUrl(result.ingestUrl) ? result.ingestUrl : null;
      const streamKey = result.streamKey == null ? null : safeStreamKey(result.streamKey) ? result.streamKey : null;
      if (result.ingestUrl != null && !ingestUrl) throw new Error("DESTINATION_INGEST_URL_INVALID");
      if (result.streamKey != null && !streamKey) throw new Error("DESTINATION_STREAM_KEY_INVALID");
      targetId = await persistTargetBundle({
        userId: user.id, sessionId: session.id, connectionId: body.connectionId, providerKey: connection.provider_key,
        externalDestinationId: result.externalDestinationId, providerStatus: result.status ?? null, ingestUrl, streamKey,
      });
    } else if (operation === "delete_destination" && target) {
      await revokeTargetBundle(target as Record<string, unknown>, user.id);
      const retired = await service.rpc("update_live_destination_session_target", {
        p_target_id: target.id, p_user_id: user.id, p_target_status: "ended", p_provider_status: result.status ?? "deleted",
      });
      if (retired.error || retired.data !== true) throw new Error("DESTINATION_TARGET_RETIRE_FAILED");
    } else if (operation === "destination_status" && target) {
      const liveValues = Array.isArray(settings.destination_live_status_values) ? settings.destination_live_status_values : [];
      const endedValues = Array.isArray(settings.destination_ended_status_values) ? settings.destination_ended_status_values : [];
      const targetStatus = target.relay_id ? (typeof result.status === "string" && liveValues.includes(result.status) ? "live" : "relaying")
        : typeof result.status === "string" && liveValues.includes(result.status) ? "live"
        : typeof result.status === "string" && endedValues.includes(result.status) ? "ended" : "provisioned";
      if (targetStatus === "ended") await revokeTargetBundle(target as Record<string, unknown>, user.id);
      const updated = await service.rpc("update_live_destination_session_target", {
        p_target_id: target.id, p_user_id: user.id, p_target_status: targetStatus, p_provider_status: result.status ?? null,
      });
      if (updated.error || updated.data !== true) throw new Error("DESTINATION_TARGET_STATUS_PERSIST_FAILED");
    }
    return json({ operation, providerKey: connection.provider_key,
      externalDestinationId: result.externalDestinationId ?? target?.external_destination_id ?? null,
      status: result.status ?? null, message: result.message ?? null, targetId });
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
      .select("id,session_id,connection_id,provider_key,external_destination_id,target_status,relay_id,relay_provider_key,ingest_url_secret_ref,stream_key_secret_ref")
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
    const relayCredential = await resolveProviderSecret("live_relay", relayBinding.provider_key);
    if (!relayCredential) return json({ error: "Relay provider credential is unavailable in Central Vault." }, 503);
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
        const destination = await resolveTargetBundle(target as Record<string, unknown>, user.id);
        if (!destination || !destination.ingestUrl || !destination.streamKey
          || !safeIngestUrl(destination.ingestUrl) || !safeStreamKey(destination.streamKey)) {
          return json({ error: "Destination ingest credentials are unavailable in Central Vault." }, 503);
        }
        const mode = body.mode === "TEASER_CUTOFF" ? "TEASER_CUTOFF" : "FULL_MIRROR";
        const relay = await executeSimulcastRelayOperation(relayProvider, {
          operation: "start_relay", sessionId: session.id, sourceUrl: stream.playback_url,
          destination: { targetId: target.id, providerKey: target.provider_key, externalDestinationId: target.external_destination_id,
            ingestUrl: destination.ingestUrl, streamKey: destination.streamKey },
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
    const { data: row, error: lookupError } = await service.from("live_destination_connections")
      .select("id,provider_key,external_account_id,access_token_secret_ref,refresh_token_secret_ref")
      .eq("id", body.connectionId).eq("user_id", user.id).eq("connection_status", "connected").maybeSingle();
    if (lookupError || !row || typeof row.provider_key !== "string") return json({ error: "Connection not found or already disconnected." }, 404);
    const credentials = await resolveConnectionBundle(row as Record<string, unknown>, user.id);
    if (!credentials) return json({ error: "Connection credentials are unavailable in Central Vault." }, 503);
    const { data: binding } = await service.from("service_provider_bindings").select("settings")
      .eq("capability", "live_destinations").eq("provider_key", row.provider_key).maybeSingle();
    const settings = (binding?.settings ?? {}) as Record<string, unknown>;
    try {
      let providerRevoked = false;
      if (safeUrl(settings.oauth_revoke_url)) {
        const config = providerConfig(settings);
        const clientSecret = config.revoke_auth_method === "none" ? undefined : await resolveProviderSecret("live_destinations", row.provider_key);
        if (config.revoke_auth_method !== "none" && !clientSecret) throw new Error("LIVE_DESTINATION_CLIENT_SECRET_MISSING");
        await revokeOAuthToken(config, { token: credentials.accessToken, clientSecret: clientSecret ?? undefined });
        providerRevoked = true;
      }
      await revokeConnectionBundle(row as Record<string, unknown>, user.id);
      const disconnected = await service.rpc("disconnect_live_destination_connection", { p_connection_id: body.connectionId, p_user_id: user.id });
      if (disconnected.error || disconnected.data !== true) throw new Error("LIVE_DESTINATION_DISCONNECT_FAILED");
      return json({ disconnected: true, providerRevoked, ...(providerRevoked ? {} : { warning: "DeGame credentials were retired locally. This platform has no configured revocation endpoint; also remove DeGame from the platform's connected-app settings." }) });
    } catch (error) { return json({ error: error instanceof Error ? error.message : "Destination disconnect failed." }, 502); }
  }
  return json({ error: "Unsupported action." }, 400);
});
