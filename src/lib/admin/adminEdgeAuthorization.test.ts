import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = readFileSync(
  resolve(process.cwd(), "supabase/functions/admin-payouts/index.ts"),
  "utf8",
);

test("admin payout endpoint authenticates the bearer token server-side", () => {
  assert.match(source, /admin\.auth\.getUser\(authorization\.slice\(7\)\)/);
  assert.match(source, /if\(userError\|\|!user\)return json\(\{error:[^}]+\},401\)/);
});

test("admin payout endpoint requires the super_admin role before parsing actions", () => {
  const roleLookup = source.indexOf('.from("user_roles")');
  const requestParsing = source.indexOf("await req.json()");
  assert.notEqual(roleLookup, -1, "must look up the caller's persisted role");
  assert.ok(requestParsing > roleLookup, "authorization must precede action parsing");
  assert.match(source, /\.eq\("user_id",user\.id\)\.eq\("role","super_admin"\)/);
  assert.match(source, /if\(roleError\|\|!adminRole\)return json\(\{error:[^}]+\},403\)/);
});

test("admin payout endpoint validates action payloads and limits state transitions", () => {
  assert.match(source, /z\.discriminatedUnion\("action"/);
  assert.match(source, /z\.enum\(\["approve","reject"\]\)/);
  assert.match(source, /schema\.safeParse\(raw\)/);
});
