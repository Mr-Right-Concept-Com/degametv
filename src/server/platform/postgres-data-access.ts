/**
 * DeGame-owned PostgreSQL DataAccessPort for Hyperdrive or another PostgreSQL
 * transport. No vendor SDK is imported here. Supply a pool/driver adapter at
 * composition time (for example, a Hyperdrive-compatible node-postgres pool).
 *
 * SECURITY: JWT verification is mandatory and injected. Never pass an
 * unverified browser claim into this module. The authenticated role must be
 * a non-owner, non-BYPASSRLS role whose grants have been reviewed.
 */

export interface VerifiedSupabaseIdentity {
  readonly subject: string;
  readonly role: "authenticated" | "anon";
  readonly claims: Readonly<Record<string, unknown>>;
}

export interface SupabaseJwtVerifier {
  verifyBearerToken(token: string): Promise<VerifiedSupabaseIdentity>;
}

export interface PgQueryResult<Row> {
  readonly rows: readonly Row[];
  readonly rowCount: number | null;
}

export interface PgTransaction {
  query<Row = Record<string, unknown>>(
    text: string,
    values?: readonly unknown[],
  ): Promise<PgQueryResult<Row>>;}

export interface PgConnection extends PgTransaction {
  release(): void | Promise<void>;
}

export interface PgPool {
  connect(): Promise<PgConnection>;
}

export interface DataAccessPort {
  withPublicTransaction<T>(operation: (transaction: PgTransaction) => Promise<T>): Promise<T>;
  withUserTransaction<T>(
    bearerToken: string,
    operation: (transaction: PgTransaction, identity: VerifiedSupabaseIdentity) => Promise<T>,
  ): Promise<T>;
}

/**
 * Uses transaction-local¶»§q«^