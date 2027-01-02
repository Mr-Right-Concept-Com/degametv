import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const migration = read("../../supabase/migrations/20270101210810_live_destination_oauth_connections.sql");
const handler = read("../../supabase/functions/live-destination-oauth/index.ts");
const centralMigrationName = readdirSync(new URL("../../supabase/migrations/", import.meta.url)).find((name) => name.endsWith("_live_destination_central_vault_handoff.sql"));
assert.ok(centralMigrationName);
const centralMigration = read(`../../supabase/migrations/${centralMigrationName}`);
const screen = read("../../src/pages/studio/LiveDestinations.tsx");
const route = read("../../src/routes/studio/live/destinations.tsx");

test("creator OAuth state and connection records are server-only and Vault-backed", () => {
  assert.match(migration, /live_destination_oauth_states ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /live_destination_oauth_states FORCE ROW LEVEL SECURITY/);
  assert.match(migration, /live_destination_connections ENABLE ROW LEVEL SECURITY/);
  assert.match(migration, /live_destination_connections FORCE ROW LEVEL SECURITY/);
  assert.match(migration, /REVOKE ALL ON public\.live_destination_connections FROM PUBLIC, anon, authenticated/);
  assert.match(migration, /verifier_secret_ref uuid/);
  assert.match(migration, /access_token_secret_ref uuid/);
  assert.doesNotMatch(centralMigration, /vault\.(?:create_secret|update_secret|decrypted_secrets)/i);
  assert.match(centralMigration, /DROP FUNCTION IF EXISTS public\.get_live_destination_connection_secrets\(uuid,uuid\)/);
  assert.match(migration, /consume_live_destination_oauth_state/);
  assert.match(migration, /s\.consumed_at IS NULL AND s\.expires_at>now\(\)/);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.save_live_destination_connection[\s\S]*TO service_role/);
});

test("OAuth lifecycle validates caller identity and retires credentials on disconnect", () => {
  assert.match(handler, /caller\.auth\.getUser\(\)/);
  assert.match(handler, /create_live_destination_oauth_state/);
  assert.match(handler, /consume_live_destination_oauth_state/);
  assert.match(handler, /exchangeOAuthCode/);
  assert.match(handler, /save_live_destination_connection/);
  assert.match(handler, /persistConnectionBundle/);
  assert.match(handler, /resolveConnectionBundle/);
  assert.doesNotMatch(handler, /get_live_destination_connection_secrets/);
  assert.match(handler, /revokeOAuthToken/);
  assert.match(handler, /disconnect_live_destination_connection/);
  assert.match(handler, /p_user_id: user\.id/);
  assert.doesNotMatch(handler, /return json\(\{[^}]*access_token/);
});

test("creator destination screen is routed under protected Studio and never reads tokens", () => {
  assert.match(route, /FeatureGate featureKey="creator\.live"/);
  assert.match(screen, /live-destination-oauth/);
  assert.match(screen, /list_my_live_destination_connections|action: "catalog"/);
  assert.match(screen, /tokens stay server-side in Vault/);
  assert.doesNotMatch(screen, /access_token|refresh_token|stream_key/i);
});
