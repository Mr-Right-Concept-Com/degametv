import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createCentralVault, createVaultCrypto, type VaultRecord, type VaultStore, type VaultAuditEvent } from "../../src/lib/server/central-vault";
import { resolveEmailSendingCredential } from "../../src/lib/server/email-vault-adapter";

function fixture() {
  const records: VaultRecord[] = [];
  const audit: VaultAuditEvent[] = [];
  const store: VaultStore = {
    async list(capability, providerKey, kind) { return records.filter(r => r.capability === capability && r.providerKey === providerKey && r.secretKind === kind); },
    async put(record) { const index = records.findIndex(r => r.id === record.id); if (index >= 0) records[index] = record; else records.push(record); },
    async deactivate(capability, providerKey, kind) { for (let i=0;i<records.length;i++) if (records[i].capability===capability&&records[i].providerKey===providerKey&&records[i].secretKind===kind) records[i]={...records[i],active:false}; },
    async appendAudit(event) { audit.push(event); },
  };
  const key = btoa(String.fromCharCode(...new Uint8Array(32).fill(7)));
  return { vault: createCentralVault(store, createVaultCrypto(key)), records, audit };
}
const admin = { id: "admin-1", role: "super_admin" };

describe("DeGame Central Vault", () => {
  it("never forwards provider credentials or webhook secrets to the legacy Supabase RPC", () => {
    const source = readFileSync("supabase/functions/admin-provider-control/index.ts", "utf8");
    const argsStart = source.indexOf("const args={", source.indexOf('p.action==="configure"'));
    const argsEnd = source.indexOf("};", argsStart);
    expect(argsStart).toBeGreaterThan(-1);
    expect(argsEnd).toBeGreaterThan(argsStart);
    const rpcArgs = source.slice(argsStart, argsEnd);
    expect(rpcArgs).not.toMatch(/p_(?:test|live)_credential|p_(?:test|live)_webhook_secret/i);
    expect(rpcArgs).not.toMatch(/(?:credential|webhook.?secret|api.?key|password|token)/i);
  });

  it("encrypts at rest and never writes plaintext to the store or audit", async () => {
    const f = fixture();
    await f.vault.save(admin, { capability: "email", providerKey: "resend", secretKind: "test", secret: "sensitive-api-key" });
    expect(JSON.stringify(f.records)).not.toContain("sensitive-api-key");
    expect(JSON.stringify(f.audit)).not.toContain("sensitive-api-key");
    expect(f.audit[0]).toMatchObject({ actorId: "admin-1", action: "secret_saved", capability: "email", providerKey: "resend", version: 1 });
    expect(await f.vault.resolve("email", "resend", "test")).toMatchObject({ secret: "sensitive-api-key", version: 1 });
  });
  it("rotates versions and rolls back by creating a new active version", async () => {
    const f = fixture();
    await f.vault.save(admin, { capability: "email", providerKey: "resend", secretKind: "live", secret: "key-one" });
    await f.vault.save(admin, { capability: "email", providerKey: "resend", secretKind: "live", secret: "key-two" });
    expect((await f.vault.resolve("email", "resend", "live"))?.secret).toBe("key-two");
    await f.vault.rollback(admin, { capability: "email", providerKey: "resend", secretKind: "live", targetVersion: 1 });
    expect(await f.vault.resolve("email", "resend", "live")).toMatchObject({ secret: "key-one", version: 3 });
    expect(f.records.filter(r => r.active)).toHaveLength(1);
    expect(f.audit.map(a => a.action)).toEqual(["secret_saved", "secret_saved", "secret_rolled_back"]);
  });
  it("rejects non-super-admin writes", async () => {
    const f = fixture();
    await expect(f.vault.save({ id: "member", role: "authenticated" }, { capability: "email", providerKey: "resend", secretKind: "test", secret: "x" })).rejects.toThrow("FORBIDDEN");
    expect(f.records).toHaveLength(0);
  });
  it("resolves email credentials dynamically from the active provider key", async () => {
    const f = fixture();
    await f.vault.save(admin, { capability: "email", providerKey: "resend", secretKind: "test", secret: "first" });
    const resolver = { resolve: f.vault.resolve };
    expect(await resolveEmailSendingCredential(resolver, "resend", "test")).toMatchObject({ apiKey: "first", version: 1 });
    await f.vault.save(admin, { capability: "email", providerKey: "resend", secretKind: "test", secret: "rotated" });
    expect(await resolveEmailSendingCredential(resolver, "resend", "test")).toMatchObject({ apiKey: "rotated", version: 2 });
  });
});
