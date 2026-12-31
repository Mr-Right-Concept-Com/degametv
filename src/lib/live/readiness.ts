import type { LiveReadiness } from "./signaling";
import { canActivatePublicBroadcast } from "./signaling";
export interface SfuHealthResult { ok: boolean; ready: boolean; service: string; node_id: string; attestation: { algorithm: string; endpoint_configured: boolean; claim_contract: string[]; max_ttl_seconds: number }; }
export function isVerifiedSfuHealth(value: unknown): value is SfuHealthResult {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return row.ok === true && row.ready === true && typeof row.service === "string" && row.service.trim().length > 0
    && typeof row.node_id === "string" && row.node_id.trim().length > 0
    && typeof row.attestation === "object" && row.attestation !== null
    && (row.attestation as Record<string, unknown>).algorithm === "HMAC-SHA256"
    && (row.attestation as Record<string, unknown>).endpoint_configured === true
    && Array.isArray((row.attestation as Record<string, unknown>).claim_contract)
    && ["node_id", "room_id", "session_id", "iat", "exp", "nonce"].every(key =>
      ((row.attestation as Record<string, unknown>).claim_contract as unknown[]).includes(key))
    && typeof (row.attestation as Record<string, unknown>).max_ttl_seconds === "number"
    && Number.isFinite((row.attestation as Record<string, unknown>).max_ttl_seconds)
    && ((row.attestation as Record<string, unknown>).max_ttl_seconds as number) > 0
    && ((row.attestation as Record<string, unknown>).max_ttl_seconds as number) <= 60;
}
export function getLiveReadinessDecision(readiness: LiveReadiness): { ready: boolean; state: "READY" | "NO_GO"; missing: (keyof LiveReadiness)[] } {
  const missing = (Object.keys(readiness) as (keyof LiveReadiness)[]).filter(key => !readiness[key]);
  const ready = canActivatePublicBroadcast(readiness);
  return { ready, state: ready ? "READY" : "NO_GO", missing };
}
