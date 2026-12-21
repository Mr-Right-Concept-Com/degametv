import { hasStudioCapability, type StudioTeamRole } from "./creator-team-permissions.ts";

export type MediaOperation = "create_upload" | "create_live" | "stop_live";
export interface LiveStopMembership { studioOwnerId: string; role: StudioTeamRole; }

/** Stopping an owned broadcast is a safety operation, not a new creator capability. */
export function requiresApprovedCreatorStudio(action: MediaOperation): boolean {
  return action !== "stop_live";
}

/** A non-owner needs operate_live on the Studio belonging to this stream's owner. */
export function canStopLiveStream(userId: string, streamOwnerId: string, membership: LiveStopMembership | null): boolean {
  if (userId === streamOwnerId) return true;
  if (!membership || membership.studioOwnerId !== streamOwnerId) return false;
  return hasStudioCapability({ isAccountOwner: false, role: membership.role }, "operate_live");
}

/** Bind provider termination to the selected stream's persisted provider session. */
export function stopLiveProviderPayload(stream: { id: string; metadata: Record<string, unknown> | null }): { stream_id: string; provider_reference: unknown } {
  return { stream_id: stream.id, provider_reference: stream.metadata?.provider_reference ?? null };
}
