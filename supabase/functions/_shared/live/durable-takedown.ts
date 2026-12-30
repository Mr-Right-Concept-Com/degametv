import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import type { Database } from "../database.types.ts";
/** Durable, idempotent takedown runner. Callbacks must be server-side and idempotent. */
export const TAKEDOWN_STEP_NAMES = [
  "closeRoom", "revokeIngest", "stopRelays", "revokePlayback", "realtimeBroadcast", "auditLog",
] as const;
export type TakedownStepName = typeof TAKEDOWN_STEP_NAMES[number];
export type TakedownStepRunner = (input: { id: string; sessionId: string | null; creatorId: string | null; reason: string }) => Promise<void>;
export type TakedownRunners = Record<TakedownStepName, TakedownStepRunner>;
type Db = SupabaseClient<Database>;

/** Inserts once by idempotency key, then retries only steps not durably marked completed. */
export async function runDurableTakedown(db: Db, input: {
  idempotencyKey: string; sessionId?: string | null; creatorId?: string | null;
  triggerSource: "creator_disabled" | "session_takedown" | "moderation" | "system";
  reason: string; runners: TakedownRunners;
}): Promise<{ id: string; state: "completed" | "partial"; failures: string[] }> {
  const initial = Object.fromEntries(TAKEDOWN_STEP_NAMES.map((step) => [step, { state: "pending" }]));
  const { data: inserted, error: insertError } = await db.from("live_emergency_takedowns").upsert({
    idempotency_key: input.idempotencyKey, session_id: input.sessionId ?? null,
    creator_id: input.creatorId ?? null, trigger_source: input.triggerSource,
    reason: input.reason, state: "pending", step_results: initial,
  }, { onConflict: "idempotency_key", ignoreDuplicates: true }).select("id,idempotency_key,session_id,creator_id,reason,step_results").maybeSingle();
  if (insertError) throw new Error(`Unable to reserve durable takedown: ${insertError.message}`);
  let row = inserted;
  if (!row) {
    const existing = await db.from("live_emergency_takedowns").select("id,idempotency_key,session_id,creator_id,reason,step_results").eq("idempotency_key", input.idempotencyKey).single();
    if (existing.error || !existing.data) throw new Error("Unable to load existing durable takedown.");
    row = existing.data;
    if (row.session_id !== (input.sessionId ?? null) || row.creator_id !== (input.creatorId ?? null) || row.reason !== input.reason) throw new Error("Takedown idempotency key is already bound to a different target or reason.");
  }
  type TakedownStepResult = { state?: string; [key: string]: unknown };
  const results = (row.step_results ?? {}) as Record<string, TakedownStepResult>;
  const stepResults = results as unknown as Database["public"]["Tables"]["live_emergency_takedowns"]["Row"]["step_results"];
  const failures: string[] = [];
  const attemptRead = await db.from("live_emergency_takedowns").select("attempts").eq("id", row.id).single();
  if (attemptRead.error || !attemptRead.data) throw new Error("Unable to read durable takedown attempt count.");
  const startUpdate = await db.from("live_emergency_takedowns").update({ state: "running", attempts: attemptRead.data.attempts + 1, updated_at: new Date().toISOString() }).eq("id", row.id);
  if (startUpdate.error) throw new Error("Unable to mark durable takedown as running.");
  for (const step of TAKEDOWN_STEP_NAMES) {
    if (results[step]?.state === "completed") continue;
    try {
      await input.runners[step]({ id: row.id, sessionId: row.session_id, creatorId: row.creator_id, reason: row.reason });
      results[step] = { state: "completed", completedAt: new Date().toISOString() };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown takedown step failure";
      results[step] = { state: "failed", error: message, failedAt: new Date().toISOString() };
      failures.push(`${step}: ${message}`);
    }
    const update = await db.from("live_emergency_takedowns").update({ step_results: stepResults, updated_at: new Date().toISOString(), last_error: failures.at(-1) ?? null }).eq("id", row.id);
    if (update.error) { failures.push(`${step}: failed to persist step result; later steps were not attempted`); break; }
  }
  const complete = TAKEDOWN_STEP_NAMES.every((step) => results[step]?.state === "completed");
  const finalState = complete ? "completed" : "partial";
  const finalUpdate = await db.from("live_emergency_takedowns").update({ state: finalState, step_results: stepResults, last_error: failures.join("; ") || null, completed_at: complete ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("id", row.id);
  if (finalUpdate.error) throw new Error("Unable to finalize durable takedown state.");
  return { id: row.id, state: finalState, failures };
}
