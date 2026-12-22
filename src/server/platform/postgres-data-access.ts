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
  ): Promise<PgQueryResult<Row>>;
}

export interface PgConnection extends PgTransaction {
  release(): void | Promise<void>;
}

export interface PgPool {
  connect(): Promise<PgConnection>;
}

export interface DataAccessPort {
  withUserTransaction<T>(
    bearerToken: string,
    operation: (transaction: PgTransaction, identity: VerifiedSupabaseIdentity) => Promise<T>,
  ): Promise<T>;
}

/**
 * Uses transaction-local settings so pooled connections cannot retain one
 * user's identity for the next request. SET LOCAL ROLE is deliberately fixed
 * to the reviewed Postgres role name; it is not derived from user input.
 */
export class PostgresDataAccess implements DataAccessPort {
  constructor(
    private readonly pool: PgPool,
    private readonly verifier: SupabaseJwtVerifier,
    private readonly authenticatedRole = "authenticated",
  ) {
    if (!/^[a-z_][a-z0-9_]*$/.test(authenticatedRole)) {
      throw new Error("Invalid configured PostgreSQL role identifier");
    }
  }

  async withUserTransa...[truncated]