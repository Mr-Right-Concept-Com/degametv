/**
 * Composition helpers for the existing DEGAME_HYPERDRIVE binding or a portable
 * Node DATABASE_URL pool. The PostgreSQL driver is injected to keep this
 * module vendor/driver swappable and to avoid bundling Node-only drivers in Workers.
 */
import { PostgresDataAccess, type PgPool, type SupabaseJwtVerifier } from "./postgres-data-access";
import type { JwtVerifierConfig } from "./jwt-verifier";
import { createSupabaseJwtVerifier } from "./jwt-verifier";

export interface DeGameHyperdriveBinding { readonly connectionString: string }
export interface DeGameDatabaseEnv { readonly DEGAME_HYPERDRIVE?: DeGameHyperdriveBinding }
export type PgPoolFactory = (connectionString: string) => PgPool;

export interface PostgresDataAccessOptions {
  readonly env?: DeGameDatabaseEnv;
  readonly databaseUrl?: string;
  readonly createPool: PgPoolFactory;
  readonly verifier?: SupabaseJwtVerifier;
  readonly jwt?: JwtVerifierConfig;
  readonly authenticatedRole?: string;
}

export function createPostgresDataAccess(options: PostgresDataAccessOptions): PostgresDataAccess {
  const nodeEnv = typeof process !== "undefined" ? process.env : undefined;
  const connectionString = options.env?.DEGAME_HYPERDRIVE?.connectionString
    ?? options.databaseUrl
    ?? nodeEnv?.DATABASE_URL;
  if (!connectionString?.trim()) throw new Error("DEGAME_HYPERDRIVE.connectionString or DATABASE_URL is required");
  const pool = options.createPool(connectionString);
  const verifier = options.verifier ?? createSupabaseJwtVerifier(options.jwt);
  return new PostgresDataAccess(pool, verifier, options.authenticatedRole ?? "authenticated");
}

/** Resolve the exact runtime binding without coupling to Cloudflare global types. */
export function getDeGameHyperdriveConnectionString(env?: DeGameDatabaseEnv): string | undefined {
  return env?.DEGAME_HYPERDRIVE?.connectionString;
}
