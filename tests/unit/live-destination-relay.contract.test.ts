import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const migration = read("../../supabase/migrations/20270101210810_live_destination_oauth_connections.sql");
const registryMigration = read("../../supabase/migrations/20270101210522_add_live_destinations_provider_capability.sql");
const handler = read("../../supabase/functions/live-destination-oauth/index.ts");
const centralMigration = readFileSync(new URL(`../../supabase/migrations/${readdirSync(new URL("../../supabase/migrations/", import.meta.url)).find((name) => name.endsWith("_live_destination_central_vault_handoff.sql"))}`, import.meta.url), "utf8");
const admin = read("../../supabase/functions/admin-provider-control/index.ts");

test("simulcast relay provider is Vault-backed and separate from social destination providers", () => {
  assert.match(registryMigration, /'live_destinations','live_relay'/);
  assert.match(centralMigration, /DROP FUNCTION IF EXISTS public\.get_live_relay_provider_secrets\(text\)/);
  assert.match(centralMigration, /Central Vault/);
  assert.match(migration, /relay_id text/);
  assert.match(migration, /relay_provider_key text/);
  assert.match(migration, /set_live_destination_relay_state/);
  assert.match(admin, /if\(p\.capability==="live_relay"\)/);
});

test("Admin provider registry accepts public PKCE token authentication without relaxing revocation policy", () => {
  assert.match(admin, /!\[\"client_secret_post\",\"client_secret_basic\",\"none\"\]\.includes\(String\(p\.settings\.oauth_token_auth_method\)\)/);
  assert.match(admin, /oauth_revoke_auth_method!==undefined&&!\[\"client_secret_post\",\"client_secret_basic\",\"none\"\]\.includes/);
});

test("creator simulcast requires a live source, Vault destination credentials and relay provider confirmation", () => {
  assert.match(handler, /action === "start-relay"/);
  assert.match(handler, /lifecycle_status !== "LIVE"/);
  assert.match(handler, /resolveTargetBundle/);
  assert.match(handler, /resolveProviderSecret\("live_relay"/);
  assert.doesNotMatch(handler, /get_live_destination_session_target_secrets/);
  assert.doesNotMatch(handler, /get_live_relay_provider_secrets/);
  assert.match(handler, /executeSimulcastRelayOperation/);
  assert.match(handler, /set_live_destination_relay_state/);
  assert.doesNotMatch(handler, /return json\(\{[^}]*stream_key/);
});
