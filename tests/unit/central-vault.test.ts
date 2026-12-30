import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  createCentralVault, createVaultCrypto, createSecretStoreAdapter, createMemorySecretStoreAdapter,
  type VaultRecord, type VaultStore, type VaultAuditEvent,
} from "../../src/lib/server/central-vault";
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

describe("DeGame Central Vault API URL resolution", () => {
  it("never falls back to the Supabase request origin when DEGAME_API_URL is absent", () => {
    const source = readFileSync("supabase/functions/admin-provider-control/index.ts", "utf8");
    expect(source).not.toContain('Deno.env.get("DEGAME_API_URL") ?? req.headers.get("origin")');
    expect(source).not.toContain('Deno.env.get("DEGAME_API_URL") || req.headers.get("origin")');
    expect(source).toContain('error: "MISSING_DEGAME_API_URL"');
    expect(source).toContain('error: "MISSING_DEGAME_API_URL" }, 503');
    expect(source).toContain('const apiBase = Deno.env.get("DEGAME_API_URL")?.trim();');
  });
});

describe("DeGame Central Vault", () => {
  it("persists provider configuration through metadata-only table upsert and never calls the legacy secret-taking RPC", () => {
    const source = readFileSync("supabase/functions/admin-provider-control/index.ts", "utf8");
    expect(source).toContain('admin.from("service_provider_bindings")');
    expect(source).toContain('.upsert(metadata, { onConflict: "capability,provider_key" })');
    expect(source).not.toContain('caller.rpc("admin_configure_service_provider_modes_with_priority"');
    const metadataStart = source.indexOf("const metadata = {");
    const metadataEnd = source.indexOf("};", metadataStart);
    expect(metadataStart).toBeGreaterThan(-1);
    expect(metadataEnd).toBeGreaterThan(metadataStart);
    const metadata = source.slice(metadataStart, metadataEnd);
    expect(metadata).toMatch(/capability:\s*p\.capability/);
    expect(metadata).toMatch(/provider_key:\s*p\.providerKey/);
    expect(metadata).toMatch(/enabled:\s*p\.enabled/);
    expect(metadata).toMatch(/is_live:\s*p\.live/);
    expect(metadata).toMatch(/base_url:\s*p\.baseUrl/);
    expect(metadata).toMatch(/endpoints:\s*p\.endpoints/);
    expect(metadata).toMatch(/settings:\s*sanitizeSettings\(p\.settings\)/);
    expect(metadata).toMatch(/priority:\s*p\.priority/);
    expect(metadata).not.toMatch(/credential|webhook.?secret|secret_ref|api.?key|password|token/i);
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


describe("runtime SecretStoreAdapter registry", () => {
  it("switches between memory and HTTP adapters from runtime config", async () => {
    const memory = createSecretStoreAdapter({ type: "memory" });
    expect(memory.adapterType).toBe("memory");
    const calls: string[] = [];
    const http = createSecretStoreAdapter({
      type: "http_vault", endpoint: "https://vault.example.test", token: "runtime-token",
      fetcher: async (input) => {
        calls.push(String(input));
        return new Response(JSON.stringify([]), { status: 200, headers: { "content-type": "application/json" } });
      },
    });
    expect(http.adapterType).toBe("http_vault");
    await http.list("email", "resend", "test");
    expect(calls[0]).toContain("/v1/secret-store/list");
  });

  it("keeps the Vault core free of deployment-specific domains and host URLs", async () => {
    const fs = await import("node:fs/promises");
    const files = [
      "src/lib/server/central-vault.ts",
      "src/lib/server/email-vault-adapter.ts",
      "supabase/functions/admin-provider-control/index.ts",
    ];
    for (const file of files) {
      const source = await fs.readFile(file, "utf8");
      expect(source).not.toMatch(/workers\.dev|degame\.tv|degametv\.com/i);
    }
  });

  it("supports a clean dummy secret save, resolve, and revoke without returning secret values", async () => {
    const store = createMemorySecretStoreAdapter();
    const vault = createCentralVault(store, {
      async encrypt(secret) { return { ciphertext: btoa(secret), iv: "test-iv" }; },
      async decrypt(ciphertext) { return atob(ciphertext); },
    });
    const actor = { id: "admin-1", role: "super_admin" };
    const secret = "dummy-secret-never-return-this";
    await vault.save(actor, { capability: "admin_vault_self_test", providerKey: "diagnostics", secretKind: "test", secret });
    expect(await vault.resolve("admin_vault_self_test", "diagnostics", "test")).toEqual({ secret, version: 1 });
    const revoked = await vault.revoke(actor, { capability: "admin_vault_self_test", providerKey: "diagnostics", secretKind: "test" });
    expect(revoked).toEqual({ revoked: true });
    expect(await vault.resolve("admin_vault_self_test", "diagnostics", "test")).toBeNull();
    const stored = JSON.stringify(await store.list("admin_vault_self_test", "diagnostics", "test"));
    expect(stored).not.toContain(secret);
  });
});


  it("exposes authenticated diagnostics and performs a delete-backed self-test before email dispatch", () => {
    const source = readFileSync("supabase/functions/admin-provider-control/index.ts", "utf8");
    expect(source).toContain('action: z.literal("vault_diagnostics")');
    expect(source).toContain('action: z.literal("vault_self_test")');
    expect(source).toContain('action: z.literal("send_test_email")');
    expect(source).toContain('saved && resolved && deleted && unauthenticatedStatus === 401');
    expect(source).toContain('cleanupNeeded = true;');
    expect(source).toContain('if (cleanupNeeded) {');
    expect(source).toContain('if (!passed) return json({ success: false, stage: "vault_self_test"');
    expect(source).toContain('"x-degame-admin-authorization"');
    expect(source).not.toMatch(/workers\.dev|degame\.tv|degametv\.com/i);
  });
