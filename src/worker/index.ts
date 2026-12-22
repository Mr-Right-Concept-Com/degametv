/**
 * DeGame Workers runtime foundation.
 *
 * Application routes remain unmigrated. The opt-in database diagnostic route
 * validates the Supabase Auth -> transaction-local RLS identity -> Hyperdrive
 * path without returning application data or mutating production records.
 */
import { NodePostgresHyperdrivePool } from "../server/platform/node-postgres-pool";
import { createPostgresDataAccess } from "../server/platform/postgres-hyperdrive";
import type { DataAccessPort, PgTransaction, VerifiedSupabaseIdentity } from "../server/platform/postgres-data-access";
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
  createDataAccess: Dat...[truncated]