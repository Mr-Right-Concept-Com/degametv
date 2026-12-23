/** DeGame API Worker. Application SQL runs only inside verified, RLS-bound transactions. */
import { NodePostgresHyperdrivePool } from "../server/platform/node-postgres-pool";
import { createPostgresDataAccess } from "../server/platform/postgres-hyperdrive";
import type { DataAccessPort, PgTransaction } from "../server/platform/postgres-data-access";
import { SupabaseAuthApiVerifier, SupabaseAuthTokenRejectedError } from "../server/platform/supabase-auth-api-verifier";
import { normalizeHostname } from "../platform/portability/contracts";

export interface DeGameWorkerEnv {
  DEGAME_RUNTIME: string;
  SUPABASE_URL: string;
  SUPABASE_JWT_ISSUER: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  DEGAME_DB_DIAGNOSTICS_ENABLED?: string;
  DEGAME_HYPERDRIVE?: { connectionString: string };
  DEGAME_OBJECTS?: unknown;
  DEGAME_AI_ENABLED?: string;
  DEGAME_AI_BASE_URL?: string;
  DEGAME_AI_API_KEY?: string;
  DEGAME_AI_MODEL?: string;
  DEGAME_AI_TIMEOUT_MS?: string;
}
interface DbIdentityRow { readonly database_role: string; readonly user_id: string | null }
export type DataAccessFactory = (env: DeGameWorkerEnv) => DataAccessPort;

function defaultDataAccessFactory(env: DeGameWorkerEnv): DataAccessPort {
  if (!env.SUPABASE_PUBLISHABLE_KEY) throw new Error("SUPABASE_PUBLISHABLE_KEY is required for Auth API verification");
  return createPostgresDataAccess({
    env,
    createPool: connectionString => new NodePostgresHyperdrivePool(connectionString),
    verifier: new SupabaseAuthAp¶»§q«^