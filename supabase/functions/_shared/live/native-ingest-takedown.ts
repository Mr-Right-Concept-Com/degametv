import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import type { Database } from "../database.types.ts";
import { runDurableTakedown, type TakedownRunners } from "./durable-takedown.ts";

/** Bind stream-key revocation to the existing durable, idempotent takedown workflow. */
export function createDurableIngestTakedown(db: SupabaseClient<Database>, runners: TakedownRunners) {
  return async (input: { sessionId: string; reason: string; actorId: string }) => runDurableTakedown(db, {
    idempotencyKey: `ingest-key-revoked:${input.sessionId}`,
    sessionId: input.sessionId,
    creatorId: input.actorId,
    triggerSource: "system",
    reason: input.reason,
    runners,
  });
}
