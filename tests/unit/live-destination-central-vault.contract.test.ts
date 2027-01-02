import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const migrationName = readdirSync("supabase/migrations").find((name) => name.endsWith("_live_destination_central_vault_handoff.sql"));
assert.ok(migrationName, "Central Vault handoff migration must exist");
const migration = readFileSync(join("supabase/migrations", migrationName), "utf8");
const edgeFunction = readFileSync("supabase/functions/live-destination-oauth/index.ts", "utf8");

test("live destination database stores Central Vault scope references, never secret values", () => {
  assert.doesNotMatch(migration, /vault\.(?:create_secret|update_secret|decrypted_secrets)/i);
  assert.match(migration, /p_verifier::uuid/);
  assert.match(migration, /v_access_ref := p_access_token::uuid/);
  assert.match(migration, /v_ingest_ref := nullif\(p_ingest_url,''\)::uuid/);
  assert.match(migration, /p_refresh_token <> p_access_token/);
  assert.match(migration, /p_stream_key <> p_ingest_url/);
  for (const fn of [
    "DROP FUNCTION IF EXISTS public.get_live_destination_provider_secrets(text);",
    "DROP FUNCTION IF EXISTS public.get_live_destination_connection_secrets(uuid,uuid);",
    "DROP FUNCTION IF EXISTS public.get_live_destination_session_target_secrets(uuid);",
    "DROP FUNCTION IF EXISTS public.get_live_relay_provider_secrets(text);",
  ]) assert.ok(migration.includes(fn), `missing secret getter retirement: ${fn}`);
});

test("live destination Edge Function resolves and retires credentials through Central Vault", () => {
  assert.match(edgeFunction, /resolveCentralVaultSecret/);
  assert.match(edgeFunction, /saveCentralVaultSecret/);
  assert.match(edgeFunction, /revokeCentralVaultSecret/);
  assert.match(edgeFunction, /resolveProviderSecret\("live_destinations"/);
  assert.match(edgeFunction, /resolveProviderSecret\("live_relay"/);
  assert.match(edgeFunction, /scopeKey\("connection"/);
  assert.match(edgeFunction, /scopeKey\("target"/);
  assert.doesNotMatch(edgeFunction, /get_live_destination_.*secrets/);
  assert.doesNotMatch(edgeFunction, /get_live_relay_provider_secrets/);
});
