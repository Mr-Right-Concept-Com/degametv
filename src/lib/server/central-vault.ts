/** Provider-agnostic DeGame Central Vault primitives.
 * The storage backend contains ciphertext only; the encryption key is supplied
 * by the runtime secret binding and must never be persisted with vault records.
 */
export type VaultActor = { id: string; role: string };
export type VaultSecretKind = "test" | "live";
export type VaultRecord = {
  id: string;
  capability: string;
  providerKey: string;
  secretKind: VaultSecretKind;
  version: number;
  ciphertext: string;
  iv: string;
  active: boolean;
  createdAt: string;
  createdBy: string;
};
export type VaultAuditEvent = {
  id: string;
  actorId: string;
  action: "secret_saved" | "secret_rolled_back" | "secret_revoked";
  capability: string;
  providerKey: string;
  secretKind: VaultSecretKind;
  version: number;
  occurredAt: string;
};
export interface VaultStore {
  list(capability: string, providerKey: string, kind: VaultSecretKind): Promise<VaultRecord[]>;
  put(record: VaultRecord): Promise<void>;
  deactivate(capability: string, providerKey: string, kind: VaultSecretKind): Promise<void>;
  appendAudit(event: VaultAuditEvent): Promise<void>;
}
export interface VaultCrypto {
  encrypt(plaintext: string): Promise<{ ciphertext: string; iv: string }>;
  decrypt(ciphertext: string, iv: string): Promise<string>;
}
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));

/** AES-256-GCM crypto. Pass a 32-byte key from a Worker secret binding. */
export function createVaultCrypto(rawKey: string): VaultCrypto {
  const keyBytes = unb64(rawKey);
  if (keyBytes.byteLength !== 32) throw new Error("CENTRAL_VAULT_KEY must decode to 32 bytes");
  let keyPromise: Promise<CryptoKey> | undefined;
  const key = () => keyPromise ??= crypto.subtle.importKey("raw", keyBytes, "AES-GCM", false, ["encrypt", "decrypt"]);
  return {
    async encrypt(plaintext) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(), new TextEncoder().encode(plaintext));
      return { ciphertext: b64(new Uint8Array(encrypted)), iv: b64(iv) };
    },
    async decrypt(ciphertext, iv) {
      const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, await key(), unb64(ciphertext));
      return new TextDecoder().decode(clear);
    },
  };
}
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
const valid = (s: string) => /^[a-z][a-z0-9_-]{1,63}$/.test(s);

export function createCentralVault(store: VaultStore, cryptoAdapter: VaultCrypto) {
  async function audit(actor: VaultActor, action: VaultAuditEvent["action"], capability: string, providerKey: string, secretKind: VaultSecretKind, version: number) {
    await store.appendAudit({ id: id(), actorId: actor.id, action, capability, providerKey, secretKind, version, occurredAt: now() });
  }
  function authorize(actor: VaultActor) {
    if (!actor.id || actor.role !== "super_admin") throw new Error("FORBIDDEN");
  }
  return {
    async save(actor: VaultActor, input: { capability: string; providerKey: string; secretKind: VaultSecretKind; secret: string }) {
      authorize(actor);
      if (!valid(input.capability) || !valid(input.providerKey) || !input.secret.trim()) throw new Error("INVALID_VAULT_INPUT");
      const versions = await store.list(input.capability, input.providerKey, input.secretKind);
      const version = Math.max(0, ...versions.map(v => v.version)) + 1;
      const encrypted = await cryptoAdapter.encrypt(input.secret);
      await store.deactivate(input.capability, input.providerKey, input.secretKind);
      await store.put({ id: id(), capability: input.capability, providerKey: input.providerKey, secretKind: input.secretKind, version, ...encrypted, active: true, createdAt: now(), createdBy: actor.id });
      await audit(actor, "secret_saved", input.capability, input.providerKey, input.secretKind, version);
      return { version };
    },
    async resolve(capability: string, providerKey: string, secretKind: VaultSecretKind) {
      const records = await store.list(capability, providerKey, secretKind);
      const active = records.filter(r => r.active).sort((a, b) => b.version - a.version)[0];
      if (!active) return null;
      return { secret: await cryptoAdapter.decrypt(active.ciphertext, active.iv), version: active.version };
    },
    async revoke(actor: VaultActor, input: { capability: string; providerKey: string; secretKind: VaultSecretKind }) {
      authorize(actor);
      await store.deactivate(input.capability, input.providerKey, input.secretKind);
      const records = await store.list(input.capability, input.providerKey, input.secretKind);
      const version = Math.max(0, ...records.map(record => record.version));
      await audit(actor, "secret_revoked", input.capability, input.providerKey, input.secretKind, version);
      return { revoked: true };
    },
    async rollback(actor: VaultActor, input: { capability: string; providerKey: string; secretKind: VaultSecretKind; targetVersion: number }) {
      authorize(actor);
      const records = await store.list(input.capability, input.providerKey, input.secretKind);
      const target = records.find(r => r.version === input.targetVersion);
      if (!target) throw new Error("VAULT_VERSION_NOT_FOUND");
      await store.deactivate(input.capability, input.providerKey, input.secretKind);
      await store.put({ ...target, id: id(), version: Math.max(...records.map(r => r.version)) + 1, active: true, createdAt: now(), createdBy: actor.id });
      await audit(actor, "secret_rolled_back", input.capability, input.providerKey, input.secretKind, target.version);
      return { version: target.version };
    },
  };
}

/** Cloudflare KV binding adapter. Values are AES-GCM ciphertext records only. */
export interface CentralVaultKv {
  get<T = unknown>(key: string, type?: "json"): Promise<T | null>;
  put(key: string, value: string): Promise<void>;
  list(options?: { prefix?: string; cursor?: string }): Promise<{ keys: Array<{ name: string }>; list_complete: boolean; cursor?: string }>;
}
export function createKvVaultStore(kv: CentralVaultKv): VaultStore {
  const prefix = (capability: string, providerKey: string, kind: VaultSecretKind) => `secret:${capability}:${providerKey}:${kind}:`;
  async function keys(keyPrefix: string) {
    const names: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await kv.list({ prefix: keyPrefix, cursor });
      names.push(...page.keys.map(key => key.name));
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return names;
  }
  return {
    async list(capability, providerKey, kind) {
      const names = await keys(prefix(capability, providerKey, kind));
      const records = await Promise.all(names.map(name => kv.get<VaultRecord>(name, "json")));
      return records.filter((record): record is VaultRecord => record !== null).sort((a, b) => a.version - b.version);
    },
    async put(record) {
      await kv.put(`${prefix(record.capability, record.providerKey, record.secretKind)}${record.version}`, JSON.stringify(record));
    },
    async deactivate(capability, providerKey, kind) {
      const records = await this.list(capability, providerKey, kind);
      await Promise.all(records.filter(record => record.active).map(record => this.put({ ...record, active: false })));
    },
    async appendAudit(event) {
      await kv.put(`audit:${event.occurredAt}:${event.id}`, JSON.stringify(event));
    },
  };
}


/** Runtime-selected storage adapter contract. Implementations store ciphertext only. */
export interface SecretStoreAdapter extends VaultStore {
  readonly adapterType: "cloudflare_kv" | "http_vault" | "memory";
}
export type SecretStoreConfig =
  | { type: "cloudflare_kv"; binding: CentralVaultKv }
  | { type: "http_vault"; endpoint: string; token: string; fetcher?: typeof fetch }
  | { type: "memory" };

export function createMemorySecretStoreAdapter(): SecretStoreAdapter {
  const records = new Map<string, VaultRecord>();
  const audits: VaultAuditEvent[] = [];
  const key = (c: string, p: string, k: VaultSecretKind) => `${c}:${p}:${k}`;
  return {
    adapterType: "memory",
    async list(c,p,k) { return [...records.values()].filter(r => key(r.capability,r.providerKey,r.secretKind) === key(c,p,k)); },
    async put(record) { records.set(record.id, record); },
    async deactivate(c,p,k) { for (const [id,r] of records) if (key(r.capability,r.providerKey,r.secretKind) === key(c,p,k)) records.set(id,{...r,active:false}); },
    async appendAudit(event) { audits.push(event); },
  };
}

/** Generic HTTP vault contract: POST /v1/secret-store/{list|put|deactivate|audit}. */
export function createHttpSecretStoreAdapter(endpoint: string, token: string, fetcher: typeof fetch = fetch): SecretStoreAdapter {
  if (!/^https:\/\//i.test(endpoint) || !token) throw new Error("HTTP_VAULT_CONFIGURATION_MISSING");
  const base = endpoint.replace(/\/+$/, "");
  async function call<T>(operation: string, payload: unknown): Promise<T> {
    const response = await fetcher(`${base}/v1/secret-store/${operation}`, {
      method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`HTTP_VAULT_${operation.toUpperCase()}_FAILED_${response.status}`);
    return await response.json() as T;
  }
  return {
    adapterType: "http_vault",
    list: (capability,providerKey,kind) => call("list",{capability,providerKey,kind}),
    async put(record) { await call("put",record); },
    async deactivate(capability,providerKey,kind) { await call("deactivate",{capability,providerKey,kind}); },
    async appendAudit(event) { await call("audit",event); },
  };
}

/** The registry is evaluated for each runtime construction; changing config does not require code changes. */
export function createSecretStoreAdapter(config: SecretStoreConfig): SecretStoreAdapter {
  switch (config.type) {
    case "cloudflare_kv": return Object.assign(createKvVaultStore(config.binding), { adapterType: "cloudflare_kv" as const });
    case "http_vault": return createHttpSecretStoreAdapter(config.endpoint, config.token, config.fetcher);
    case "memory": return createMemorySecretStoreAdapter();
  }
}
