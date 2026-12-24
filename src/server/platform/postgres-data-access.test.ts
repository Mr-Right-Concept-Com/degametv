import assert from "node:assert/strict";
import test from "node:test";

import {
  PostgresDataAccess,
  type PgConnection,
  type PgPool,
  type PgQueryResult,
  type SupabaseJwtVerifier,
  type VerifiedSupabaseIdentity,
} from "./postgres-data-access";

type Call = { kind: "query"; text: string; values?: readonly unknown[] } | { kind: "release" };

class MockConnection implements PgConnection {
  readonly calls: Call[] = [];
  async query<Row = Record<string, unknown>>(
    text: string,
    values?: readonly unknown[],
  ): Promise<PgQueryResult<Row>> {
    this.calls.push(values === undefined ? { kind: "query", text } : { kind: "query", text, values });
    return { rows: [] as Row[], rowCount: 0 };
  }
  release(): void {
    this.calls.push({ kind: "release" });
  }
}

class MockPool implements PgPool {
  connectCalls = 0;
  constructor(readonly connection: MockConnection) {}
  async connect(): Promise<PgConnection> {
    this.connectCalls += 1;
    return this.connection;
  }
}

function identity(subject: string): VerifiedSupabaseIdentity {
  return {
    subject,
    role: "authenticated",
    claims: { sub: subject, role: "authenticated", iss: "https://example.supabase.co/auth/v1" },
  };
}

function verifierFor(
  resolve: (token: string) => Promise<VerifiedSupabaseIdentity>,
): SupabaseJwtVerifier {
  return { verifyBearerToken: resolve };
}

test("missing bearer token is rejected before verifier or database connection", async () => {
  const connection = new MockConnection();
  const pool = new MockPool(connection);
  let verifierCalls = 0;
  const access = new PostgresDataAccess(pool, verifierFor(async () => {
    verifierCalls += 1;
    return identity("user-1");
  }));

  await assert.rejects(access.withUserTransaction("   ", async () => "unused"), /bearer token/i);
  assert.equal(verifierCalls, 0);
  assert.equal(pool.connectCalls, 0);
  assert.deepEqual(connection.calls, []);
});

test("invalid and expired JWTs are rejected before acquiring a database connection", async () => {
  for (const reason of ["invalid signature", "token expired"]) {
    const connection = new MockConnection();
    const pool = new MockPool(connection);
    const access = new PostgresDataAccess(pool, verifierFor(async () => {
      throw new Error(reason);
    }));

    await assert.rejects(access.withUserTransaction("Bearer invalid", async () => "unused"), new RegExp(reason));
    assert.equal(pool.connectCalls, 0, reason);
    assert.deepEqual(connection.calls, [], reason);
  }
});

test("non-authenticated verifier result is rejected before database connection", async () => {
  const connection = new MockConnection();
  const pool = new MockPool(connection);
  const access = new PostgresDataAccess(pool, verifierFor(async () => ({
    subject: "anonymous",
    role: "anon",
    claims: { sub: "anonymous", role: "anon" },
  })));

  await assert.rejects(access.withUserTransaction("token", async () => "unused"), /authenticated Supabase identity/i);
  assert.equal(pool.connectCalls, 0);
});

test("runs the exact transaction setup, callback query, commit and release sequence", async () => {
  const connection = new MockConnection();
  const pool = new MockPool(connection);
  const verified = identity("user-42");
  const access = new PostgresDataAccess(pool, verifierFor(async () => verified));

  const result = await access.withUserTransaction("valid-token", async (tx, currentIdentity) => {
    assert.equal(currentIdentity.subject, "user-42");
    await tx.query("SELECT private_data($1)", ["arg"]);
    return "ok";
  });

  assert.equal(result, "ok");
  assert.deepEqual(connection.calls, [
    { kind: "query", text: "BEGIN" },
    { kind: "query", text: 'SET LOCAL ROLE "authenticated"' },
    { kind: "query", text: "SELECT set_config('request.jwt.claims', $1, true)", values: [JSON.stringify(verified.claims)] },
    { kind: "query", text: "SELECT set_config('request.jwt.claim.sub', $1, true)", values: ["user-42"] },
    { kind: "query", text: "SELECT set_config('request.jwt.claim.role', $1, true)", values: ["authenticated"] },
    { kind: "query", text: "SELECT private_data($1)", values: ["arg"] },
    { kind: "query", text: "COMMIT" },
    { kind: "release" },
  ]);
});

test("callback failure rolls back and always releases the connection", async () => {
  const connection = new MockConnection();
  const pool = new MockPool(connection);
  const access = new PostgresDataAccess(pool, verifierFor(async () => identity("user-err")));
  const failure = new Error("callback failed");

  await assert.rejects(
    access.withUserTransaction("valid-token", async () => {
      throw failure;
    }),
    (error) => error === failure,
  );

  assert.equal(connection.calls[connection.calls.length - 2]?.kind, "query");
  assert.deepEqual(connection.calls[connection.calls.length - 2], { kind: "query", text: "ROLLBACK" });
  assert.deepEqual(connection.calls[connection.calls.length - 1], { kind: "release" });
  assert.equal(connection.calls.some((call) => call.kind === "query" && call.text === "COMMIT"), false);
});

test("sequential identities on a reused pooled connection get fresh transaction-local claims", async () => {
  const connection = new MockConnection();
  const pool = new MockPool(connection);
  const access = new PostgresDataAccess(pool, verifierFor(async (token) => identity(token)));

  await access.withUserTransaction("alice", async (tx) => {
    await tx.query("SELECT current_user");
  });
  await access.withUserTransaction("bob", async (tx) => {
    await tx.query("SELECT current_user");
  });

  const claimWrites = connection.calls.filter(
    (call): call is Extract<Call, { kind: "query" }> =>
      call.kind === "query" && call.text === "SELECT set_config('request.jwt.claims', $1, true)",
  );
  assert.equal(pool.connectCalls, 2);
  assert.equal(claimWrites.length, 2);
  assert.deepEqual(claimWrites.map((call) => JSON.parse(String(call.values?.[0])).sub), ["alice", "bob"]);

  const begins = connection.calls.filter((call) => call.kind === "query" && call.text === "BEGIN");
  const commits = connection.calls.filter((call) => call.kind === "query" && call.text === "COMMIT");
  const releases = connection.calls.filter((call) => call.kind === "release");
  assert.equal(begins.length, 2);
  assert.equal(commits.length, 2);
  assert.equal(releases.length, 2);
  assert.equal(connection.calls.some((call) => call.kind === "query" && call.text === "ROLLBACK"), false);
});

test("public transaction uses only the fixed anon role without accepting a bearer identity", async () => {
  const connection = new MockConnection();
  const pool = new MockPool(connection);
  let verifierCalls = 0;
  const access = new PostgresDataAccess(pool, verifierFor(async () => {
    verifierCalls += 1;
    throw new Error("public reads must not verify a user token");
  }));
  const result = await access.withPublicTransaction(async tx => {
    await tx.query("select 1");
    return "public-result";
  });
  assert.equal(result, "public-result");
  assert.equal(verifierCalls, 0);
  assert.equal(pool.connectCalls, 1);
  const statements = connection.calls.filter((call): call is Extract<Call, {kind:"query"}> => call.kind === "query").map(call => call.text);
  assert.deepEqual(statements.slice(0, 2), ["BEGIN", 'SET LOCAL ROLE "anon"']);
  assert.ok(statements.some(statement => statement.includes("request.jwt.claims")));
  assert.ok(statements.some(statement => statement.includes("request.jwt.claim.role")));
  assert.equal(statements.at(-1), "COMMIT");
  assert.equal(connection.calls.at(-1)?.kind, "release");
});
