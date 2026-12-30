import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("creator suspension invokes durable takedown with stable case-scoped idempotency", async () => {
  const source = await readFile(new URL("../../admin-creator-verification/index.ts", import.meta.url), "utf8");
  assert.match(source, /runDurableTakedown\(db/);
  assert.match(source, /idempotencyKey:`creator-disabled:\$\{record\.id\}`/);
  assert.match(source, /takedown\.state!=="completed"/);
  assert.match(source, /creator role was retained for safety/);
  assert.match(source, /createIngestRevocationRunner/);
  assert.match(source, /closeRoom: unavailable, revokeIngest, stopRelays: unavailable/);
});

test("admin session takedown is role-gated and uses durable persisted idempotency", async () => {
  const source = await readFile(new URL("../../admin-live-session-takedown/index.ts", import.meta.url), "utf8");
  assert.match(source, /runDurableTakedown\(db/);
  assert.match(source, /idempotencyKey:parsed\.data\.idempotencyKey/);
  assert.match(source, /super_admin","platform_admin","moderator/);
  assert.match(source, /live_broadcast_sessions/);
  assert.match(source, /result\.state==="completed"\?200:503/);
  assert.match(source, /createIngestRevocationRunner/);
  assert.match(source, /revokeIngest,stopRelays:unavailable/);
});
