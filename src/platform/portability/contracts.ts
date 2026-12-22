/**
 * Portable infrastructure ports. Product code depends on these contracts,
 * never on a DNS, certificate, hosting, runtime, or database vendor SDK.
 */
export type ProviderReference = { id: string; kind: string; enabled: boolean };

export type DomainRecord = {
  id: string;
  hostname: string;
  purpose: "control" | "release" | "custom" | "api" | "asset";
  status: "pending" | "active" | "suspended" | "retired";
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DnsRecord = {
  type: "A" | "AAAA" | "CNAME" | "TXT" | "MX" | "CAA";
  name: string;
  value: string;
  ttl?: number;
  priority?: number;
  proxied?: boolean;
};

export type CertificateState = "pending" | "issuing" | "active" | "expiring" | "expired" | "failed" | "revoked";
export type CertificateStatus = {
  state: CertificateState;
  hostname: string;
  issuer?: string;
  expiresAt?: string;
  lastError?: string;
};

export interface DomainRegistryPort {
  list(): Promise<DomainRecord[]>;
  resolve(hostname: string): Promise<DomainRecord | null>;
  register(input: Omit<DomainRecord, "id" | "createdAt" | "updatedAt">): Promise<DomainRecord>;
  update(id: string, patch: Partial<Pick<DomainRecord, "purpose" | "status" | "isPrimary">>): Promise<DomainRecord>;
}
export interface DnsProviderPort {
  readonly provider: ProviderReference;
  listRecords(zone: string): Promise<DnsRecord[]>;
  upsertRecord(zone: string, record: DnsRecord): Promise<void>;
  deleteRecord(zone: string, record: Pick<DnsRecord, "type" | "name" | "value">): Promise<void>;
  verifyZone(zone: string): Promise<{ verified: boolean; nameservers?: string[]; error?: string }>;
}
export interface CertificateProviderPort {
  readonly provider: ProviderReference;
  request(hostname: string): Promise<CertificateStatus>;
  status(hostname: string): Promise<CertificateStatus>;
  renew(hostname: string): Promise<CertificateStatus>;
  revoke(hostname: string): Promise<void>;
}
export interface DomainRoutingPort {
  attach(hostname: string, target: string): Promise<void>;
  detach(hostname: string): Promise<void>;
  verify(hostname: string): Promise<{ ready: boolean; checks: Record<string, boolean>; errors: string[] }>;
}
export interface DeploymentRuntimePort {
  readonly provider: ProviderReference;
  publish(input: { artifact: string; environment: string }): Promise<{ deploymentId: string; url?: string }>;
  rollback(deploymentId: string): Promise<void>;
}
export interface StoragePort {
  put(key: string, body: ReadableStream | Blob | ArrayBuffer | Uint8Array, contentType?: string): Promise<void>;
  get(key: string): Promise<ReadableStream | null>;
  delete(key: string): Promise<void>;
}
export interface DataAccessPort {
  query<T>(statement: string, parameters?: readonly unknown[]): Promise<T[]>;
  transaction<T>(work: (tx: DataAccessPort) => Promise<T>): Promise<T>;
}
export type PlatformPortRegistry = {
  domains: DomainRegistryPort;
  dns: DnsProviderPort;
  certificates: CertificateProviderPort;
  routing: DomainRoutingPort;
  deployment: DeploymentRuntimePort;
  storage: StoragePort;
  data: DataAccessPort;
};

const HOSTNAME_PATTERN = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export function normalizeHostname(input: string): string {
  const hostname = input.trim().toLowerCase().replace(/\.$/, "").replace(/:\d+$/, "");
  if (!HOSTNAME_PATTERN.test(hostname)) throw new Error("Invalid hostname");
  return hostname;
}

/** A hostname is managed only when its root is present in the registry. */
export function isManagedHostname(hostname: string, registeredRoots: readonly string[]): boolean {
  let candidate: string;
  try { candidate = normalizeHostname(hostname); } catch { return false; }
  return registeredRoots.some((root) => {
    try {
      const normalizedRoot = normalizeHostname(root);
      return candidate === normalizedRoot || candidate.endsWith(`.${normalizedRoot}`);
    } catch { return false; }
  });
}

export function buildCanonicalUrl(hostname: string, path = "/", protocol: "https:" | "http:" = "https:"): string {
  const normalized = normalizeHostname(hostname);
  return new URL(path.startsWith("/") ? path : `/${path}`, `${protocol}//${normalized}`).toString();
}
