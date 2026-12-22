import assert from "node:assert/strict";
import test from "node:test";
import { createDeGameWorker, type DeGameWorkerEnv } from "./index";
import type { DataAccessPort, PgTransaction, VerifiedSupabaseIdentity } from "../server/platform/postgres-data-access";

const env: DeGameWorkerEnv = {
  DEGAME_RUNTIME: "cloudflare-workers",
  DEGAME_PUBLIC_ORIGIN: "https://degame.tv",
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
