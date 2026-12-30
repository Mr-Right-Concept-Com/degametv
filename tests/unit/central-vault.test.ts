import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import {
  createCentralVault,
  createMemorySecretStoreAdapter,
  createSecretStoreAdapter,
  createVaultCrypto,
  type VaultAuditEvent,
  type VaultRecord,
  type VaultStore,
} from "../../src/lib/server/central-vault";
import { resolveEmailSendingCredential } from "../../src/lib/server/email-vault-adapter";

const admin = { id: "admin-1", role: "super_admin" };

function fixture() {
  const records: VaultRecord[] = [];
  const audit: VaultAuditEvent[] = [];
  const store: VaultStore = {
    async list(capability, providerKey, kind) {
      return records.filter(record => record.capability === capability
        && record.providerKey === providerKey && record.secretKind === kind);
    },
    async put(record) {
      const index = records.findIndex(existing => existing.id === record.id);
      if (index >= 0) records[index] = record;
      else records.push(record);
    },
    async deactivate(capability, providerKey, kind) {
      for (let index = 0; index < records.length; index += 1) {
        const record = records[index];
        if (record.capability === capability && record.providerKey === providerKey && record.secretKind === kind) {
          records[index] = { ...record, active: false };
        }
      }
    },
    async appendAudit(event) { audit.push(event); },
  };
  const key = btoa(String.fromCharCode(...new Uint8Array(32).fill(7)));
  return { vault: createCentralVault(store, createVaultCrypto(key)), records, audit };
}

describe("DeGame Central Vault", () => {
  it("fails closed when the DeGame API URL is absent instead of trusting the request origin", async () => {
    const source = await readFile("supabase/functions/admin-provider-control/index.ts", "utf8");
    assert.doesNotMatch(source, /Deno\.env\.get\("DEGAME_API_URL"\)\s*(?:\?\?|\|\|)\s*req\.headers\.get\("origin"\)/);
    assert.match(source, /error: "MISSING_DEGAME_API_URL"/);
    assert.match(source, /const apiBase = Deno\.env\.get\("DEGAME_API_URL"\)\?\.trim\(\);/);
  });

  it("persists provider metadata without sending credentials to the legacy secret-taking RPC", async () => {
    const source = await readFile("supabase/functions/admin-provider-control/index.ts", "utf8");
    assert.match(source, /admin\.from\("service_provider_bindings"\)/);
    assert.match(source, /\.upsert\(metadata, \{ onConflict: "capability,provider_key" \}\)/);
    assert.doesNotMatch(source, /caller\.rpc\("admin_configure_service_provider_modes_with_priority"/);

    const metadataStart = source.indexOf("const metadata = {");
    const metadataEnd = source.indexOf("};", metadataStart);
    assert.ok(metadataStart >= 0, "metadata object must exist");
    assert.ok(metadataEnd > metadataStart, "metadata object must be closed");
    const metadata = source.slice(metadataStart, metadataEnd);
    for (const field of [
      /capability:\s*p\.capability/,
      /provider_key:\s*p\.providerKey/,
      /enabled:\s*p\.enabled/,
      /is_live:\s*p\.live/,
      /base_url:\s*p\.baseUrl/,
      /endpoints:\s*p\.endpoints/,
      /settings:\s*sanitizeSettings\(p\.settings\)/,
      /priority:\s*p\.priority/,
    ]) assert.match(metadata, field);
    assert.doesNotMatch(metadata, /credential|webhook.?secret|secret_ref|api.?key|password|token/i);
  });

  it("encrypts secrets at rest and keeps plaintext out of records and audit events", async () => {
    const state = fixture();
    const secret = "sensitive-api-key";
    await state.vault.save(admin, { capability: "email", providerKey: "resend", secretKind: "test", secret });

    assert.equal(JSON.stringify(state.records).includes(secret), false);
    assert.equal(JSON.stringify(state.audit).includes(secret), false);
    assert.deepEqual(
      { actorId: state.audit[0].actorId, action: state.audit[0].action, capability: state.audit[0].capability, providerKey: state.audit[0].providerKey, version: state.audit[0].version },
      { actorId: "admin-1", action: "secret_saved", capability: "email", providerKey: "resend", version: 1 },
    );
    assert.deepEqual(await state.vault.resolve("email", "resend", "test"), { secret, version: 1 });
  });

  it("uses AES-256-GCM with a fresh IV and rejects malformed encryption keys", async () => {
    const key = btoa(String.fromCharCode(...new Uint8Array(32).fill(9)));
    const crypto = createVaultCrypto(key);
    const first = await crypto.encrypt("vault-test-value");
    const second = await crypto.encrypt("vault-test-value");
    assert.notEqual(first.iv, second.iv);
    assert.notEqual(first.ciphertext, "vault-test-value");
    assert.equal(await crypto.decrypt(first.ciphertext, first.iv), "vault-test-value");
    assert.throws(() => createVaultCrypto(btoa("not-32-bytes")), /CENTRAL_VAULT_KEY/);
  });

  it("rotates versions and rolls back by creating a new active version", async () => {
    const state = fixture();
    await state.vault.save(admin, { capability: "email", providerKey: "resend", secretKind: "live", secret: "key-one" });
    await state.vault.save(admin, { capability: "email", providerKey: "resend", secretKind: "live", secret: "key-two" });
    assert.deepEqual(await state.vault.resolve("email", "resend", "live"), { secret: "key-two", version: 2 });

    await state.vault.rollback(admin, { capability: "email", providerKey: "resend", secretKind: "live", targetVersion: 1 });
    assert.deepEqual(await state.vault.resolve("email", "resend", "live"), { secret: "key-one", version: 3 });
    assert.equal(state.records.filter(record => record.active).length, 1);
    assert.deepEqual(state.audit.map(event => event.action), ["secret_saved", "secret_saved", "secret_rolled_back"]);
  });

  it("rejects writes by non-super-admin actors without persisting anything", async () => {
    const state = fixture();
    await assert.rejects(
      state.vault.save({ id: "member", role: "authenticated" }, { capability: "email", providerKey: "resend", secretKind: "test", secret: "x" }),
      /FORBIDDEN/,
    );
    assert.equal(state.records.length, 0);
    assert.equal(state.audit.length, 0);
  });

  it("resolves email credentials dynamically after provider-key rotation", async () => {
    const state = fixture();
    await state.vault.save(admin, { capability: "email", providerKey: "resend", secretKind: "test", secret: "first" });
    const resolver = { resolve: state.vault.resolve };
    assert.deepEqual(await resolveEmailSendingCredential(resolver, "resend", "test"), { apiKey: "first", version: 1 });
    await state.vault.save(admin, { capability: "email", providerKey: "resend", secretKind: "test", secret: "rotated" });
    assert.deepEqual(await resolveEmailSendingCredential(resolver, "resend", "test"), { apiKey: "rotated", version: 2 });
  });

  it("selects memory and HTTP SecretStoreAdapters from runtime configuration", async () => {
    const memory = createSecretStoreAdapter({ type: "memory" });
    assert.equal(memory.adapterType, "memory");

    const calls: string[] = [];
    const http = createSecretStoreAdapter({
      type: "http_vault",
      endpoint: "https://vault.example.test",
      token: "runtime-token",
      fetcher: async input => {
        calls.push(String(input));
        return new Response("[]", { status: 200, headers: { "content-type": "application/json" } });
      },
    });
    assert.equal(http.adapterType, "http_vault");
    await http.list("email", "resend", "test");
    assert.match(calls[0], /\/v1\/secret-store\/list$/);
  });

  it("keeps the Vault core free of deployment-specific hostnames", async () => {
    for (const file of [
      "src/lib/server/central-vault.ts",
      "src/lib/server/email-vault-adapter.ts",
      "supabase/functions/admin-provider-control/index.ts",
    ]) {
      const source = await readFile(file, "utf8");
      assert.doesNotMatch(source, /workers\.dev|degame\.tv|degametv\.com/i, `${file} must remain portable`);
    }
  });

  it("supports a dummy save, resolve and revoke without returning stored secret values", async () => {
    const store = createMemorySecretStoreAdapter();
    const vault = createCentralVault(store, {
      async encrypt(secret) { return { ciphertext: btoa(secret), iv: "test-iv" }; },
      async decrypt(ciphertext) { return atob(ciphertext); },
    });
    const secret = "dummy-secret-never-return-this";
    await vault.save(admin, { capability: "admin_vault_self_test", providerKey: "diagnostics", secretKind: "test", secret });
    assert.deepEqual(await vault.resolve("admin_vault_self_test", "diagnostics", "test"), { secret, version: 1 });
    assert.deepEqual(await vault.revoke(admin, { capability: "admin_vault_self_test", providerKey: "diagnostics", secretKind: "test" }), { revoked: true });
    assert.equal(await vault.resolve("admin_vault_self_test", "diagnostics", "test"), null);
    assert.equal(JSON.stringify(await store.list("admin_vault_self_test", "diagnostics", "test")).includes(secret), false);
  });

  it("exposes authenticated diagnostics and a delete-backed self-test before test email dispatch", async () => {
    const source = await readFile("supabase/functions/admin-provider-control/index.ts", "utf8");
    assert.match(source, /action: z\.literal\("vault_diagnostics"\)/);
    assert.match(source, /action: z\.literal\("vault_self_test"\)/);
    assert.match(source, /action: z\.literal\("send_test_email"\)/);
    assert.match(source, /saved && resolved && deleted && unauthenticatedStatus === 401/);
  });
});
