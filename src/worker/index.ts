/**
 * DeGame Workers runtime foundation.
 *
 * Application routes remain unmigrated. The opt-in database diagnostic route
 * validates the Supabase Auth -> transaction-local RLS identity -> Hyperdrive
 * path without returning application data or mutating production records.
 */
import { NodePostgresHyperdrivePool } from "../server/platform/node-postgres-pool";
import { createPostgresDataAccess } from "../server/platform/postgres-hyperdrive";
import type { DataAccessPort, PgTransaction } from "../server/platform/postgres-data-access";
import {
  SupabaseAuthApiVerifier,
  SupabaseAuthTokenRejectedError,
} from "../server/platform/supabase-auth-api-verifier";

export interface DeGameWorkerEnv {
  DEGAME_RUNTIME: string;
  DEGAME_PUBLIC_ORIGIN: string;
  SUPABASE_URL: string;
  SUPABASE_JWT_ISSUER: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  DEGAME_DB_DIAGNOSTICS_ENABLED?: string;
  DEGAME_HYPERDRIVE?: { connectionString: string };
  DEGAME_OBJECTS?: unknown;
}

interface DbIdentityRow {
  readonly database_role: string;
  readonly user_id: string | null;
}

export type DataAccessFactory = (env: DeGameWorkerEnv) => DataAccessPort;

function defaultDataAccessFactory(env: DeGameWorkerEnv): DataAccessPort {
  if (!env.SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("SUPABASE_PUBLISHABLE_KEY is required for Auth API verification");
  }
  return createPostgresDataAccess({
    env,
    createPool: connectionString => new NodePostgresHyperdrivePool(connectionString),
    verifier: new SupabaseAuthApiVerifier({
      supabaseUrl: env.SUPABASE_URL,
      publishableKey: env.SUPABASE_PUBLISHABLE_KEY,
    }),
  });
}

async function verifyDatabaseIdentity(
  transaction: PgTransaction,
): Promise<DbIdentityRow | undefined> {
  const result = await transaction.query<DbIdentityRow>(
    "SELECT current_user::text AS database_role, auth.uid()::text AS user_id",
  );
  return result.rows[0];
}

export function createDeGameWorker(
  createDataAccess: DataAccessFactory = defaultDataAccessFactory,
) {
  return {
    async fetch(request: Request, env: DeGameWorkerEnv): Promise<Response> {
      const url = new URL(request.url);

      if (url.pathname === "/healthz") {
        return Response.json({
          service: "degame-api",
          runtime: env.DEGAME_RUNTIME,
          status: "ready",
          publicLive: "NO-GO",
          databaseConfigured: Boolean(env.DEGAME_HYPERDRIVE?.connectionString),
        }, { headers: { "cache-control": "no-store" } });
      }

      if (url.pathname === "/internal/db-check") {
        if (env.DEGAME_DB_DIAGNOSTICS_ENABLED !== "true") {
          return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
        }
        if (request.method !== "GET") {
          return new Response("Method not allowed", {
            status: 405,
            headers: { allow: "GET", "cache-control": "no-store" },
          });
        }

        const authorization = request.headers.get("authorization") ?? "";
        const tokenMatch = /^Bearer\s+(.+)$/i.exec(authorization);
        if (!tokenMatch) {
          return Response.json({ error: "Authentication required" }, {
            status: 401,
            headers: { "cache-control": "no-store" },
          });
        }

        try {
          const dataAccess = createDataAccess(env);
          await dataAccess.withUserTransaction(
            tokenMatch[1],
            async (transaction, identity) => {
              const identityResult = await verifyDatabaseIdentity(transaction);
              if (
                !identityResult ||
                identityResult.database_role !== "authenticated" ||
                identityResult.user_id !== identity.subject
              ) {
                throw new Error("Database role or auth.uid() validation failed");
              }
              return true;
            },
          );
          return Response.json({
            ok: true,
            databaseRole: "authenticated",
            authenticatedIdentityBound: true,
          }, { headers: { "cache-control": "no-store" } });
        } catch (error) {
          const status = error instanceof SupabaseAuthTokenRejectedError ? 401 : 503;
          return Response.json({ error: status === 401 ? "Authentication failed" : "Database identity verification failed" }, {
            status,
            headers: { "cache-control": "no-store" },
          });
        }
      }

      return new Response("DeGame Workers runtime foundation; application routes are not migrated.", {
        status: 501,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    },
  };
}

export default createDeGameWorker();
