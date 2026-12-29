import type { SupabaseClient } from "@supabase/supabase-js";
type NativeMediaEngineDatabase = SupabaseClient;

export type NativeMediaEngineReadiness = {
  enabled: boolean;
  readinessState: "not_ready" | "ready" | "degraded" | "disabled";
  configVersion: number;
  runtimeConfig: Record<string, unknown>;
};

/** Native is first-party; external providers remain optional service-provider adapters. */
export async function getNativeMediaEngineReadiness(db: NativeMediaEngineDatabase): Promise<NativeMediaEngineReadiness> {
  const { data, error } = await db.from("live_media_engine_config").select("enabled,readiness_state,config_version,runtime_config").eq("engine_key", "degame_native").maybeSingle();
  if (error || !data) return { enabled: false, readinessState: "not_ready", configVersion: 0, runtimeConfig: {} };
  return { enabled: data.enabled, readinessState: data.readiness_state as NativeMediaEngineReadiness["readinessState"], configVersion: data.config_version, runtimeConfig: (data.runtime_config ?? {}) as Record<string, unknown> };
}

export async function assertNativeMediaEngineReady(db: NativeMediaEngineDatabase): Promise<NativeMediaEngineReadiness> {
  const readiness = await getNativeMediaEngineReadiness(db);
  if (!readiness.enabled || readiness.readinessState !== "ready") throw new Error("DeGame Native media engine is not enabled and ready.");
  return readiness;
}


/** Reads the canonical runtime endpoint map from public.live_media_engine_config. */
export async function getNativeIngestRuntimeConfig(db: NativeMediaEngineDatabase) {
  const readiness = await getNativeMediaEngineReadiness(db);
  const runtime = readiness.runtimeConfig;
  const endpoints = runtime.endpoints && typeof runtime.endpoints === "object" ? runtime.endpoints as Record<string, unknown> : {};
  return {
    enabled: readiness.enabled,
    readiness_state: readiness.readinessState,
    endpoints: {
      signaling: typeof endpoints.signaling === "string" ? endpoints.signaling : undefined,
      whip: typeof endpoints.whip === "string" ? endpoints.whip : undefined,
      rtmp: typeof endpoints.rtmp === "string" ? endpoints.rtmp : undefined,
      rtmps: typeof endpoints.rtmps === "string" ? endpoints.rtmps : undefined,
    },
    token_ttl_seconds: typeof runtime.token_ttl_seconds === "number" ? runtime.token_ttl_seconds : undefined,
  };
}
