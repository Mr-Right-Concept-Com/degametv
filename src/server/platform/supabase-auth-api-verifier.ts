/**
 * Supabase Auth API-backed verifier for projects whose legacy HS256 signing
 * secret is not available to Workers and whose JWKS endpoint has no keys.
 * The Auth service validates the bearer token; this adapter returns only
 * server-confirmed identity and trusted app_metadata claims.
 */
import type {
  SupabaseJwtVerifier,
  VerifiedSupabaseIdentity,
} from "./postgres-data-access";

export class SupabaseAuthTokenRejectedError extends Error {
  constructor() {
    super("Supabase rejected the bearer token");
    this.name = "SupabaseAuthTokenRejectedError";
  }
}

export interface SupabaseAuthApiVerifierOptions {
  readonly supabaseUrl: string;
  readonly publishableKey: string;
  readonly fetcher?: typeof fetch;
}

interface SupabaseAuthUser {
  readonly id?: unknown;
  readonly app_metadata?: unknown;
  readonly email?: unknown;
  readonly phone?: unknown;
  readonly is_anonymous?: unknown;
}

export class SupabaseAuthApiVerifier implements SupabaseJwtVerifier {
  private readonly endpoint: string;
  private readonly issuer: string;
  private readonly fetcher: typeof fetch;

  constructor(private readonly options: SupabaseAuthApiVerifierOptions) {
    const base = new URL(options.supabaseUrl);
    if (base.protocol !== "https:" && base.hostname !== "localhost") {
      throw new Error("Supabase Auth URL must use HTTPS");
    }
    if (!options.publishableKey.trim()) {
      throw new Error("Supabase publishable key is required");
    }
    this.endpoint = new URL("/auth/v1/user", base).toString();
    this.issuer = new URL("/auth/v1", base).toString().replace(/\/$/, "");
    this.fetcher = options.fetcher ?? fetch;
  }

  async verifyBearerToken(token: string): Promise<VerifiedSupabaseIdentity> {
    if (!token.trim()) throw new Error("A Supabase bearer token is required");

    const response = await this.fetcher(this.endpoint, {
      method: "GET",
      headers: {
        accept: "application/json",
        apikey: this.options.publishableKey,
        authorization: `Bearer ${token}`,
      },
      redirect: "error",
    });
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new SupabaseAuthTokenRejectedError();
      }
      throw new Error("Supabase Auth verification is unavailable");
    }

    const user = await response.json() as SupabaseAuthUser;
    if (typeof user.id !== "string" || !user.id.trim()) {
      throw new Error("Supabase Auth returned no verified user id");
    }

    const appMetadata = user.app_metadata && typeof user.app_metadata === "object"
      ? user.app_metadata as Readonly<Record<string, unknown>>
      : {};

    return {
      subject: user.id,
      role: "authenticated",
      claims: Object.freeze({
        iss: this.issuer,
        aud: "authenticated",
        sub: user.id,
        role: "authenticated",
        app_metadata: appMetadata,
        ...(typeof user.email === "string" ? { email: user.email } : {}),
        ...(typeof user.phone === "string" ? { phone: user.phone } : {}),
        ...(typeof user.is_anonymous === "boolean" ? { is_anonymous: user.is_anonymous } : {}),
      }),
    };
  }
}
