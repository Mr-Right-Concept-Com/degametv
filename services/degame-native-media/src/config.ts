import { createPublicKey } from "node:crypto";

export interface NativeMediaConfig {
  nodeId: string;
  host: string;
  port: number;
  controlSecret: string;
  attestationSecret: string;
  signalingPublicKey: string;
  iceServers: unknown[];
  signalingRateLimit?: {
    capacity: number;
    refillPerSecond: number;
  };
  maxPendingSignalMessages?: number;
}

const NODE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/;
const forbiddenSecretNames = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_KEY",
  "DEGAME_SIGNALING_PRIVATE_KEY",
  "DEGAME_TURN_SHARED_SECRET",
];

export function loadNativeMediaConfig(env: NodeJS.ProcessEnv = process.env): NativeMediaConfig {
  const injected = forbiddenSecretNames.filter((name) => Boolean(env[name]));
  if (injected.length) {
    throw new Error("Media node must not receive privileged control-plane credentials: " + injected.join(", "));
  }

  const nodeId = env.DEGAME_SFU_NODE_ID ?? "";
  const controlSecret = env.DEGAME_MEDIA_CONTROL_SECRET ?? "";
  const attestationSecret = env.DEGAME_SFU_ATTESTATION_SECRET ?? "";
  const signalingPublicKey = (env.DEGAME_SIGNALING_PUBLIC_KEY ?? "").replace(/\\n/g, "\n");
  const port = Number(env.DEGAME_MEDIA_PORT ?? 7888);
  const signalingRateLimit = {
    capacity: Number(env.DEGAME_SIGNALING_RATE_LIMIT_CAPACITY ?? 60),
    refillPerSecond: Number(env.DEGAME_SIGNALING_RATE_LIMIT_REFILL_PER_SECOND ?? 12),
  };
  const maxPendingSignalMessages = Number(env.DEGAME_SIGNALING_MAX_PENDING_MESSAGES ?? 128);
  if (!Number.isInteger(signalingRateLimit.capacity) || signalingRateLimit.capacity < 1 || signalingRateLimit.capacity > 10_000) {
    throw new Error("DEGAME_SIGNALING_RATE_LIMIT_CAPACITY must be an integer between 1 and 10000.");
  }
  if (!Number.isFinite(signalingRateLimit.refillPerSecond) || signalingRateLimit.refillPerSecond <= 0 || signalingRateLimit.refillPerSecond > 1_000) {
    throw new Error("DEGAME_SIGNALING_RATE_LIMIT_REFILL_PER_SECOND must be greater than 0 and at most 1000.");
  }
  if (!Number.isInteger(maxPendingSignalMessages) || maxPendingSignalMessages < 1 || maxPendingSignalMessages > 10_000) {
    throw new Error("DEGAME_SIGNALING_MAX_PENDING_MESSAGES must be an integer between 1 and 10000.");
  }
  if (!NODE_ID.test(nodeId)) throw new Error("DEGAME_SFU_NODE_ID is required and must be a valid node identifier.");
  if (controlSecret.length < 32) throw new Error("DEGAME_MEDIA_CONTROL_SECRET must be at least 32 characters.");
  if (attestationSecret.length < 32) throw new Error("DEGAME_SFU_ATTESTATION_SECRET must be at least 32 characters.");
  if (!signalingPublicKey.includes("BEGIN PUBLIC KEY")) throw new Error("DEGAME_SIGNALING_PUBLIC_KEY must be a PEM public key.");
  createPublicKey(signalingPublicKey);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("DEGAME_MEDIA_PORT must be a valid TCP port.");

  let iceServers: unknown[] = [];
  if (env.DEGAME_TURN_ICE_SERVERS) {
    const parsed = JSON.parse(env.DEGAME_TURN_ICE_SERVERS);
    if (!Array.isArray(parsed)) throw new Error("DEGAME_TURN_ICE_SERVERS must be a JSON array.");
    iceServers = parsed;
  }

  return {
    nodeId,
    host: env.DEGAME_MEDIA_HOST ?? "0.0.0.0",
    port,
    controlSecret,
    attestationSecret,
    signalingPublicKey,
    iceServers,
    signalingRateLimit,
    maxPendingSignalMessages,
  };
}
