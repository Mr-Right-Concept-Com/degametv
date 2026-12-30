import assert from "node:assert/strict";
import test from "node:test";
import {
  runDurableTakedown,
  TAKEDOWN_STEP_NAMES,
  type TakedownRunners,
} from "./durable-takedown.ts";

type TakedownRow = {
  id: string;
  idempotency_key: string;
  session_id: string | null;
  creator_id: string | null;
  reason: string;
  trigger_source: string;
  state: string;
  step_results: Record<string, { state?: string; [key: string]: unknown }>;
  attempts: number;
  updated_at?: string;
  last_error?: string | null;
  completed_at?: string | null;
};

function createDatabase() {
  const rows = new Map<string, TakedownRow>();
  let nextId = 0;
  const db = {
    from(table: "live_emergency_takedowns") {
      assert.equal(table, "live_emergency_takedowns");
      const builder = {
        operation: "select" as "select" | "upsert" | "update",
        values: {} as Record<string, unknown>,
        filters: [] as Array<[string, unknown]>,
        upsert(values: Record<string, unknown>) { this.operation = "upsert"; this.values = values; return this; },
        select() { return this; },
        eq(column: string, value: unknown) { this.filters.push([column, value]); return this; },
        update(values: Record<string, unknown>) { this.operation = "update"; this.values = values; return this; },
        async maybeSingle() {
          const key = String(this.values.idempotency_key);
          const existing = rows.get(key);
          if (existing) return { data: null, error: null };
          const row: TakedownRow = {
            id: `takedown-${++nextId}`,
            idempotency_key: key,
            session_id: this.values.session_id as string | null,
            creator_id: this.values.creator_id as string | null,
            reason: String(this.values.reason),
            trigger_source: String(this.values.trigger_source),
            state: String(this.values.state),
            step_results: this.values.step_results as TakedownRow["step_results"],
            attempts: 0,
          };
          rows.set(key, row);
          return { data: row, error: null };
        },
        async single() {
          const [column, value] = this.filters.at(-1) ?? [];
          const row = [...rows.values()].find(candidate => (candidate as unknown as Record<string, unknown>)[column ?? ""] === value);
          if (!row) return { data: null, error: { message: "row not found" } };
          if (this.operation === "select") return { data: row, error: null };
          return { data: row, error: null };
        },
        then<TResult1 = { error: { message: string } | null }, TResult2 = never>(
          onfulfilled?: ((value: { error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>) | null,
          onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
        ) {
          const [column, value] = this.filters.at(-1) ?? [];
          const row = [...rows.values()].find(candidate => (candidate as unknown as Record<string, unknown>)[column ?? ""] === value);
          if (row) Object.assign(row, this.values);
          return Promise.resolve({ error: row ? null : { message: "row not found" } }).then(onfulfilled, onrejected);
        },
      };
      return builder;
    },
  };
  return { db, rows };
}

function runners(overrides: Partial<TakedownRunners> = {}) {
  const calls = Object.fromEntries(TAKEDOWN_STEP_NAMES.map(step => [step, 0])) as Record<typeof TAKEDOWN_STEP_NAMES[number], number>;
  const defaults = Object.fromEntries(TAKEDOWN_STEP_NAMES.map(step => [step, async () => { calls[step] += 1; }])) as TakedownRunners;
  return { calls, value: { ...defaults, ...overrides } };
}

const input = {
  idempotencyKey: "session-takedown:session-1:case-1",
  sessionId: "session-1",
  creatorId: "creator-1",
  triggerSource: "session_takedown" as const,
  reason: "Verified severe safety report",
};

test("durable takedown runs and persists every required step", async () => {
  const { db, rows } = createDatabase();
  const run = runners();
  const result = await runDurableTakedown(db as never, { ...input, runners: run.value });
  const row = rows.get(input.idempotencyKey);
  assert.equal(result.state, "completed");
  assert.deepEqual(result.failures, []);
  assert.equal(row?.state, "completed");
  assert.equal(row?.attempts, 1);
  for (const step of TAKEDOWN_STEP_NAMES) {
    assert.equal(row?.step_results[step]?.state, "completed");
    assert.equal(run.calls[step], 1);
  }
});

test("retry skips completed steps and retries only failed steps", async () => {
  const { db, rows } = createDatabase();
  let closeRoomAttempts = 0;
  const run = runners({
    closeRoom: async () => {
      closeRoomAttempts += 1;
      if (closeRoomAttempts === 1) throw new Error("media node unavailable");
    },
  });
  const first = await runDurableTakedown(db as never, { ...input, runners: run.value });
  assert.equal(first.state, "partial");
  assert.deepEqual(first.failures, ["closeRoom: media node unavailable"]);
  assert.equal(rows.get(input.idempotencyKey)?.step_results.closeRoom?.state, "failed");

  const second = await runDurableTakedown(db as never, { ...input, runners: run.value });
  assert.equal(second.state, "completed");
  assert.deepEqual(second.failures, []);
  assert.equal(rows.get(input.idempotencyKey)?.attempts, 2);
  assert.equal(closeRoomAttempts, 2);
  for (const step of TAKEDOWN_STEP_NAMES.filter(step => step !== "closeRoom")) assert.equal(run.calls[step], 1);
});

test("an idempotency key cannot be reused for another session, creator or reason", async () => {
  const { db } = createDatabase();
  const run = runners();
  await runDurableTakedown(db as never, { ...input, runners: run.value });
  await assert.rejects(
    runDurableTakedown(db as never, { ...input, sessionId: "session-2", runners: run.value }),
    /already bound to a different target or reason/,
  );
});
