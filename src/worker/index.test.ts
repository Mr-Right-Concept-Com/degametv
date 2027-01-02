import assert from "node:assert/strict";
import test from "node:test";
import { createDeGameWorker, createDataPlaneVault, resolveWithWorkloadAssertion, verifyVaultResolveAssertion, type DeGameWorkerEnv } from "./index";
import { createVaultCrypto, createMemorySecretStoreAdapter } from "../lib/server/central-vault";
import type { DataAccessPort, PgTransaction, VerifiedSupabaseIdentity } from "../server/platform/postgres-data-access";

const env: DeGameWorkerEnv = {
  DEGAME_RUNTIME: "cloudflare-workers",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_JWT_ISSUER: "https://example.supabase.co/auth/v1",
  DEGAME_DB_DIAGNOSTICS_ENABLED: "true",
  DEGAME_HYPERDRIVE: { connectionString: "postgres://user:pass@example.test:5432/postgres" },
};

function identity(): VerifiedSupabaseIdentity {
  return {
    subject: "user-123",
    role: "authenticated",
    claims: { sub: "user-123", role: "authenticated" },
  };
}

function accessWith(row: { database_role: string; user_id: string | null }): DataAccessPort {
  return {
    async withUserTransaction<T>(
      _token: string,
      operation: (transaction: PgTransaction, identity: VerifiedSupabaseIdentity) => Promise<T>,
    ): Promise<T> {
      const transaction: PgTransaction = {
        async query<Row>() {
          return { rows: [row as Row], rowCount: 1 };
        },
      };
      return operation(transaction, identity());
    },
    async withPublicTransaction<T>(operation: (transaction: PgTransaction) => Promise<T>): Promise<T> {
      const transaction: PgTransaction = {
        async query<Row>() { return { rows: [row as Row], rowCount: 1 }; },
      };
      return operation(transaction);
    },
  };
}

const vaultEnv: DeGameWorkerEnv = {
  ...env,
  DEGAME_RUNTIME: "test",
  SECRET_STORE_ADAPTER: "memory",
  CENTRAL_VAULT_KEY: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
  DEGAME_VAULT_RESOLVE_HMAC_KEY: "slice-one-workload-hmac-test-key",
};

function vaultAccess(role: string): DataAccessPort {
  return {
    async withUserTransaction<T>(_token: string, operation: (transaction: PgTransaction, identity: VerifiedSupabaseIdentity) => Promise<T>): Promise<T> {
      const transaction: PgTransaction = {
        async query<Row>() { const rows = role === "super_admin" ? [{ role } as Row] : []; return { rows, rowCount: rows.length }; },
      };
      return operation(transaction, identity());
    },
    async withPublicTransaction<T>(operation: (transaction: PgTransaction) => Promise<T>): Promise<T> {
      const transaction: PgTransaction = { async query<Row>() { return { rows: [] as Row[], rowCount: 0 }; } };
      return operation(transaction);
    },
  };
}

function vaultRequest(action: string, authorization?: string): Request {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (authorization) headers.authorization = authorization;
  return new Request("https://worker.example/api/admin/providers/vault", {
    method: "POST",
    headers,
    body: JSON.stringify({
      action,
      capability: "vault_test",
      providerKey: "provider_test",
      secretKind: "test",
      secret: "rotated-secret-value",
    }),
  });
}

test("health endpoint reports configuration only and never exposes connection details", async () => {
  const worker = createDeGameWorker(() => accessWith({ database_role: "authenticated", user_id: "user-123" }));
  const response = await worker.fetch(new Request("https://worker.example/healthz"), env);
  const body = await response.json() as Record<string, unknown>;

  assert.equal(response.status, 200);
  assert.equal(body.databaseConfigured, true);
  assert.equal(body.publicLive, "NO-GO");
  assert.equal("connectionString" in body, false);
});

test("database diagnostic is disabled unless explicitly enabled", async () => {
  const worker = createDeGameWorker(() => accessWith({ database_role: "authenticated", user_id: "user-123" }));
  const response = await worker.fetch(
    new Request("https://worker.example/internal/db-check", { headers: { authorization: "Bearer token" } }),
    { ...env, DEGAME_DB_DIAGNOSTICS_ENABLED: "false" },
  );
  assert.equal(response.status, 404);
});

test("database diagnostic requires a bearer token", async () => {
  const worker = createDeGameWorker(() => accessWith({ database_role: "authenticated", user_id: "user-123" }));
  const response = await worker.fetch(new Request("https://worker.example/internal/db-check"), env);
  assert.equal(response.status, 401);
});

test("database diagnostic confirms authenticated role and auth.uid without returning user data", async () => {
  const worker = createDeGameWorker(() => accessWith({ database_role: "authenticated", user_id: "user-123" }));
  const response = await worker.fetch(
    new Request("https://worker.example/internal/db-check", { headers: { authorization: "Bearer valid-token" } }),
    env,
  );
  const body = await response.json() as Record<string, unknown>;

  assert.equal(response.status, 200);
  assert.deepEqual(body, {
    ok: true,
    databaseRole: "authenticated",
    authenticatedIdentityBound: true,
  });
});

test("database diagnostic fails closed if the effective role or auth.uid is wrong", async () => {
  const worker = createDeGameWorker(() => accessWith({ database_role: "degame_hyperdrive_app", user_id: null }));
  const response = await worker.fetch(
    new Request("https://worker.example/internal/db-check", { headers: { authorization: "Bearer valid-token" } }),
    env,
  );
  assert.equal(response.status, 503);
});

test("database diagnostic rejects an auth.uid() that does not match the verified token subject", async () => {
  const worker = createDeGameWorker(() => accessWith({ database_role: "authenticated", user_id: "different-user" }));
  const response = await worker.fetch(
    new Request("https://worker.example/internal/db-check", { headers: { authorization: "Bearer valid-token" } }),
    env,
  );
  assert.equal(response.status, 503);
});

test("Slice A profile endpoints require a verified bearer token and do not call the database unauthenticated", async () => {
  let called = false;
  const worker = createDeGameWorker(() => { called = true; return accessWith({ database_role: "authenticated", user_id: "user-123" }); });
  const response = await worker.fetch(new Request("https://worker.example/api/me/profile"), env);
  assert.equal(response.status, 401);
  assert.equal(called, false);
});

test("Slice A public event discovery uses the anon transaction and projects no playback manifest", async () => {
  const statements: string[] = [];
  const access: DataAccessPort = {
    async withUserTransaction<T>(): Promise<T> { throw new Error("public event discovery must not require auth"); },
    async withPublicTransaction<T>(operation: (transaction: PgTransaction) => Promise<T>): Promise<T> {
      const tx: PgTransaction = { async query<Row>(sql: string) { statements.push(sql); return { rows: [] as Row[], rowCount: 0 }; } };
      return operation(tx);
    },
  };
  const worker = createDeGameWorker(() => access);
  const response = await worker.fetch(new Request("https://worker.example/api/discovery/events"), env);
  assert.equal(response.status, 200);
  assert.match(statements[0], /select id,legacy_screening_id/);
  assert.doesNotMatch(statements[0], /playback_manifest/);
});

test("Slice A profile updates are allowlisted and never write KYC or role fields", async () => {
  let statement = "";
  let values: readonly unknown[] = [];
  const access: DataAccessPort = {
    async withUserTransaction<T>(_token: string, operation: (transaction: PgTransaction, identity: VerifiedSupabaseIdentity) => Promise<T>): Promise<T> {
      const tx: PgTransaction = { async query<Row>(sql: string, params: readonly unknown[] = []) { statement = sql; values = params; return { rows: [] as Row[], rowCount: 0 }; } };
      return operation(tx, identity());
    },
    async withPublicTransaction<T>(): Promise<T> { throw new Error("profile update must remain authenticated"); },
  };
  const worker = createDeGameWorker(() => access);
  const response = await worker.fetch(new Request("https://worker.example/api/me/profile", {
    method: "PATCH", headers: { authorization: "Bearer verified-token", "content-type": "application/json" },
    body: JSON.stringify({ display_name: "Right", kyc_status: "verified", user_id: "attacker" }),
  }), env);
  assert.equal(response.status, 200);
  assert.match(statement, /"display_name" = \$1/);
  assert.doesNotMatch(statement, /kyc_status|set[^]*?"user_id"/);
  assert.deepEqual(values, ["Right", "user-123"]);
});

test("domain resolution is a public RLS-bound read and does not require a bearer token", async () => {
  const domain = { content_id: "content-1", content_slug: "premiere", content_title: "Premiere", content_type: "film", screening_id: null, domain_branding: {} };
  const worker = createDeGameWorker(() => ({
    async withUserTransaction<T>(): Promise<T> { throw new Error("public domain resolution must not require auth"); },
    async withPublicTransaction<T>(operation: (transaction: PgTransaction) => Promise<T>): Promise<T> {
      return operation({ async query<Row>() { return { rows: [domain as Row], rowCount: 1 }; } });
    },
  }));
  const response = await worker.fetch(new Request("https://worker.example/api/domains/resolve?hostname=degametv.com"), env);
  assert.equal(response.status, 200);
  assert.equal((await response.json() as Record<string, unknown>).content_slug, "premiere");
});

test("public event discovery uses the anon transaction and excludes private playback manifests", async () => {
  let sql = "";
  const event = { id: "event-1", title: "Public event", status: "SCHEDULED" };
  const worker = createDeGameWorker(() => ({
    async withUserTransaction<T>(): Promise<T> { throw new Error("public event discovery must not require auth"); },
    async withPublicTransaction<T>(operation: (transaction: PgTransaction) => Promise<T>): Promise<T> {
      return operation({ async query<Row>(text: string) { sql = text; return { rows: [event as Row], rowCount: 1 }; } });
    },
  }));
  const response = await worker.fetch(new Request("https://worker.example/api/discovery/events"), env);
  assert.equal(response.status, 200);
  assert.equal((await response.json() as Array<Record<string, unknown>>)[0]?.title, "Public event");
  assert.match(sql, /from public\.events/);
  assert.doesNotMatch(sql, /playback_manifest/i);
});

 
test("legacy static service-token Vault actions are rejected", async () => {
  const worker = createDeGameWorker(() => accessWith({ database_role: "authenticated", user_id: "user-123" }));
  const vaultEnv: DeGameWorkerEnv = {
    ...env, DEGAME_RUNTIME: "test", SECRET_STORE_ADAPTER: "memory",
    CENTRAL_VAULT_KEY: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
  };
  for (const action of ["service_save", "service_delete", "diagnostics"]) {
    const response = await worker.fetch(new Request("https://worker.example/api/admin/providers/vault", {
      method: "POST",
      headers: { "content-type": "application/json", "x-degame-vault-service-token": "legacy-token" },
      body: JSON.stringify({ action, capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live", secret: "opaque" }),
    }), vaultEnv);
    assert.equal(response.status, 401, action);
  }
});

test("Control Plane Vault diagnostics rejects unauthenticated and legacy service-token requests", async () => {
  const worker = createDeGameWorker(() => vaultAccess("super_admin"));
  const noAuth = await worker.fetch(vaultRequest("diagnostics"), vaultEnv);
  assert.equal(noAuth.status, 401);
  const legacy = await worker.fetch(new Request("https://worker.example/api/admin/providers/vault", {
    method: "POST", headers: { "content-type": "application/json", "x-degame-vault-service-token": "legacy-token" },
    body: JSON.stringify({ action: "diagnostics" }),
  }), vaultEnv);
  assert.equal(legacy.status, 401);
});

test("browser preflight supports bearer-authenticated API calls without cookie credentials", async () => {
  const worker = createDeGameWorker();
  const preflight = await worker.fetch(new Request("https://worker.example/api/admin/providers/vault", {
    method: "OPTIONS",
    headers: {
      Origin: "https://degametv.com",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type",
    },
  }), env);
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "*");
  assert.match(preflight.headers.get("access-control-allow-methods") ?? "", /POST/);
  assert.match(preflight.headers.get("access-control-allow-headers") ?? "", /authorization/i);
  assert.match(preflight.headers.get("access-control-allow-headers") ?? "", /content-type/i);
  assert.equal(preflight.headers.get("access-control-allow-credentials"), null);

  const denied = await worker.fetch(new Request("https://worker.example/api/admin/providers/vault", {
    method: "OPTIONS",
    headers: {
      Origin: "https://degametv.com",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,x-unregistered-header",
    },
  }), env);
  assert.equal(denied.status, 403);
});

test("Control Plane Vault denies non-admin and permits super_admin diagnostics", async () => {
  const nonAdmin = createDeGameWorker(() => vaultAccess("creator"));
  assert.equal((await nonAdmin.fetch(vaultRequest("diagnostics", "Bearer valid-token"), vaultEnv)).status, 403);
  const admin = createDeGameWorker(() => vaultAccess("super_admin"));
  const response = await admin.fetch(vaultRequest("diagnostics", "Bearer valid-token"), vaultEnv);
  assert.equal(response.status, 200);
  const body = await response.json() as Record<string, unknown>;
  assert.equal(body.secretStoreAdapter, "memory");
});

test("Control Plane Vault rotate is available only to super_admin and writes a new version", async () => {
  const denied = createDeGameWorker(() => vaultAccess("creator"));
  assert.equal((await denied.fetch(vaultRequest("rotate", "Bearer valid-token"), vaultEnv)).status, 403);
  const admin = createDeGameWorker(() => vaultAccess("super_admin"));
  const response = await admin.fetch(vaultRequest("rotate", "Bearer valid-token"), vaultEnv);
  assert.equal(response.status, 200);
  const body = await response.json() as Record<string, unknown>;
  assert.equal(body.version, 1);
});

test("Control Plane Vault self_test performs isolated save-resolve-delete round trip", async () => {
  const worker = createDeGameWorker(() => vaultAccess("super_admin"));
  const response = await worker.fetch(vaultRequest("self_test", "Bearer valid-token"), vaultEnv);
  assert.equal(response.status, 200);
  const body = await response.json() as Record<string, unknown>;
  assert.equal(body.ok, true);
  assert.equal(body.roundTrip, true);
  assert.equal(body.cleanup, "completed");
});

function encode64(value: Uint8Array) { return btoa(String.fromCharCode(...value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, ""); }
async function workloadAssertion(secret: string, scope: Record<string, unknown>) {
  const encoded = encode64(new TextEncoder().encode(JSON.stringify(scope)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(encoded));
  return `${encoded}.${encode64(new Uint8Array(signature))}`;
}

test("Data Plane in-process Vault saves, resolves and revokes creator credentials without admin actor", async () => {
  const store = createMemorySecretStoreAdapter();
  const vault = createDataPlaneVault(store, createVaultCrypto("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="));
  const input = { capability: "live_destination_oauth" as const, providerKey: "connection_1234567890abcdef" };
  const actorId = "11111111-1111-4111-8111-111111111111";
  const saved = await vault.saveCreatorCredential({ ...input, actorId, secret: "creator-access-token" });
  assert.equal(saved.version, 1);
  assert.deepEqual(await vault.resolveCreatorCredential({ ...input, actorId }), { secret: "creator-access-token", version: 1 });
  assert.equal(await vault.resolveCreatorCredential({ ...input, actorId: "22222222-2222-4222-8222-222222222222" }), null);
  assert.equal(await vault.resolve({ ...input, secretKind: "live" }), null, "creator credentials cannot be resolved through the global provider scope");
  assert.deepEqual(await vault.revokeCreatorCredential({ ...input, actorId }), { revoked: true });
  assert.equal(await vault.resolveCreatorCredential({ ...input, actorId }), null);
});

test("Data Plane HMAC assertion enforces short-lived scoped resolve and mutation assertions", async () => {
  const secret = "slice-one-workload-hmac-test-key";
  const now = 1_900_000_000_000;
  const base = { aud: "degame-vault-resolve", action: "resolve", capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live", actorId: "11111111-1111-4111-8111-111111111111", requestHash: "A".repeat(43), iat: Math.floor(now / 1000), exp: Math.floor(now / 1000) + 45 };
  const allowed = await workloadAssertion(secret, base);
  assert.equal((await verifyVaultResolveAssertion(allowed, secret, now)).action, "resolve");
  const store = createMemorySecretStoreAdapter();
  const vault = createDataPlaneVault(store, createVaultCrypto("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="));
  await vault.saveCreatorCredential({ actorId: base.actorId, capability: "live_destination_oauth", providerKey: base.providerKey, secret: "assertion-resolved-token" });
  assert.deepEqual(await resolveWithWorkloadAssertion(vault, allowed, secret, now), { secret: "assertion-resolved-token", version: 1 });
  const unscopedResolve = await workloadAssertion(secret, { ...base, actorId: undefined });
  await assert.rejects(() => verifyVaultResolveAssertion(unscopedResolve, secret, now), /scope denied/i);
  const mutation = await workloadAssertion(secret, { ...base, action: "save" });
  assert.equal((await verifyVaultResolveAssertion(mutation, secret, now)).action, "save");
  const invalidMutation = await workloadAssertion(secret, { ...base, action: "save", actorId: undefined });
  await assert.rejects(() => verifyVaultResolveAssertion(invalidMutation, secret, now), /scope denied/i);
  const expired = await workloadAssertion(secret, { ...base, exp: Math.floor(now / 1000) - 1 });
  await assert.rejects(() => verifyVaultResolveAssertion(expired, secret, now), /expired/i);
});


test("legacy service-token secret is accepted only as an HMAC key alias", async () => {
  const secret = "legacy-vault-service-token-test-key";
  const body = JSON.stringify({ action: "save", capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live", secret: "creator-token" });
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body)));
  const now = Math.floor(Date.now() / 1000);
  const assertion = await workloadAssertion(secret, {
    aud: "degame-vault-resolve", action: "save", capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live",
    actorId: "11111111-1111-4111-8111-111111111111", requestHash: encode64(digest), iat: now, exp: now + 30,
  });
  const legacyKeyEnv: DeGameWorkerEnv = { ...vaultEnv, DEGAME_VAULT_RESOLVE_HMAC_KEY: undefined, DEGAME_VAULT_SERVICE_TOKEN: secret };
  const worker = createDeGameWorker();
  const response = await worker.fetch(new Request("https://worker.example/api/admin/providers/vault", {
    method: "POST", headers: { "content-type": "application/json", "x-degame-vault-assertion": assertion }, body,
  }), legacyKeyEnv);
  assert.equal(response.status, 200);
  assert.equal((await response.json() as { version: number }).version, 1);
});

test("Vault workload route accepts a body-bound signed creator credential write without a static service token", async () => {
  const secret = "slice-one-workload-hmac-test-key";
  const body = JSON.stringify({ action: "save", capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live", secret: "creator-token" });
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body)));
  const requestHash = encode64(digest);
  const now = Math.floor(Date.now() / 1000);
  const assertion = await workloadAssertion(secret, {
    aud: "degame-vault-resolve", action: "save", capability: "live_destination_oauth",
    providerKey: "connection_1234567890abcdef", secretKind: "live",
    actorId: "11111111-1111-4111-8111-111111111111", requestHash,
    iat: now, exp: now + 30,
  });
  const worker = createDeGameWorker();
  const response = await worker.fetch(new Request("https://worker.example/api/admin/providers/vault", {
    method: "POST", headers: { "content-type": "application/json", "x-degame-vault-assertion": assertion }, body,
  }), vaultEnv);
  assert.equal(response.status, 200);
  assert.equal((await response.json() as { version: number }).version, 1);

  const resolveBody = JSON.stringify({ action: "resolve", capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live" });
  const resolveDigest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(resolveBody)));
  const resolveHash = encode64(resolveDigest);
  const resolveAssertion = await workloadAssertion(secret, {
    aud: "degame-vault-resolve", action: "resolve", capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live",
    actorId: "11111111-1111-4111-8111-111111111111", requestHash: resolveHash, iat: now, exp: now + 30,
  });
  const resolved = await worker.fetch(new Request("https://worker.example/api/admin/providers/vault", {
    method: "POST", headers: { "content-type": "application/json", "x-degame-vault-assertion": resolveAssertion }, body: resolveBody,
  }), vaultEnv);
  assert.equal(resolved.status, 200);
  assert.deepEqual(await resolved.json(), { secret: "creator-token", version: 1 });

  const otherActorAssertion = await workloadAssertion(secret, {
    aud: "degame-vault-resolve", action: "resolve", capability: "live_destination_oauth", providerKey: "connection_1234567890abcdef", secretKind: "live",
    actorId: "22222222-2222-4222-8222-222222222222", requestHash: resolveHash, iat: now, exp: now + 30,
  });
  const isolated = await worker.fetch(new Request("https://worker.example/api/admin/providers/vault", {
    method: "POST", headers: { "content-type": "application/json", "x-degame-vault-assertion": otherActorAssertion }, body: resolveBody,
  }), vaultEnv);
  assert.equal(isolated.status, 200);
  assert.deepEqual(await isolated.json(), { secret: null, version: null });
});
