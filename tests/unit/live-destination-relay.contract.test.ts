import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const migration = read("../../supabase/migrations/20261224180000_live_destination_oauth_connections.sql");
const registryMigration = read("../../supabase/migrations/20261224150000_add_live_destinations_provider_capability.sql");
const handler = read("../../supabase/functions/live-destination-oauth/index.ts");
const admin = read("../../supabase/functions/admin-provider-control/index.ts");

test("simulcast relay provider is Vault-backed and separate from social destination providers", () => {
  assert.match(registryMigration, /'live_destinations','live_relay'/);
  assert.match(migration, /get_live_relay_provider_secrets/);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.get_live_relay_provider_secrets\(text\) TO service_role/);
  assert.match(migration, /relay_id text/);
  assert.match(migration, /relay_provider_key text/);
  assert.match(migration, /set_live_destination_relay_state/);
  assert.match(admin, /if\(p\.capability==="live_relay"\)/);
});

test("creator simulcast requires a live source, Vault destination credentials and relay provider confirmation", () => {
  assert.match(handler, /action === "start-relay"/);
  assert.match(handler, /lifecycle_status !== "LIVE"/);
  assert.match(handler, /get_live_destination_session_target_secrets/);
  assert.match(handler, /get_live_relay_provider_secrets/);
  assert.match(handler, /executeSimulcastRelayOperation/);
  assert.match(handler, /set_live_destination_relay_state/);
  assert.doesNotMatch(handler, /return json\(\{[^}]*stream_key/);
});
