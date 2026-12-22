import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createServiceClient } from "../_shared/supabase.ts";
import { createSfuAttestationHandler } from "../_shared/live-sfu-attestation.ts";

type AttestationDb = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: unknown }>;
      };
    };
  };
  rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
};

const url = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const secret = Deno.env.get("DEGAME_SFU_ATTESTATION_SECRET") ?? "";

if (import.meta.main) {
  if (!url || !serviceRoleKey || secret.length < 32) {
    console.error("Live SFU attestation control plane is not configured.");
    Deno.exit(1);
  }

  const database = createServiceClient(url, serviceRoleKey) as unknown as AttestationDb;
  const handler = createSfuAttestationHandler({
    secret,
    loadSessionRoom: async (sessionId) => {
      const { data, error } = await database
        .from("live_broadcast_sessions")
        .select("room_id")
        .eq("id", sessionId)
        .maybeSingle();
      if (error || !data || typeof data.room_id !== "string") return null;
      return data.room_id;
    },
    attest: async (claims) => {
      const { data, error } = await database.rpc("live_attest_sfu_ready", {
        p_session_id: claims.session_id,
        p_room_id: claims.room_id,
        p_node_id: claims.node_id,
        p_nonce: claims.nonce,
        p_expires: new Date(claims.exp * 1000).toISOString(),
      });
      if (error) throw new Error(error.message);
      return data;
    },
  });

  serve(handler);
}
