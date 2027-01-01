import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(new URL("../../supabase/migrations/20261224180000_live_destination_oauth_connections.sql", import.meta.url), "utf8");
const handler = readFileSync(new URL("../../supabase/functions/live-destination-oauth/index.ts", import.meta.url), "utf8");

test("external ingest URL and stream key are Vault references, never client-readable", () => {
  assert.match(migration, /ingest_url_secret_ref uuid/);
  assert.match(migration, /stream_key_secret_ref uuid/);
  assert.match(migration, /vault\.create_secret\(p_ingest_url/);
  assert.match(migration, /vault\.create_secret\(p_stream_key/);
  assert.match(migration, /get_live_destination_session_target_secrets/);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.get_live_destination_session_target_secrets\(uuid\) TO service_role/);
  assert.match(migration, /REVOKE ALL ON public\.live_destination_session_targets FROM PUBLIC,anon,authenticated/);
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.save_live_destination_session_target\(uuid,uuid,uuid,text,text,text,text,text\) FROM PUBLIC,anon,authenticated/);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.save_live_destination_session_target\(uuid,uuid,uuid,text,text,text,text,text\) TO service_role/);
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
  assert.match(handler, /p_ingest_url: result\.ingestUrl \?\? null/);
  assert.match(handler, /p_stream_key: result\.streamKey \?\? null/);
  assert.match(handler, /return json\(\{ result: \{ ok: true, providerKey: result\.providerKey, externalDestinationId: result\.externalDestinationId, status: result\.status, message: result\.message \} \}\)/);
  assert.doesNotMatch(handler, /return json\(\{ result \}\)/);
});
