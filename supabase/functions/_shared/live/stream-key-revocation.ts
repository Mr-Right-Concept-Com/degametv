/** Server-only, idempotent revocation of active ingest keys during a durable takedown. */
type DatabaseError = { message: string };
type DatabaseResult = { data: unknown; error: DatabaseError | null };
type Query = PromiseLike<DatabaseResult> & {
  select(columns: string): Query;
  eq(column: string, value: string): Query;
  in(column: string, values: string[]): Query;
  update(values: { revoked_at: string }): Query;
  is(column: string, value: null): Query;
};

export interface IngestRevocationDatabase {
  from(table: "live_broadcast_sessions" | "live_ingest_stream_keys"): Query;
}

export type IngestRevocationTarget = {
  sessionId: string | null;
  creatorId: string | null;
};

/**
 * Revokes all still-active keys for one session, or all sessions owned by a creator.
 * Repeated durable-takedown attempts are safe because only rows with revoked_at IS NULL
 * are updated. A missing target or database error fails the durable step closed.
 */
export function createIngestRevocationRunner(
  db: IngestRevocationDatabase,
  now: () => Date = () => new Date(),
) {
  return async ({ sessionId, creatorId }: IngestRevocationTarget): Promise<void> => {
    if (!sessionId && !creatorId) {
      throw new Error("Ingest revocation requires a session or creator target.");
    }

    let sessionIds = sessionId ? [sessionId] : [];
    if (!sessionId && creatorId) {
      const { data, error } = await db
        .from("live_broadcast_sessions")
        .select("id")
        .eq("creator_id", creatorId);
      if (error) throw new Error(`Unable to list creator live sessions for ingest revocation: ${error.message}`);
      sessionIds = Array.isArray(data)
        ? data.flatMap((row) => {
          if (typeof row !== "object" || row === null) return [];
          const id = (row as Record<string, unknown>).id;
          return typeof id === "string" && id.length > 0 ? [id] : [];
        })
        : [];
    }

    if (sessionIds.length === 0) return;

    const timestamp = now().toISOString();
    let update = db.from("live_ingest_stream_keys").update({ revoked_at: timestamp });
    update = sessionId
      ? update.eq("session_id", sessionId)
      : update.in("session_id", sessionIds);
    const { error } = await update.is("revoked_at", null);
    if (error) throw new Error(`Unable to revoke active live ingest keys: ${error.message}`);
  };
}
