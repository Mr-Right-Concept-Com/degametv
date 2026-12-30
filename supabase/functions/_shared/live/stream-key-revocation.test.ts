import assert from "node:assert/strict";
import test from "node:test";
import {
  createIngestRevocationRunner,
  type IngestRevocationDatabase,
} from "./stream-key-revocation.ts";

type MockOptions = {
  sessions?: unknown;
  sessionError?: { message: string } | null;
  updateError?: { message: string } | null;
};

function mockDatabase(options: MockOptions = {}) {
  const calls: Array<{ table: string; method: string; args: unknown[] }> = [];
  const db = {
    from(table: string) {
      const result = table === "live_broadcast_sessions"
        ? { data: options.sessions ?? [], error: options.sessionError ?? null }
        : { data: null, error: options.updateError ?? null };
      const query = {
        select(columns: string) { calls.push({ table, method: "select", args: [columns] }); return query; },
        eq(column: string, value: string) { calls.push({ table, method: "eq", args: [column, value] }); return query; },
        in(column: string, values: string[]) { calls.push({ table, method: "in", args: [column, values] }); return query; },
        update(values: { revoked_at: string }) { calls.push({ table, method: "update", args: [values] }); return query; },
        is(column: string, value: null) { calls.push({ table, method: "is", args: [column, value] }); return query; },
        then<TResult1 = typeof result, TResult2 = never>(
          onfulfilled?: ((value: typeof result) => TResult1 | PromiseLike<TResult1>) | null,
          onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
        ) { return Promise.resolve(result).then(onfulfilled, onrejected); },
      };
      return query;
    },
  } as unknown as IngestRevocationDatabase;
  return { db, calls };
}

const fixedNow = () => new Date("2026-12-30T18:15:00.000Z");

test("session takedown revokes only active ingest keys for that session", async () => {
  const { db, calls } = mockDatabase();
  await createIngestRevocationRunner(db, fixedNow)({ sessionId: "session-1", creatorId: "creator-1" });
  assert.deepEqual(calls, [
    { table: "live_ingest_stream_keys", method: "update", args: [{ revoked_at: "2026-12-30T18:15:00.000Z" }] },
    { table: "live_ingest_stream_keys", method: "eq", args: ["session_id", "session-1"] },
    { table: "live_ingest_stream_keys", method: "is", args: ["revoked_at", null] },
  ]);
});

test("creator suspension resolves all creator sessions before revoking their active keys", async () => {
  const { db, calls } = mockDatabase({ sessions: [{ id: "session-1" }, { id: "session-2" }, { id: 9 }, null] });
  await createIngestRevocationRunner(db, fixedNow)({ sessionId: null, creatorId: "creator-1" });
  assert.deepEqual(calls, [
    { table: "live_broadcast_sessions", method: "select", args: ["id"] },
    { table: "live_broadcast_sessions", method: "eq", args: ["creator_id", "creator-1"] },
    { table: "live_ingest_stream_keys", method: "update", args: [{ revoked_at: "2026-12-30T18:15:00.000Z" }] },
    { table: "live_ingest_stream_keys", method: "in", args: ["session_id", ["session-1", "session-2"]] },
    { table: "live_ingest_stream_keys", method: "is", args: ["revoked_at", null] },
  ]);
});

test("creator with no sessions is a successful no-op", async () => {
  const { db, calls } = mockDatabase({ sessions: [] });
  await createIngestRevocationRunner(db, fixedNow)({ sessionId: null, creatorId: "creator-1" });
  assert.equal(calls.some(call => call.table === "live_ingest_stream_keys"), false);
});

test("missing target and database failures fail closed", async () => {
  const empty = mockDatabase();
  await assert.rejects(createIngestRevocationRunner(empty.db)({ sessionId: null, creatorId: null }), /requires a session or creator target/);

  const lookupFailure = mockDatabase({ sessionError: { message: "lookup unavailable" } });
  await assert.rejects(createIngestRevocationRunner(lookupFailure.db)({ sessionId: null, creatorId: "creator-1" }), /Unable to list creator live sessions/);

  const updateFailure = mockDatabase({ updateError: { message: "write unavailable" } });
  await assert.rejects(createIngestRevocationRunner(updateFailure.db)({ sessionId: "session-1", creatorId: null }), /Unable to revoke active live ingest keys/);
});
