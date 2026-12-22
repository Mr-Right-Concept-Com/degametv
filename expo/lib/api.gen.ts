// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface GetEventInput {
  id: string;
}
export interface GetEventOutput {
  id: string;
  slug: string | null;
  title: string;
  description: string | null;
  posterUrl: string | null;
  bannerUrl: string | null;
  startsAt: string | null;
  phase: "upcoming" | "live" | "ended" | "cancelled" | "__unknown__";
  replayAvailable: boolean;
  ageRating: string | null;
  durationMinutes: number | null;
}
/** One published premiere or live event. */
export function getEvent(input: GetEventInput): Promise<GetEventOutput> {
  const { id, ...rest } = input;
  return api.get<GetEventOutput>(`/api/public/events/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"phase":{"enum":["upcoming","live","ended","cancelled"]}}}) as GetEventOutput);
}

export interface GetMyAccountOutput {
  displayName: string | null;
  email: string | null;
  avatarUrl: string | null;
  identityVerified: boolean;
}
/** The signed-in viewer's own profile summary. */
export function getMyAccount(): Promise<GetMyAccountOutput> {
  return api.get<GetMyAccountOutput>(`/api/public/account`);
}

export interface ListMyPassesOutput {
  passes: {
    id: string;
    eventId: string | null;
    eventTitle: string | null;
    posterUrl: string | null;
    startsAt: string | null;
    kind: string;
    status: "active" | "upcoming" | "expired" | "refunded" | "revoked" | "__unknown__";
    purchasedAt: string;
    expiresAt: string | null;
  }[];
}
/** The signed-in viewer's canonical screening and live passes, newest first. */
export function listMyPasses(): Promise<ListMyPassesOutput> {
  return api.get<ListMyPassesOutput>(`/api/public/passes`).then((data) => _knownEnums(data, {"props":{"passes":{"items":{"props":{"status":{"enum":["active","upcoming","expired","refunded","revoked"]}}}}}}) as ListMyPassesOutput);
}

export interface ListMyWalletBalancesOutput {
  balances: {
    currency: string;
    amount: number;
  }[];
}
/** The signed-in viewer's personal wallet balance per currency, read from the ledger. */
export function listMyWalletBalances(): Promise<ListMyWalletBalancesOutput> {
  return api.get<ListMyWalletBalancesOutput>(`/api/public/wallet`);
}

export interface ListWhatsOnOutput {
  items: {
    id: string;
    slug: string | null;
    title: string;
    posterUrl: string | null;
    bannerUrl: string | null;
    startsAt: string | null;
    isLive: boolean;
    ageRating: string | null;
    durationMinutes: number | null;
  }[];
  past: {
    id: string;
    slug: string | null;
    title: string;
    posterUrl: string | null;
    bannerUrl: string | null;
    startsAt: string | null;
    isLive: boolean;
    ageRating: string | null;
    durationMinutes: number | null;
  }[];
}
/** Published premieres and live events that are on now or coming up. */
export function listWhatsOn(): Promise<ListWhatsOnOutput> {
  return api.get<ListWhatsOnOutput>(`/api/public/whats-on`);
}
