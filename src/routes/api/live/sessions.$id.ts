import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { verifyConfiguredSfuHealth } from "@/lib/live/sfu-health.server";

const rpc = (client: unknown, name: string, args: Record<string, unknown>) =>
  (client as { rpc: (n: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }> }).rpc(name, args);

const I = z.object({
  id: z.uuid(),
  includeSfuHealth: z.string().optional().transform(value => value === "true").default(false),
});
const Health = z.object({
  verified: z.boolean(),
  reason: z.string().optional(),
  health: z.record(z.string(), z.unknown()).optional(),
});
const O = z.object({
  id: z.uuid(), room_id: z.uuid(), title: z.string(), session_mode: z.string(),
  lifecycle_state: z.string(), health_snapshot: z.record(z.string(), z.unknown()),
  creator_approved: z.boolean(), actor_role: z.string().nullable(),
  allowed_next_transitions: z.array(z.string()), sfu_health: Health,
});

export const Route = createFileRoute("/api/live/sessions/$id")({
  server: {
    handlers: apiHandlers(apiGet({
      name: "getLiveBroadcastSession", input: I, output: O,
      handler: async ({ input, supabase }) => {
        const { data, error } = await rpc(supabase, "live_get_broadcast_session", { p_session_id: input.id });
        if (error) throw error;
        const row = data as Record<string, unknown>;
        const sfu = input.includeSfuHealth
          ? await verifyConfiguredSfuHealth()
          : { verified: false as const, reason: "SFU health check not requested." };
        return O.parse({
          id: row.id, room_id: row.room_id, title: row.title, session_mode: row.session_mode,
          lifecycle_state: row.lifecycle_state, health_snapshot: (row.health_snapshot ?? {}) as Record<string, unknown>,
          creator_approved: row.creator_approved === true,
          actor_role: typeof row.actor_role === "string" ? row.actor_role : null,
          allowed_next_transitions: Array.isArray(row.allowed_next_transitions) ? row.allowed_next_transitions as string[] : [],
          sfu_health: { verified: sfu.verified, ...("reason" in sfu ? { reason: sfu.reason } : {}),
            ...("health" in sfu ? { health: sfu.health as Record<string, unknown> } : {}) },
        });
      },
    })),
  },
});
