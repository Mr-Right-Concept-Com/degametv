/** DeGame API Worker. Application SQL runs only inside verified, RLS-bound transactions. */
import { NodePostgresHyperdrivePool } from "../server/platform/node-postgres-pool";
import { createPostgresDataAccess } from "../server/platform/postgres-hyperdrive";
import type { DataAccessPort, PgTransaction } from "../server/platform/postgres-data-access";
import { SupabaseAuthApiVerifier, SupabaseAuthTokenRejectedError } from "../server/platform/supabase-auth-api-verifier";
import { normalizeHostname } from "../platform/portability/contracts";
import { createCentralVault, createVaultCrypto, createSecretStoreAdapter, type CentralVaultKv, type SecretStoreAdapter } from "../lib/server/central-vault";

export interface DeGameWorkerEnv {
  DEGAME_RUNTIME: string;
  SUPABASE_URL: string;
  SUPABASE_JWT_ISSUER: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  DEGAME_DB_DIAGNOSTICS_ENABLED?: string;
  DEGAME_HYPERDRIVE?: { connectionString: string };
  DEGAME_OBJECTS?: unknown;
  DEGAME_CENTRAL_VAULT?: CentralVaultKv;
  CENTRAL_VAULT_KEY?: string;
  DEGAME_VAULT_RESOLVE_HMAC_KEY?: string;
  /** Legacy secret name accepted only as an HMAC signing key; never as a bearer token. */
  DEGAME_VAULT_SERVICE_TOKEN?: string;
  SECRET_STORE_ADAPTER?: "cloudflare_kv" | "http_vault" | "memory";
  SECRET_STORE_HTTP_URL?: string;
  SECRET_STORE_HTTP_TOKEN?: string;
  DEGAME_API_URL?: string;
}
interface DbIdentityRow { readonly database_role: string; readonly user_id: string | null }
export type VaultResolveScope = {
  aud: "degame-vault-resolve";
  action: "resolve" | "save" | "revoke";
  capability: string;
  providerKey: string;
  secretKind: "test" | "live";
  actorId?: string;
  requestHash: string;
  iat: number;
  exp: number;
};
const base64Url = (value: Uint8Array) => btoa(String.fromCharCode(...value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
const fromBase64Url = (value: string) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), c => c.charCodeAt(0));
async function hmacKey(secret: string) { return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); }
export async function verifyVaultResolveAssertion(assertion: string, secret: string, now = Date.now()): Promise<VaultResolveScope> {
  const [encoded, signature, extra] = assertion.split(".");
  if (!encoded || !signature || extra || !secret) throw new HttpError(401, "Invalid workload assertion");
  let scope: VaultResolveScope;
  try { scope = JSON.parse(new TextDecoder().decode(fromBase64Url(encoded))) as VaultResolveScope; }
  catch { throw new HttpError(401, "Invalid workload assertion"); }
  if (!scope || typeof scope !== "object" || Array.isArray(scope)) throw new HttpError(401, "Invalid workload assertion");
  const validSignature = await crypto.subtle.verify("HMAC", await hmacKey(secret), fromBase64Url(signature), new TextEncoder().encode(encoded));
  if (!validSignature || !Number.isSafeInteger(scope.iat) || !Number.isSafeInteger(scope.exp) || scope.exp * 1000 <= now || scope.iat * 1000 > now + 5000) throw new HttpError(401, "Expired or invalid workload assertion");
  const creatorScope = (scope.capability === "live_destination_oauth" && /^(state|connection)_[a-z0-9_-]{8,58}$/.test(scope.providerKey))
    || (scope.capability === "live_destination_relay" && /^relay_[a-z0-9_-]{8,58}$/.test(scope.providerKey))
    || (scope.capability === "live_destination_session" && /^target_[a-z0-9_-]{8,58}$/.test(scope.providerKey));
  const actorValid = typeof scope.actorId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(scope.actorId);
  const actorProvided = scope.actorId !== undefined;
  const actionScopeValid = scope.action === "resolve"
    ? (creatorScope ? actorValid && scope.secretKind === "live" : !actorProvided)
    : creatorScope && actorValid && scope.secretKind === "live";
  if (scope.aud !== "degame-vault-resolve" || !["resolve", "save", "revoke"].includes(scope.action) || scope.exp <= scope.iat || scope.exp - scope.iat > 60
    || !/^[a-z][a-z0-9_-]{1,63}$/.test(scope.capability) || !/^[a-z][a-z0-9_-]{1,63}$/.test(scope.providerKey)
    || !/^[A-Za-z0-9_-]{43}$/.test(scope.requestHash)
    || (scope.secretKind !== "test" && scope.secretKind !== "live") || !actionScopeValid) throw new HttpError(403, "Workload assertion scope denied");
  return scope;
}

export interface DataPlaneVault {
  resolve(input: Pick<VaultResolveScope, "capability" | "providerKey" | "secretKind">): Promise<{ secret: string; version: number } | null>;
  resolveCreatorCredential(input: { actorId: string; capability: "live_destination_oauth" | "live_destination_relay" | "live_destination_session"; providerKey: string }): Promise<{ secret: string; version: number } | null>;
  saveCreatorCredential(input: { actorId: string; capability: "live_destination_oauth" | "live_destination_relay" | "live_destination_session"; providerKey: string; secret: string }): Promise<{ version: number }>;
  revokeCreatorCredential(input: { actorId: string; capability: "live_destination_oauth" | "live_destination_relay" | "live_destination_session"; providerKey: string }): Promise<{ revoked: true }>;
}
/** In-process data-plane interface. It uses the adapter directly and never fabricates an admin actor. */
export async function resolveWithWorkloadAssertion(vault: DataPlaneVault, assertion: string, hmacSecret: string, now = Date.now()) {
  const scope = await verifyVaultResolveAssertion(assertion, hmacSecret, now);
  if (scope.action !== "resolve") throw new HttpError(403, "Resolve-only assertion required");
  if (scope.actorId) return vault.resolveCreatorCredential({ actorId: scope.actorId, capability: scope.capability as "live_destination_oauth" | "live_destination_relay" | "live_destination_session", providerKey: scope.providerKey });
  return vault.resolve({ capability: scope.capability, providerKey: scope.providerKey, secretKind: scope.secretKind });
}

export function createDataPlaneVault(store: SecretStoreAdapter, cryptoAdapter: ReturnType<typeof createVaultCrypto>): DataPlaneVault {
  const validScope = (capability: string, providerKey: string) =>
    (capability === "live_destination_oauth" && /^(state|connection)_[a-z0-9_-]{8,58}$/.test(providerKey))
    || (capability === "live_destination_relay" && /^relay_[a-z0-9_-]{8,58}$/.test(providerKey))
    || (capability === "live_destination_session" && /^target_[a-z0-9_-]{8,58}$/.test(providerKey));
  const validActor = (actorId: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(actorId);
  const scopedStorageKey = (actorId: string, providerKey: string) => `${actorId.replace(/-/g, "")}_${providerKey}`;
  return {
    async resolve(input) {
      const records = await store.list(input.capability, input.providerKey, input.secretKind);
      const active = records.filter(record => record.active).sort((a,b) => b.version-a.version)[0];
      return active ? { secret: await cryptoAdapter.decrypt(active.ciphertext, active.iv), version: active.version } : null;
    },
    async resolveCreatorCredential(input) {
      if (!validScope(input.capability, input.providerKey) || !validActor(input.actorId)) throw new HttpError(400, "Invalid creator credential scope");
      const records = await store.list(input.capability, scopedStorageKey(input.actorId, input.providerKey), "live");
      const active = records.filter(record => record.active).sort((a,b) => b.version-a.version)[0];
      return active ? { secret: await cryptoAdapter.decrypt(active.ciphertext, active.iv), version: active.version } : null;
    },
    async saveCreatorCredential(input) {
      if (!validScope(input.capability, input.providerKey) || !validActor(input.actorId) || !input.secret.trim() || input.secret.length > 65536) throw new HttpError(400, "Invalid creator credential scope");
      const storageKey = scopedStorageKey(input.actorId, input.providerKey);
      const records = await store.list(input.capability, storageKey, "live");
      const version = Math.max(0, ...records.map(record => record.version)) + 1;
      const encrypted = await cryptoAdapter.encrypt(input.secret);
      await store.deactivate(input.capability, storageKey, "live");
      await store.put({ id: crypto.randomUUID(), capability: input.capability, providerKey: storageKey, secretKind: "live", version, ...encrypted, active: true, createdAt: new Date().toISOString(), createdBy: input.actorId });
      await store.appendAudit({ id: crypto.randomUUID(), actorId: input.actorId, action: "secret_saved", capability: input.capability, providerKey: input.providerKey, secretKind: "live", version, occurredAt: new Date().toISOString() });
      return { version };
    },
    async revokeCreatorCredential(input) {
      if (!validScope(input.capability, input.providerKey) || !validActor(input.actorId)) throw new HttpError(400, "Invalid creator credential scope");
      const storageKey = scopedStorageKey(input.actorId, input.providerKey);
      await store.deactivate(input.capability, storageKey, "live");
      const records = await store.list(input.capability, storageKey, "live");
      const version = Math.max(0, ...records.map(record => record.version));
      await store.appendAudit({ id: crypto.randomUUID(), actorId: input.actorId, action: "secret_revoked", capability: input.capability, providerKey: input.providerKey, secretKind: "live", version, occurredAt: new Date().toISOString() });
      return { revoked: true };
    },
  };
}

export type DataAccessFactory = (env: DeGameWorkerEnv) => DataAccessPort;

function defaultDataAccessFactory(env: DeGameWorkerEnv): DataAccessPort {
  if (!env.SUPABASE_PUBLISHABLE_KEY) throw new Error("SUPABASE_PUBLISHABLE_KEY is required for Auth API verification");
  return createPostgresDataAccess({
    env,
    createPool: connectionString => new NodePostgresHyperdrivePool(connectionString),
    verifier: new SupabaseAuthApiVerifier({ supabaseUrl: env.SUPABASE_URL, publishableKey: env.SUPABASE_PUBLISHABLE_KEY }),
  });
}
async function verifyDatabaseIdentity(transaction: PgTransaction): Promise<DbIdentityRow | undefined> {
  const result = await transaction.query<DbIdentityRow>("SELECT current_user::text AS database_role, auth.uid()::text AS user_id");
  return result.rows[0];
}
const noStore = {
  "cache-control": "no-store",
  // The API is bearer-token authenticated and does not use browser cookies.
  // Wildcard CORS keeps the Worker portable across configured DeGame web origins.
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS",
  "access-control-allow-headers": "Authorization, Content-Type, Apikey, X-Client-Info, X-Request-Id, X-Idempotency-Key, X-Requested-With",
  "access-control-max-age": "86400",
  "vary": "Origin",
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore });
const PROFILE_SELECT = "user_id,full_name,display_name,email,avatar_url,bio,country,timezone,language,company_name,preferred_currency,preferred_country,locale_code,preferred_locale";
const PAGE_SELECT = "id,handle,display_name,page_type,description,logo_url,cover_url,verification,visibility,owner_user_id,studio_account_id,created_at,updated_at";
const CONTENT_SELECT = "id,tenant_id,creator_id,title,slug,description,type,status,thumbnail_url,poster_url,banner_url,trailer_url,duration,release_date,genres,tags,cast_crew,metadata,monetization,price,currency,availability_start,availability_end,view_count,like_count,rating,is_featured,parent_id,season_number,episode_number,sort_order,created_at,updated_at,preset_type,content_format";
const SCREENING_SELECT = "id,tenant_id,content_id,title,description,slug,poster_url,banner_url,trailer_url,release_date,screening_date,duration,status,created_at,updated_at,cast_crew,gallery_images,age_rating,star_rating,review_count,allowed_countries,blocked_countries,refund_policy,max_streams_per_ticket,event_type,lifecycle,access_model,base_price,base_currency,sales_open_at,sales_close_at,event_visibility,invite_only,release_access_at,event_timezone,presale_enabled,price_amount,price_currency";
const EVENT_SELECT = "id,legacy_screening_id,legacy_live_stream_id,event_mode,status,slug,title,description,geo_policy,gate_switched_at,scheduled_at,vod_ready_at,max_concurrent_streams,concurrency_policy,created_at,updated_at";
const TIER_SELECT = "id,event_id,tier_key,name,currency,amount_minor,capacity,sales_start_at,sales_end_at,metadata,created_at";
const PROFILE_UPDATES = new Set(["full_name","display_name","avatar_url","bio","country","timezone","language","company_name","preferred_currency","preferred_country","locale_code","preferred_locale"]);
const PAGE_UPDATES = new Set(["handle","display_name","description","logo_url","cover_url","visibility"]);

class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}
function readJsonObject(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function pickAllowed(body: Record<string, unknown>, allowed: Set<string>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(body).filter(([key, value]) => allowed.has(key) && value !== undefined));
}
async function rows<T>(tx: PgTransaction, sql: string, values: readonly unknown[] = []): Promise<readonly T[]> {
  return (await tx.query<T>(sql, values)).rows;
}
async function authenticated<T>(
  request: Request,
  env: DeGameWorkerEnv,
  factory: DataAccessFactory,
  operation: (tx: PgTransaction, userId: string) => Promise<T>,
): Promise<T> {
  const authorization = request.headers.get("authorization") ?? "";
  const token = /^Bearer\s+(.+)$/i.exec(authorization)?.[1]?.trim();
  if (!token) throw new HttpError(401, "Authentication required");
  return factory(env).withUserTransaction(token, async (tx, identity) => {
    if (identity.role !== "authenticated" || !identity.subject) throw new HttpError(403, "Authenticated identity required");
    return operation(tx, identity.subject);
  });
}


const memoryVaultStores = new WeakMap<object, SecretStoreAdapter>();

function createVaultStore(env: DeGameWorkerEnv, adapterType: "cloudflare_kv" | "http_vault" | "memory"): SecretStoreAdapter {
  if (adapterType === "cloudflare_kv") {
    if (!env.DEGAME_CENTRAL_VAULT) throw new Error("VAULT_ADAPTER_NOT_CONFIGURED");
    return createSecretStoreAdapter({ type: "cloudflare_kv", binding: env.DEGAME_CENTRAL_VAULT });
  }
  if (adapterType === "http_vault") {
    if (!env.SECRET_STORE_HTTP_URL || !env.SECRET_STORE_HTTP_TOKEN) throw new Error("VAULT_ADAPTER_NOT_CONFIGURED");
    return createSecretStoreAdapter({ type: "http_vault", endpoint: env.SECRET_STORE_HTTP_URL, token: env.SECRET_STORE_HTTP_TOKEN });
  }
  if (env.DEGAME_RUNTIME !== "local" && env.DEGAME_RUNTIME !== "test") throw new Error("MEMORY_ADAPTER_NOT_ALLOWED");
  const cached = memoryVaultStores.get(env);
  if (cached) return cached;
  const store = createSecretStoreAdapter({ type: "memory" });
  memoryVaultStores.set(env, store);
  return store;
}

export function createDeGameWorker(createDataAccess: DataAccessFactory = defaultDataAccessFactory) {
  return {
    async fetch(request: Request, env: DeGameWorkerEnv): Promise<Response> {
      const url = new URL(request.url);
      const path = url.pathname.replace(/\/+$/, "") || "/";
      if (request.method === "OPTIONS") {
        const requestedMethod = request.headers.get("Access-Control-Request-Method")?.toUpperCase();
        const allowedMethods = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"]);
        const requestedHeaders = (request.headers.get("Access-Control-Request-Headers") ?? "")
          .split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
        const allowedHeaders = new Set(["authorization", "content-type", "apikey", "x-client-info", "x-request-id", "x-idempotency-key", "x-requested-with"]);
        if ((requestedMethod && !allowedMethods.has(requestedMethod)) || requestedHeaders.some(header => !allowedHeaders.has(header))) {
          return new Response(null, { status: 403, headers: noStore });
        }
        return new Response(null, { status: 204, headers: noStore });
      }
      if (path === "/healthz") return json({
        service: "degame-api", runtime: env.DEGAME_RUNTIME, status: "ready", publicLive: "NO-GO",
        databaseConfigured: Boolean(env.DEGAME_HYPERDRIVE?.connectionString),
      });
      if (path === "/internal/db-check") {
        if (env.DEGAME_DB_DIAGNOSTICS_ENABLED !== "true") return new Response("Not found", { status: 404, headers: noStore });
        if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { ...noStore, allow: "GET" } });
        try {
          await authenticated(request, env, createDataAccess, async (tx, userId) => {
            const identity = await verifyDatabaseIdentity(tx);
            if (!identity || identity.database_role !== "authenticated" || identity.user_id !== userId) {
              throw new Error("Database role or auth.uid() validation failed");
            }
          });
          return json({ ok: true, databaseRole: "authenticated", authenticatedIdentityBound: true });
        } catch (error) {
          return json({ error: error instanceof HttpError ? error.message : "Database identity verification failed" },
            error instanceof HttpError ? error.status : error instanceof SupabaseAuthTokenRejectedError ? 401 : 503);
        }
      }
      try {
        if (path === "/api/admin/providers/vault" && request.method === "POST") {
          const rawBody = await request.text();
          let parsedBody: unknown = null;
          try { parsedBody = JSON.parse(rawBody); } catch { /* rejected below */ }
          const payload = readJsonObject(parsedBody);
          if (!payload || typeof payload.action !== "string") throw new HttpError(400, "A valid Vault action is required");
          const action = payload.action;
          const capability = String(payload.capability ?? "");
          const providerKey = String(payload.providerKey ?? "");
          const secretKind = payload.secretKind === "live" ? "live" : "test";
          const selectedAdapter = env.SECRET_STORE_ADAPTER ?? "cloudflare_kv";
          const assertion = request.headers.get("x-degame-vault-assertion");
          if (assertion) {
            const assertionKey = env.DEGAME_VAULT_RESOLVE_HMAC_KEY || env.DEGAME_VAULT_SERVICE_TOKEN;
            if (!assertionKey || !env.CENTRAL_VAULT_KEY) throw new HttpError(503, "Vault workload authentication is not configured");
            const scope = await verifyVaultResolveAssertion(assertion, assertionKey);
            const bodyHash = base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rawBody))));
            if (scope.requestHash !== bodyHash || scope.action !== action || scope.capability !== capability || scope.providerKey !== providerKey || scope.secretKind !== secretKind) {
              throw new HttpError(403, "Vault workload request scope mismatch");
            }
            let store: SecretStoreAdapter;
            try { store = createVaultStore(env, selectedAdapter); } catch { throw new HttpError(503, "SecretStoreAdapter initialization failed"); }
            const vault = createDataPlaneVault(store, createVaultCrypto(env.CENTRAL_VAULT_KEY));
            if (scope.action === "resolve") {
              const result = scope.actorId
                ? await vault.resolveCreatorCredential({ actorId: scope.actorId, capability: scope.capability as "live_destination_oauth" | "live_destination_relay" | "live_destination_session", providerKey })
                : await vault.resolve({ capability, providerKey, secretKind });
              return json(result ?? { secret: null, version: null });
            }
            if (!scope.actorId) throw new HttpError(403, "Vault actor is required");
            if (scope.action === "save" && typeof payload.secret === "string" && payload.secret.length > 0 && payload.secret.length <= 65536) {
              return json(await vault.saveCreatorCredential({ actorId: scope.actorId, capability: scope.capability as "live_destination_oauth" | "live_destination_relay" | "live_destination_session", providerKey, secret: payload.secret }));
            }
            if (scope.action === "revoke") return json(await vault.revokeCreatorCredential({ actorId: scope.actorId, capability: scope.capability as "live_destination_oauth" | "live_destination_relay" | "live_destination_session", providerKey }));
            throw new HttpError(400, "Invalid Vault workload action payload");
          }

          const adminResult = await authenticated(request, env, createDataAccess, async (tx, userId) => {
            const roles = await rows<{ role: string }>(tx, "select role from public.user_roles where user_id = $1 and role = 'super_admin' limit 1", [userId]);
            if (!roles.length) throw new HttpError(403, "Super administrator access required");
            if (action === "diagnostics") {
              const adapterConfigured = selectedAdapter === "cloudflare_kv" ? Boolean(env.DEGAME_CENTRAL_VAULT)
                : selectedAdapter === "http_vault" ? Boolean(env.SECRET_STORE_HTTP_URL && env.SECRET_STORE_HTTP_TOKEN)
                : selectedAdapter === "memory" && (env.DEGAME_RUNTIME === "local" || env.DEGAME_RUNTIME === "test");
              return { secretStoreAdapter: selectedAdapter, secretStoreConfigured: adapterConfigured ? "PRESENT" : "MISSING", encryptionKey: env.CENTRAL_VAULT_KEY ? "PRESENT" : "MISSING" };
            }
            if (!["save", "rotate", "delete", "rollback", "list", "self_test"].includes(action)) throw new HttpError(400, "Unsupported Control Plane Vault action");
            if (!env.CENTRAL_VAULT_KEY) throw new HttpError(503, "Central Vault encryption is not configured");
            let store: SecretStoreAdapter;
            try { store = createVaultStore(env, selectedAdapter); } catch { throw new HttpError(503, "SecretStoreAdapter initialization failed"); }
            const vault = createCentralVault(store, createVaultCrypto(env.CENTRAL_VAULT_KEY));
            const actor = { id: userId, role: "super_admin" };
            if (action === "self_test") {
              const testCapability = "vault_self_test";
              const testProviderKey = `self_test_${crypto.randomUUID().replace(/-/g, "")}`;
              const syntheticSecret = `degame-vault-self-test:${crypto.randomUUID()}`;
              try {
                await vault.save(actor, { capability: testCapability, providerKey: testProviderKey, secretKind: "test", secret: syntheticSecret });
                const resolved = await vault.resolve(testCapability, testProviderKey, "test");
                if (!resolved || resolved.secret !== syntheticSecret) throw new Error("VAULT_SELF_TEST_RESOLVE_MISMATCH");
                return { ok: true, adapter: store.adapterType, roundTrip: true, cleanup: "completed" };
              } finally {
                await vault.revoke(actor, { capability: testCapability, providerKey: testProviderKey, secretKind: "test" });
              }
            }
            if (!/^[a-z][a-z0-9_-]{1,63}$/.test(capability) || !/^[a-z][a-z0-9_-]{1,63}$/.test(providerKey)) throw new HttpError(400, "Invalid Vault scope");
            if ((action === "save" || action === "rotate") && typeof payload.secret === "string" && payload.secret.length > 0 && payload.secret.length <= 65536) return vault.save(actor, { capability, providerKey, secretKind, secret: payload.secret });
            if (action === "delete") return vault.revoke(actor, { capability, providerKey, secretKind });
            if (action === "rollback" && Number.isInteger(payload.targetVersion)) return vault.rollback(actor, { capability, providerKey, secretKind, targetVersion: Number(payload.targetVersion) });
            if (action === "list") {
              const records = await store.list(capability, providerKey, secretKind);
              return { versions: records.map(({ version, active, createdAt, createdBy }) => ({ version, active, createdAt, createdBy })) };
            }
            throw new HttpError(400, "Invalid Vault action payload");
          });
          return json(adminResult);
        }
        if (path === "/api/domains/resolve" && request.method === "GET") {
          let hostname: string;
          try { hostname = normalizeHostname(url.searchParams.get("hostname") ?? url.hostname); }
          catch { throw new HttpError(400, "A valid hostname is required"); }
          const result = await createDataAccess(env).withPublicTransaction(tx =>
            rows(tx, "select * from public.resolve_release_domain($1)", [hostname]));
          return json(result[0] ?? null);
        }
        if (path === "/api/me/profile" && request.method === "GET") {
          const result = await authenticated(request, env, createDataAccess, (tx, userId) =>
            rows(tx, `select ${PROFILE_SELECT} from public.profiles where user_id = $1 limit 1`, [userId]));
          return json(result[0] ?? null);
        }
        if (path === "/api/me/profile" && request.method === "PATCH") {
          const body = readJsonObject(await request.json());
          if (!body) throw new HttpError(400, "A JSON object is required");
          const changes = pickAllowed(body, PROFILE_UPDATES);
          if (!Object.keys(changes).length) throw new HttpError(400, "No supported profile fields supplied");
          const result = await authenticated(request, env, createDataAccess, async (tx, userId) => {
            const keys = Object.keys(changes); const values = keys.map(key => changes[key]);
            const assignments = keys.map((key, index) => `"${key}" = $${index + 1}`).join(", ");
            return rows(tx, `update public.profiles set ${assignments}, updated_at = now() where user_id = $${keys.length + 1} returning ${PROFILE_SELECT}`, [...values, userId]);
          });
          return json(result[0] ?? null);
        }
        if (path === "/api/pages" && request.method === "GET") {
          const handle = url.searchParams.get("handle");
          const result = await authenticated(request, env, createDataAccess, tx => handle
            ? rows(tx, `select ${PAGE_SELECT} from public.pages where handle = $1 and archived_at is null limit 1`, [handle])
            : rows(tx, `select ${PAGE_SELECT} from public.pages order by created_at desc limit 100`));
          return json(handle ? result[0] ?? null : result);
        }
        if (path === "/api/pages" && request.method === "POST") {
          const body = readJsonObject(await request.json());
          if (!body || typeof body.handle !== "string" || typeof body.display_name !== "string" || typeof body.page_type !== "string") {
            throw new HttpError(400, "handle, display_name and page_type are required");
          }
          const handle = body.handle.trim().toLowerCase();
          const displayName = body.display_name.trim();
          if (!/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(handle) || !displayName || displayName.length > 120) {
            throw new HttpError(400, "Invalid page handle or display name");
          }
          if (!["company","studio","event_organizer","church_ngo","school","other"].includes(body.page_type)) {
            throw new HttpError(400, "Invalid page type");
          }
          const result = await authenticated(request, env, createDataAccess, (tx, userId) => rows(tx,
            `insert into public.pages (handle,display_name,page_type,description,owner_user_id) values ($1,$2,$3,$4,$5) returning ${PAGE_SELECT}`,
            [handle, displayName, body.page_type, typeof body.description === "string" ? body.description.slice(0, 2000) : null, userId]));
          return json(result[0] ?? null, 201);
        }
        const pageMatch = /^\/api\/pages\/([0-9a-f-]+)$/.exec(path);
        if (pageMatch && request.method === "PATCH") {
          const body = readJsonObject(await request.json());
          if (!body) throw new HttpError(400, "A JSON object is required");
          const changes = pickAllowed(body, PAGE_UPDATES);
          if (!Object.keys(changes).length) throw new HttpError(400, "No supported page fields supplied");
          const result = await authenticated(request, env, createDataAccess, async tx => {
            const keys = Object.keys(changes); const values = keys.map(key => changes[key]);
            const assignments = keys.map((key, index) => `"${key}" = $${index + 1}`).join(", ");
            return rows(tx, `update public.pages set ${assignments}, updated_at = now() where id = $${keys.length + 1} and public.has_active_page_role(id, ARRAY['owner','admin']::text[]) returning ${PAGE_SELECT}`,
              [...values, pageMatch[1]]);
          });
          return json(result[0] ?? null);
        }
        if (path === "/api/discovery/content" && request.method === "GET") {
          const result = await authenticated(request, env, createDataAccess, tx =>
            rows(tx, `select ${CONTENT_SELECT} from public.content order by created_at desc limit 100`));
          return json(result);
        }
        if (path === "/api/discovery/screenings" && request.method === "GET") {
          const result = await authenticated(request, env, createDataAccess, tx =>
            rows(tx, `select ${SCREENING_SELECT} from public.screenings order by screening_date desc nulls last limit 100`));
          return json(result);
        }
        if (path === "/api/discovery/events" && request.method === "GET") {
          const result = await createDataAccess(env).withPublicTransaction(tx =>
            rows(tx, `select ${EVENT_SELECT} from public.events order by scheduled_at desc nulls last limit 100`));
          return json(result);
        }
        if (path === "/api/discovery/ticket-tiers" && request.method === "GET") {
          const rawEventId = url.searchParams.get("event_id");
          const eventId = rawEventId && /^[0-9a-f-]{36}$/i.test(rawEventId) ? rawEventId : null;
          if (rawEventId && !eventId) throw new HttpError(400, "event_id must be a UUID");
          const result = await authenticated(request, env, createDataAccess, tx =>
            rows(tx, `select ${TIER_SELECT} from public.ticket_tiers where ($1::uuid is null or event_id = $1::uuid) order by created_at desc limit 100`, [eventId]));
          return json(result);
        }
        return new Response("Not found", { status: 404, headers: noStore });
      } catch (error) {
        if (error instanceof HttpError) return json({ error: error.message }, error.status);
        if (error instanceof SupabaseAuthTokenRejectedError) return json({ error: "Authentication failed" }, 401);
        if (error instanceof SyntaxError) return json({ error: "Invalid JSON body" }, 400);
        return json({ error: "Request could not be completed" }, 500);
      }
    },
  };
}
export default createDeGameWorker();
