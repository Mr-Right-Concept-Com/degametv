/**
 * Portable Supabase JWT verification for Node.js and Cloudflare Workers.
 * Uses Web Crypto only. Never trusts decoded claims before signature verification.
 */
import type { SupabaseJwtVerifier, VerifiedSupabaseIdentity } from "./postgres-data-access";

export type JwtVerificationAlgorithm = "HS256" | "RS256" | "ES256";

export interface JwtVerifierConfig {
  readonly issuer?: string;
  readonly audience?: string | readonly string[];
  readonly algorithm?: "HS256" | "JWKS";
  readonly secret?: string;
  readonly jwksUrl?: string;
  readonly fetcher?: typeof fetch;
  readonly clockToleranceSeconds?: number;
  readonly now?: () => number;
}

interface JwtHeader { alg?: string; kid?: string; typ?: string }
interface JwtClaims {
  exp?: number; nbf?: number; iss?: string; aud?: string | string[];
  sub?: string; role?: string; [key: string]: unknown;
}
interface JwksDocument { keys?: JsonWebKey[] & Array<JsonWebKey & { kid?: string; alg?: string; use?: string }> }

const DEFAULT_ISSUER = "https://dxijsbbdtwtbwdaajiyn.supabase.co/auth/v1";
const DEFAULT_AUDIENCE = "authenticated";

function decodeBase64Url(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("Malformed JWT base64url segment");
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}
function decodeJson<T>(segment: string): T {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(segment))) as T;
}
function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function encodeJson(value: unknown): string {
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(value)));
}
function audienceMatches(claim: string | string[] | undefined, expected: string | readonly string[]): boolean {
  const actual = Array.isArray(claim) ? claim : typeof claim === "string" ? [claim] : [];
  const wanted = Array.isArray(expected) ? expected : [expected];
  return wanted.some(item => actual.includes(item));
}

export class SupabaseWebCryptoJwtVerifier implements SupabaseJwtVerifier {
  private readonly issuer: string;
  private readonly audience: string | readonly string[];
  private readonly algorithm: "HS256" | "JWKS";
  private readonly secret?: string;
  private readonly jwksUrl?: string;
  private readonly fetcher: typeof fetch;
  private readonly tolerance: number;
  private readonly now: () => number;
  private jwksCache: { expiresAt: number; keys: JwksDocument["keys"] } | null = null;

  constructor(config: JwtVerifierConfig = {}) {
    const env = typeof process !== "undefined" ? process.env : undefined;
    this.issuer = config.issuer ?? env?.SUPABASE_JWT_ISSUER ?? DEFAULT_ISSUER;
    this.audience = config.audience ?? env?.SUPABASE_JWT_AUDIENCE ?? DEFAULT_AUDIENCE;
    this.algorithm = config.algorithm ?? (env?.SUPABASE_JWT_ALGORITHM === "JWKS" ? "JWKS" : env?.SUPABASE_JWT_ALGORITHM === "HS256" ? "HS256" : env?.SUPABASE_JWKS_URL ? "JWKS" : "HS256");
    this.secret = config.secret ?? env?.SUPABASE_JWT_SECRET;
    this.jwksUrl = config.jwksUrl ?? env?.SUPABASE_JWKS_URL;
    this.fetcher = config.fetcher ?? fetch;
    this.tolerance = Math.max(0, config.clockToleranceSeconds ?? 0);
    this.now = config.now ?? (() => Date.now());
    if (!this.issuer) throw new Error("SUPABASE_JWT_ISSUER is required");
    if (this.algorithm === "HS256" && !this.secret) throw new Error("SUPABASE_JWT_SECRET is required for HS256");
    if (this.algorithm === "JWKS" && !this.jwksUrl) throw new Error("SUPABASE_JWKS_URL is required for JWKS verification");
  }

  async verifyBearerToken(token: string): Promise<VerifiedSupabaseIdentity> {
    const parts = token.split(".");
    if (parts.length !== 3 || parts.some(part => !part)) throw new Error("Malformed bearer JWT");
    const [encodedHeader, encodedClaims, encodedSignature] = parts;
    const header = decodeJson<JwtHeader>(encodedHeader);
    const claims = decodeJson<JwtClaims>(encodedClaims);
    const signingInput = new TextEncoder().encode(encodedHeader + "." + encodedClaims);
    const signature = decodeBase64Url(encodedSignature);

    let valid = false;
    if (this.algorithm === "HS256") {
      if (header.alg !== "HS256" || !this.secret) throw new Error("JWT algorithm does not match HS256 configuration");
      const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(this.secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
      valid = await crypto.subtle.verify("HMAC", key, signature, signingInput);
    } else {
      valid = await this.verifyJwks(header, signature, signingInput);
    }
    if (!valid) throw new Error("Invalid JWT signature");

    const now = Math.floor(this.now() / 1000);
    if (typeof claims.exp !== "number" || !Number.isFinite(claims.exp) || now >= claims.exp + this.tolerance) throw new Error("JWT is expired or missing exp");
    if (claims.nbf !== undefined && (typeof claims.nbf !== "number" || now + this.tolerance < claims.nbf)) throw new Error("JWT is not yet valid");
    if (claims.iss !== this.issuer) throw new Error("JWT issuer mismatch");
    if (!audienceMatches(claims.aud, this.audience)) throw new Error("JWT audience mismatch");
    if (typeof claims.sub !== "string" || !claims.sub.trim()) throw new Error("JWT subject is required");
    if (typeof claims.role !== "string" || !["authenticated", "anon"].includes(claims.role)) throw new Error("JWT role is missing or unsupported");

    return { subject: claims.sub, role: claims.role, claims: Object.freeze({ ...claims }) };
  }

  private async verifyJwks(header: JwtHeader, signature: Uint8Array, data: Uint8Array): Promise<boolean> {
    if (!header.kid || !["RS256", "ES256"].includes(header.alg ?? "")) throw new Error("Unsupported or incomplete JWKS JWT header");
    const jwks = await this.loadJwks();
    const jwk = jwks.find(key => key.kid === header.kid && (!key.alg || key.alg === header.alg) && (!key.use || key.use === "sig"));
    if (!jwk) throw new Error("No matching signing key in Supabase JWKS");
    const algorithm = header.alg === "RS256"
      ? { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }
      : { name: "ECDSA", namedCurve: "P-256" };
    const key = await crypto.subtle.importKey("jwk", jwk, algorithm, false, ["verify"]);
    return header.alg === "RS256"
      ? crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, signature, data)
      : crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, signature, data);
  }

  private async loadJwks(): Promise<NonNullable<JwksDocument["keys"]>> {
    const now = this.now();
    if (this.jwksCache && this.jwksCache.expiresAt > now && this.jwksCache.keys) return this.jwksCache.keys;
    const response = await this.fetcher(this.jwksUrl!, { headers: { accept: "application/json" }, redirect: "error" });
    if (!response.ok) throw new Error("Unable to load Supabase JWKS");
    const document = await response.json() as JwksDocument;
    if (!Array.isArray(document.keys)) throw new Error("Supabase JWKS response has no keys");
    this.jwksCache = { keys: document.keys, expiresAt: now + 5 * 60_000 };
    return document.keys;
  }
}

/** Explicit factory for callers that prefer a function over the class. */
export function createSupabaseJwtVerifier(config: JwtVerifierConfig = {}): SupabaseJwtVerifier {
  return new SupabaseWebCryptoJwtVerifier(config);
}
