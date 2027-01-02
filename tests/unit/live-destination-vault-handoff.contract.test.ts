import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const migration = readFileSync(new URL("../../supabase/migrations/20270101210810_live_destination_oauth_connections.sql", import.meta.url), "utf8");
const handler = readFileSync(new URL("../../supabase/functions/live-destination-oauth/index.ts", import.meta.url), "utf8");
const adminPanel = readFileSync(new URL("../../src/components/admin/ProviderRegistryPanel.tsx", import.meta.url), "utf8");
const centralMigrationName = readdirSync("supabase/migrations").find((name) => name.endsWith("_live_destination_central_vault_handoff.sql"));
assert.ok(centralMigrationName);
const centralMigration = readFileSync(new URL(`../../supabase/migrations/${centralMigrationName}`, import.meta.url), "utf8");

test("external ingest URL and stream key are Vault references, never client-readable", () => {
  assert.match(migration, /ingest_url_secret_ref uuid/);
  assert.match(migration, /stream_key_secret_ref uuid/);
  assert.doesNotMatch(centralMigration, /vault\.(?:create_secret|update_secret|decrypted_secrets)/i);
  assert.match(centralMigration, /DROP FUNCTION IF EXISTS public\.get_live_destination_session_target_secrets\(uuid\)/);
  assert.match(centralMigration, /Opaque DeGame Central Vault target-bundle scope UUID/);
  assert.match(migration, /REVOKE ALL ON public\.live_destination_session_targets FROM PUBLIC,anon,authenticated/);
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.save_live_destination_session_target\(uuid,uuid,uuid,text,text,text,text,text\) FROM PUBLIC,anon,authenticated/);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.save_live_destination_session_target\(uuid,uuid,uuid,text,text,text,text,text\) TO service_role/);
  assert.match(centralMigration, /p_stream_key <> p_ingest_url/);
  assert.doesNotMatch(migration, /GRANT EXECUTE ON FUNCTION public\.save_live_destination_session_target\(uuid,uuid,uuid,text,text,text\) TO service_role/);
  for (const signature of [
    "get_live_destination_provider_secrets(text)",
    "get_live_destination_connection_secrets(uuid,uuid)",
    "disconnect_live_destination_connection(uuid,uuid)",
    "get_live_relay_provider_secrets(text)",
    "set_live_destination_relay_state(uuid,uuid,text,text,text,text)",
  ]) {
    const escaped = signature.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.match(migration, new RegExp(`REVOKE ALL ON FUNCTION public\\.${escaped} FROM PUBLIC,anon,authenticated`));
    assert.match(migration, new RegExp(`GRANT EXECUTE ON FUNCTION public\\.${escaped} TO service_role`));
  }
});

test("destination provisioning persists credentials server-side and redacts them from browser responses", () => {
  assert.match(handler, /persistTargetBundle/);
  assert.match(handler, /p_ingest_url: reference, p_stream_key: reference/);
  assert.match(handler, /return json\(\{ operation, providerKey: connection\.provider_key/);
  assert.doesNotMatch(handler, /return json\(\{ result \}\)/);
  assert.doesNotMatch(handler, /return json\(\{[^}]*ingestUrl/);
  assert.doesNotMatch(handler, /return json\(\{[^}]*streamKey/);
});

test("super-admin UI can verify the signed Supabase Edge Function to Central Vault data-plane lifecycle", () => {
  assert.ok(handler.includes('body.action === "vault_data_plane_self_test"'));
  assert.ok(handler.includes('.eq("user_id", user.id).eq("role", "super_admin").maybeSingle()'));
  assert.ok(handler.includes('const providerKey = scopeKey("connection", crypto.randomUUID());'));
  assert.ok(handler.includes('saveCreatorSecret("live_destination_oauth", providerKey, user.id, secret)'));
  assert.ok(handler.includes('resolveCreatorSecret("live_destination_oauth", providerKey, user.id)'));
  assert.ok(handler.includes('retryRevoke("live_destination_oauth", providerKey, user.id)'));
  assert.ok(handler.includes('stages: { save: saved, resolve: resolved, revoke: revoked, cleanup: revoked }'));
  assert.ok(adminPanel.includes("invokeFn<unknown>('live-destination-oauth', { action: 'vault_data_plane_self_test' })"));
});
