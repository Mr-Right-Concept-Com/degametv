import assert from "node:assert/strict";
import test from "node:test";
import { createDeGameWorker, type DeGameWorkerEnv } from "./index";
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
  };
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

test("Slice A discovery executes through the authenticated transaction and projects no playback manifest", async () => {
  const statements: string[] = [];
  const access: DataAccessPort = {
    async withUserTransaction<T>(_token: string, operation: (transaction: PgTransaction, identity: VerifiedSupabaseIdentity) => Promise<T>): Promise<T> {
      const tx: PgTransaction = { async query<Row>(sql: string) { statements.push(sql); return { rows: [] as Row[], rowCount: 0 }; } };
      return operation(tx, identity());
    },
  };
  const worker = createDeGameWorker(() => access);
  const response = await worker.fetch(new Request("https://worker.example/api/discovery/events", { headers: { authorization: "Bearer verified-token" } }), env);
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
