import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const functionSource = (name: string) =>
  readFileSync(resolve(process.cwd(), `supabase/functions/${name}/index.ts`), "utf8");

test("platform control requires an authenticated super administrator", () => {
  const source = functionSource("admin-platform-control");
  assert.match(source, /admin\.auth\.getUser\(authorization\.slice\(7\)\)/);
  assert.match(source, /\.eq\("role","super_admin"\)/);
  assert.match(source, /if\(roleError\|\|!adminRole\)return respond\([\s\S]*?403\)/);
});

test("provider control verifies the caller and persisted super administrator role", () => {
  const source = functionSource("admin-provider-control");
  assert.match(source, /caller\.auth\.getUser\(\)/);
  assert.match(source, /if\(authError\|\|!user\)/);
  assert.match(source, /\.eq\("user_id",user\.id\)\.eq\("role","super_admin"\)/);
  assert.match(source, /if\(roleError\|\|!adminRole\)return json\([\s\S]*?403\)/);
});

test("live takedown accepts only persisted moderation or platform roles", () => {
  const source = functionSource("admin-live-session-takedown");
  assert.match(source, /caller\.auth\.getUser\(\)/);
  assert.match(source, /\.in\("role",\["super_admin","platform_admin","moderator"\]\)/);
  assert.match(source, /if\(roleError\|\|!roles\?\.length\)return json\(403/);
});

test("creator verification is restricted to persisted platform administrator roles", () => {
  const source = functionSource("admin-creator-verification");
  assert.match(source, /caller\.auth\.getUser\(\)/);
  assert.match(source, /\.in\("role",\["super_admin","platform_admin"\]\)/);
  assert.match(source, /if\(adminError\|\|!admin\?\.length\)/);
});
