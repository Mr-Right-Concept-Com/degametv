/**
 * node-postgres adapter for Hyperdrive. A fresh Client is created per
 * transaction/request; Hyperdrive owns the reusable origin connection pool.
 */
import { Client } from "pg";
import type { PgConnection, PgPool, PgQueryResult } from "./postgres-data-access";

export interface NodePostgresClient {
  connect(): Promise<void>;
  query<Row = Record<string, unknown>>(
    text: string,
    values?: readonly unknown[],
  ): Promise<{ rows: Row[]; rowCount: number | null }>;
  end(): Promise<void>;
}

export type NodePostgresClientFactory = (connectionString: string) => NodePostgresClient;

function defaultClientFactory(connectionString: string): NodePostgresClient {
  return new Client({ connectionString }) as unknown as NodePostgresClient;
}

export class NodePostgresHyperdrivePool implements PgPool {
  constructor(
    private readonly connectionString: string,
    private readonly createClient: NodePostgresClientFactory = defaultClientFactory,
  ) {
    if (!/^postgres(?:ql)?:\/\//i.test(connectionString)) {
      throw new Error("A PostgreSQL connection string is required");
    }
  }

  async connect(): Promise<PgConnection> {
    const client = this.createClient(this.connectionString);
    try {
      await client.connect();
    } catch (error) {
      try {
        await client.end();
      } catch {
        // Preserve the original connection error.
      }
      throw error;
    }
    let released = false;

    return {
      query: async <Row = Record<string, unknown>>(
        text: string,
        values?: readonly unknown[],
      ): Promise<PgQueryResult<Row>> => {
        const result = await client.query<Row>(text, values);
        return { rows: result.rows, rowCount: result.rowCount };
      },
      release: async () => {
        if (released) return;
        released = true;
        await client.end();
      },
    };
  }
}
