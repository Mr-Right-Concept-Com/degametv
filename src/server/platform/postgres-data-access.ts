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
  withUserTransaction<T>(
    bearerToken: string,
    operation: (transaction: PgTransaction, identity: VerifiedSupabaseIdentity) => Promise<T>,
  ): Promise<T>;
  /** Public reads run as the fixed anon role and remain subject to grants and RLS. */
  withPublicTransaction<T>(operation: (transaction: PgTransaction) => Promise<T>): Promise<T>;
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
      throw new Error("Invalid configured PostgreSQL role identifier");    }
  }

  async withPublicTransaction<T>(operation: (transaction: PgTransaction) => Promise<T>): Promise<T> {
    const connection = await this.pool.connect();
    let transactionOpen = false;
    try {
      await connection.query("BEGIN");
      transactionOpen = true;
      // Public reads deliberately assume only the reviewed, non-BYPASSRLS anon role.
      await connection.query('SET LOCAL ROLE "anon"');
      await connection.query(
        "SELECT set_config('request.jwt.claims', $1, true)",
        [JSON.stringify({ role: "anon" })],
      );
      await connection.query("SELECT set_config('request.jwt.claim.sub', $1, true)", [""]);
      await connection.query("SELECT set_config('request.jwt.claim.role', $1, true)", ["anon"]);
      const result = await operation(connection);
      await connection.query("COMMIT");
      transactionOpen = false;
      return result;
    } catch (error) {
      if (transactionOpen) {
        try { await connection.query("ROLLBACK"); } catch { /* preserve original error */ }
      }
      throw error;
    } finally {
      await connection.release();
    }
  }

  async withUserTransaction<T>(
    bearerToken: string,
    operation: (transaction: PgTransaction, identity: VerifiedSupabaseIdentity) => Promise<T>,
  ): Promise<T> {
    if (!bearerToken || bearerToken.trim().length === 0) {
      throw new Error("A Supabase bearer token is required");
    }

    // Validate signature, issuer, audience, expiry and subject before DB access.
    const identity = await this.verifier.verifyBearerToken(bearerToken);
    if (!identity.subject || identity.role !== "authenticated") {
      throw new Error("An authenticated Supabase identity is required");
    }

    const connection = await this.pool.connect();
    let transactionOpen = false;
    try {
      await connection.query("BEGIN");
      transactionOpen = true;

      // Role identifier is constructor-validated, quoted, and never user input.
      await connection.query(`SET LOCAL ROLE "${this.authenticatedRole}"`);

      // Supabase/PostgREST RLS policies commonly read request.jwt.claims.
      // Set the full verified claim set, not a client-supplied subset.
      await connection.query(
        "SELECT set_config('request.jwt.claims', $1, true)",        [JSON.stringify(identity.claims)],
      );
      // Keep legacy individual claim readers coherent where present.
      await connection.query(
        "SELECT set_config('request.jwt.claim.sub', $1, true)",
        [identity.subject],
      );
      await connection.query(
        "SELECT set_config('request.jwt.claim.role', $1, true)",
        [identity.role],
      );

      const result = await operation(connection, identity);
      await connection.query("COMMIT");
      transactionOpen = false;
      return result;
    } catch (error) {
      if (transactionOpen) {
        try {
          await connection.query("ROLLBACK");
        } catch {
          // Preserve the original operation error; connection is still released.
        }
      }
      throw error;
    } finally {
      await connection.release();
    }
  }
}