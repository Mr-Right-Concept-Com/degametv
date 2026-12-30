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
  DEGAME_VAULT_SERVICE_TOKEN?: string;
  SECRET_STORE_ADAPTER?: "cloudflare_kv" | "http_vault" | "memory";
  SECRET_STORE_HTTP_URL?: string;
  SECRET_STORE_HTTP_TOKEN?: string;
  DEGAME_API_URL?: string;
}
interface DbIdentityRow { readonly database_role: string; readonly user_id: string | null }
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
const noStore = { "cache-control": "no-store" };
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

export function createDeGameWorker(createDataAccess: DataAccessFactory = defaultDataAccessFactory) {
  return {
    async fetch(request: Request, env: DeGameWorkerEnv): Promise<Response> {
      const url = new URL(request.url);
      const path = url.pathname.replace(/\/+$/, "") || "/";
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
          const payload = await request.json() as Record<string, unknown>;
          const action = payload.action;
          const selectedAdapter = env.SECRET_STORE_ADAPTER ?? "cloudflare_kv";
          if (action === "diagnostics" && env.DEGAME_VAULT_SERVICE_TOKEN && request.headers.get("x-degame-vault-service-token") === env.DEGAME_VAULT_SERVICE_TOKEN) {
            const adapterConfigured = selectedAdapter === "cloudflare_kv" ? Boolean(env.DEGAME_CENTRAL_VAULT)
              : selectedAdapter === "http_vault" ? Boolean(env.SECRET_STORE_HTTP_URL && env.SECRET_STORE_HTTP_TOKEN)
              : selectedAdapter === "memory";
            return json({
              apiUrl: env.DEGAME_API_URL ? "PRESENT" : "MISSING",
              vaultServiceToken: env.DEGAME_VAULT_SERVICE_TOKEN ? "PRESENT" : "MISSING",
              secretStoreAdapter: selectedAdapter,
              secretStoreConfigured: adapterConfigured ? "PRESENT" : "MISSING",
              encryptionKey: env.CENTRAL_VAULT_KEY ? "PRESENT" : "MISSING",
            });
          }
          if (action === "diagnostics") {
            const diagnostic = await authenticated(request, env, createDataAccess, async (tx, userId) => {
              const roles = await rows<{ role: string }>(tx, "select role from public.user_roles where user_id = $1 and role = 'super_admin' limit 1", [userId]);
              if (!roles.length) throw new HttpError(403, "Super administrator access required");
              const configured = selectedAdapter === "cloudflare_kv" ? Boolean(env.DEGAME_CENTRAL_VAULT)
                : selectedAdapter === "http_vault" ? Boolean(env.SECRET_STORE_HTTP_URL && env.SECRET_STORE_HTTP_TOKEN)
                : selectedAdapter === "memory" && (env.DEGAME_RUNTIME === "local" || env.DEGAME_RUNTIME === "test");
              return {
                apiUrl: env.DEGAME_API_URL ? "PRESENT" : "MISSING",
                vaultServiceToken: env.DEGAME_VAULT_SERVICE_TOKEN ? "PRESENT" : "MISSING",
                secretStoreAdapter: selectedAdapter,
                secretStoreConfigured: configured ? "PRESENT" : "MISSING",
                encryptionKey: env.CENTRAL_VAULT_KEY ? "PRESENT" : "MISSING",
              };
            });
            return json(diagnostic);
          }
          if (!env.CENTRAL_VAULT_KEY) return json({ error: "Central Vault encryption is not configured." }, 503);
          const capability = String(payload.capability ?? "");
          const providerKey = String(payload.providerKey ?? "");
          const secretKind = payload.secretKind === "live" ? "live" : "test";
          const adapterType = env.SECRET_STORE_ADAPTER ?? "cloudflare_kv";
          let store: SecretStoreAdapter;
          try {
            if (adapterType === "cloudflare_kv") {
              if (!env.DEGAME_CENTRAL_VAULT) return json({ error: "Selected SecretStoreAdapter is not configured." }, 503);
              store = createSecretStoreAdapter({ type: "cloudflare_kv", binding: env.DEGAME_CENTRAL_VAULT });
            } else if (adapterType === "http_vault") {
              if (!env.SECRET_STORE_HTTP_URL || !env.SECRET_STORE_HTTP_TOKEN) return json({ error: "Selected SecretStoreAdapter is not configured." }, 503);
              store = createSecretStoreAdapter({ type: "http_vault", endpoint: env.SECRET_STORE_HTTP_URL, token: env.SECRET_STORE_HTTP_TOKEN });
            } else if (adapterType === "memory") {
              if (env.DEGAME_RUNTIME !== "local" && env.DEGAME_RUNTIME !== "test") return json({ error: "Memory SecretStoreAdapter is restricted to local and test runtimes." }, 403);
              store = createSecretStoreAdapter({ type: "memory" });
            } else {
              return json({ error: "Unsupported SecretStoreAdapter type." }, 503);
            }
          } catch {
            return json({ error: "SecretStoreAdapter initialization failed." }, 503);
          }
          const vault = createCentralVault(store, createVaultCrypto(env.CENTRAL_VAULT_KEY!));
          const hasVaultServiceToken = Boolean(env.DEGAME_VAULT_SERVICE_TOKEN && request.headers.get("x-degame-vault-service-token") === env.DEGAME_VAULT_SERVICE_TOKEN);
          if (action === "service_save" || action === "service_delete") {
            if (!hasVaultServiceToken) return json({ error: "Authentication required" }, 401);
            const actorId = typeof payload.actorId === "string" ? payload.actorId : "";
            const scopedKey = (capability === "live_destination_oauth" && /^(state|connection)_[a-z0-9_-]{8,58}$/.test(providerKey))
              || (capability === "live_destination_relay" && /^relay_[a-z0-9_-]{8,58}$/.test(providerKey))
              || (capability === "live_destination_session" && /^target_[a-z0-9_-]{8,58}$/.test(providerKey));
            if (!scopedKey || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(actorId) || secretKind !== "live") {
              return json({ error: "Invalid scoped Vault service operation" }, 400);
            }
            const actor = { id: actorId, role: "super_admin" };
            if (action === "service_save" && typeof payload.secret === "string" && payload.secret.length > 0 && payload.secret.length <= 65536) {
              return json(await vault.save(actor, { capability, providerKey, secretKind, secret: payload.secret }));
            }
            if (action === "service_delete") return json(await vault.revoke(actor, { capability, providerKey, secretKind }));
            return json({ error: "Invalid scoped Vault service operation" }, 400);
          }
          if ((action === "resolve" || action === "diagnostics") && hasVaultServiceToken) {
            if (action === "diagnostics") return json({
              apiUrl: env.DEGAME_API_URL ? "PRESENT" : "MISSING",
              vaultServiceToken: env.DEGAME_VAULT_SERVICE_TOKEN ? "PRESENT" : "MISSING",
              secretStoreAdapter: adapterType,
              encryptionKey: env.CENTRAL_VAULT_KEY ? "PRESENT" : "MISSING",
            });
            return json(await vault.resolve(capability, providerKey, secretKind));
          }
          const result = await authenticated(request, env, createDataAccess, async (tx, userId) => {
            const roles = await rows<{ role: string }>(tx, "select role from public.user_roles where user_id = $1 and role = 'super_admin' limit 1", [userId]);
            if (!roles.length) throw new HttpError(403, "Super administrator access required");
            const actor = { id: userId, role: roles[0].role };
            if (action === "save" && typeof payload.secret === "string") {
              return vault.save(actor, { capability, providerKey, secretKind, secret: payload.secret });
            }
            if (action === "delete") return vault.revoke(actor, { capability, providerKey, secretKind });
            if (action === "rollback" && Number.isInteger(payload.targetVersion)) {
              return vault.rollback(actor, { capability, providerKey, secretKind, targetVersion: Number(payload.targetVersion) });
            }
            if (action === "list") {
              const records = await store.list(capability, providerKey, secretKind);
              return { versions: records.map(({ version, active, createdAt, createdBy }) => ({ version, active, createdAt, createdBy })) };
            }
            if (action === "resolve") {
              const result = await vault.resolve(capability, providerKey, secretKind);
              return result;
            }
            throw new HttpError(400, "Unsupported Central Vault action");
          });
          return json(result);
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
