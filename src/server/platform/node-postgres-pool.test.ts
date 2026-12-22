import assert from "node:assert/strict";
import test from "node:test";
import {
  NodePostgresHyperdrivePool,
  type NodePostgresClient,
} from "./node-postgres-pool";

test("creates a per-connection node-postgres client and forwards parameterized queries", async () => {
  const calls: unknown[][] = [];
  const client: NodePostgresClient = {
    async connect() { calls.push(["connect"]); },
    async query<Row>(text: string, values?: readonly unknown[]) {
      calls.push(["query", text, values]);
      return { rows: [{ ok: 1 } as Row], rowCount: 1 };
    },
    async end() { calls.push(["end"]); },
  };
  const pool = new NodePostgresHyperdrivePool(
    "postgres://degame@example.test:5432/postgres",
    (connectionString) => {
      calls.push(["factory", connectionString]);
      return client;
    },
  );

  const connection = await pool.connect();
  const result = await connection.query<{ ok: number }>("SELECT $1::int AS ok", [1]);
  await connection.release();
  await connection.release();

  assert.deepEqual(result.rows, [{ ok: 1 }]);
  assert.equal(result.rowCount, 1);
  assert.deepEqual(calls.map(call => call[0]), ["factory", "connect", "query", "end"]);
});

test("rejects non-PostgreSQL connection strings", () => {
  assert.throws(
    () => new NodePostgresHyperdrivePool("mysql://user:pass@example.test/db"),
    /PostgreSQL connection string/i,
  );
});


test("closes a client when its initial connection fails", async () => {
  let ended = false;
  const expected = new Error("connection failed");
  const pool = new NodePostgresHyperdrivePool(
    "postgres://user@example.test:5432/postgres",
    () => ({
      async connect() { throw expected; },
      async query<Row>() { return { rows: [] as Row[], rowCount: 0 }; },
      async end() { ended = true; },
    }),
  );

  await assert.rejects(pool.connect(), error => error === expected);
  assert.equal(ended, true);
});
