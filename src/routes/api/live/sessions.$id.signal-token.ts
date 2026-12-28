import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiPost, apiHandlers } from "@/lib/api-route";
import { NativeSignalingTokenAdapter } from "@/server/live/native-media-adapters";

const rpc = (client: unknown, name: string, args: Record<string, unknown>) =>
  (client as {
    rpc: (functionName: string, parameters: Record<string, unknown>) =>
      Promise<{ data: unknown; error: unknown }>;
  }).rpc(name, args);

const Input = z.object({
  id: z.uuid(),
  role: z.enum(["publisher", "subscriber", "guest"]).default("publisher"),
  ttlSeconds: z.number().int().min(60).max(120).default(90),
});

const Output = z.object({
  token: z.string(),
  tokenType: z.literal("Bearer"),
  expiresAt: z.string(),
  roomId: z.uuid(),
  sessionId: z.uuid(),
  role: z.string(),
});

export const Route = createFileRoute("/api/live/sessions/$id/signal-token")({
  server: {
    handlers: apiHandlers(apiPost({
      name: "mintLiveSignalingToken",
      input: Input,
      output: Output,
      handler: async ({ input, supabase, userId }) => {
        const privateKeyPem = process.env.DEGAME_SIGNALING_PRIVATE_KEY?.replace(/\\n/g, "\n");
        if (!privateKeyPem?.includes("BEGIN PRIVATE KEY")) {
          throw new Error("DeGame Native signaling private key is not configured.");
        }

        // Supabase Auth context is the caller. This RPC checks the authoritative
        // session lifecycle, Studio role, and ticket entitlement before minting.
        const authorization = await rpc(supabase, "live_authorize_signaling", {
          p_session_id: input.id,
          p_participant_role: input.role,
        });
        if (authorization.error) throw authorization.error;
        if (!authorization.data || typeof authorization.data !== "object") {
          throw new Error("Live signaling authorization returned an invalid session.");
        }
        const authorizedSession = authorization.data as Record<string, unknown>;
        const roomId = String(authorizedSession.room_id ?? "");
        if (authorizedSession.session_id !== input.id || !z.uuid().safeParse(roomId).success) {
          throw new Error("Live signaling authorization returned a mismatched room/session.");
        }

        const signer = new NativeSignalingTokenAdapter(
          privateKeyPem,
          async (grant) =>
            grant.subjectId === userId &&
            grant.sessionId === input.id &&
            grant.roomId === roomId &&
            grant.role === input.role,
          async (grant) => {
            const audit = await rpc(supabase, "live_audit_signaling_token", {
              p_session_id: grant.sessionId,
              p_subject_id: grant.subjectId,
              p_role: grant.role,
              p_room_id: grant.roomId,
              p_jti: grant.jti,
              p_expires: grant.expiresAt,
            });
            if (audit.error) throw audit.error;
          },
        );

        const signed = await signer.issue({
          subjectId: userId,
          role: input.role,
          roomId,
          sessionId: input.id,
          ttlSeconds: input.ttlSeconds,
        });

        return Output.parse({
          token: signed.token,
          tokenType: "Bearer",
          expiresAt: signed.expiresAt,
          roomId,
          sessionId: input.id,
          role: input.role,
        });
      },
    })),
  },
});
