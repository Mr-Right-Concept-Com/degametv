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
  SECRET_STORE_ADAPTER?: "cloudflare_kv" | "http_vault" | "memory";
  SECRET_STORE_HTTP_URL?: string;
  SECRET_STORE_HTTP_TOKEN?: string;
  DEGAME_API_URL?: string;
}
interface DbIdentityRow { readonly database_role: string; readonly user_id: string | null }
export type VaultResolveScope = {
  aud: "degame-vault-resolve";
  action: "resolve";
  capability: string;
  providerKey: string;
  secretKind: "tes¶»§q«^