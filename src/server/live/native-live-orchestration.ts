import type {
  LiveRoomId,
  LiveSessionDescriptor,
  LiveSessionId,
  SfuControlPort,
} from "../../lib/live/ports.js";

export type NativeRoomAttestation = {
  claims: Record<string, unknown>;
  signature: string;
};

export interface NativeLiveProvisioningDependencies {
  createSession(): Promise<LiveSessionDescriptor>;
  createRoom(input: {
    session: LiveSessionDescriptor;
    maxPublishers: number;
    privateRoom: true;
  }): Promise<{ roomId: LiveRoomId }>;
  attestRoom(input: {
    roomId: LiveRoomId;
    sessionId: LiveSessionId;
  }): Promise<NativeRoomAttestation>;
  submitAttestation(attestation: NativeRoomAttestation): Promise<void>;
  markReady(input: {
    sessionId: LiveSessionId;
    roomId: LiveRoomId;
  }): Promise<void>;
  closeRoom(input: { roomId: LiveRoomId; reason: "moderation" }): Promise<void>;
}

/**
 * Private-only provisioning sequence. The caller must enforce its feature/readiness gate
 * and persist the session before this function is called. The public create_live guard stays
 * in place until this sequence has passed private runtime acceptance and founder sign-off.
 */
export async function provisionNativePrivateSession(
  dependencies: NativeLiveProvisioningDependencies,
  maxPublishers = 1,
): Promise<{ session: LiveSessionDescriptor; roomId: LiveRoomId }> {
  if (
    !Number.isInteger(maxPublishers) ||
    maxPublishers < 1 ||
    maxPublishers > 32
  ) {
    throw new Error(
      "Native room publisher capacity is outside the allowed range.",
    );
  }

  const session = await dependencies.createSession();
  if (!session.privateTest)
    throw new Error("Native private provisioning refuses a public session.");

  let roomId: LiveRoomId | undefined;
  try {
    const room = await dependencies.createRoom({
      session,
      maxPublishers,
      privateRoom: true,
    });
    roomId = room.roomId;
    if (roomId !== session.roomId)
      throw new Error(
        "Native room identity does not match the canonical session.",
      );

    const attestation = await dependencies.attestRoom({
      roomId,
      sessionId: session.sessionId,
    });
    await dependencies.submitAttestation(attestation);
    await dependencies.markReady({ sessionId: session.sessionId, roomId });
    return { session, roomId };
  } catch (error) {
    if (roomId) {
      try {
        await dependencies.closeRoom({ roomId, reason: "moderation" });
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          "Native provisioning failed and room cleanup also failed.",
        );
      }
    }
    throw error;
  }
}

export interface EmergencyTakedownInput {
  sessionId: LiveSessionId;
  roomId: LiveRoomId;
  reason:
    "creator_ended" | "session_expired" | "entitlement_revoked" | "moderation";
  eventId: string;
}

export interface EmergencyTakedownDependencies {
  sfu: Pick<SfuControlPort, "closeRoom">;
  revokeIngest(input: {
    sessionId: LiveSessionId;
    reason: EmergencyTakedownInput["reason"];
  }): Promise<void>;
  stopRelays(input: { sessionId: LiveSessionId }): Promise<void>;
  revokePlayback(input: { sessionId: LiveSessionId }): Promise<void>;
  broadcast(input: {
    sessionId: LiveSessionId;
    eventId: string;
    reason: EmergencyTakedownInput["reason"];
  }): Promise<void>;
  audit(input: {
    sessionId: LiveSessionId;
    eventId: string;
    reason: EmergencyTakedownInput["reason"];
    completed: string[];
    failures: Array<{ step: string; message: string }>;
  }): Promise<void>;
}

const TAKEDOWN_STEPS = [
  "close_room",
  "revoke_ingest",
  "stop_relays",
  "revoke_playback",
  "realtime_broadcast",
] as const;

/**
 * Runs every containment action even if an earlier action fails, then writes an audit record.
 * All dependencies must be idempotent on eventId/sessionId; the durable deduplication key belongs
 * in the existing canonical control-plane store, not this process-local helper.
 */
export async function executeEmergencyTakedown(
  input: EmergencyTakedownInput,
  dependencies: EmergencyTakedownDependencies,
): Promise<{
  completed: string[];
  failures: Array<{ step: string; message: string }>;
}> {
  const completed: string[] = [];
  const failures: Array<{ step: string; message: string }> = [];
  const run = async (step: string, action: () => Promise<void>) => {
    try {
      await action();
      completed.push(step);
    } catch (error) {
      failures.push({
        step,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  };

  await run(TAKEDOWN_STEPS[0], () =>
    dependencies.sfu.closeRoom({ roomId: input.roomId, reason: input.reason }),
  );
  await run(TAKEDOWN_STEPS[1], () =>
    dependencies.revokeIngest({
      sessionId: input.sessionId,
      reason: input.reason,
    }),
  );
  await run(TAKEDOWN_STEPS[2], () =>
    dependencies.stopRelays({ sessionId: input.sessionId }),
  );
  await run(TAKEDOWN_STEPS[3], () =>
    dependencies.revokePlayback({ sessionId: input.sessionId }),
  );
  await run(TAKEDOWN_STEPS[4], () =>
    dependencies.broadcast({
      sessionId: input.sessionId,
      eventId: input.eventId,
      reason: input.reason,
    }),
  );
  await run("audit_log", () =>
    dependencies.audit({
      sessionId: input.sessionId,
      eventId: input.eventId,
      reason: input.reason,
      completed: [...completed],
      failures: [...failures],
    }),
  );

  return { completed, failures };
}
