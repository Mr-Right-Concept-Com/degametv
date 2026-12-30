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
    assert.match(source, /error: "MISSING_DE...[truncated]    const key = btoa(String.fromCharCode(...new Uint8Array(32).fill(9)));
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
    await state.vault.save(admin, { capabili...[truncated]