/** Pure, testable selector for creator-owned live stream termination. */
export type StopLiveStreamInput =
  | { streamId: string; screeningId?: never }
  | { screeningId: string; streamId?: never };

export type StopLiveStreamLookup =
  | { by: "stream"; id: string; creatorId: string }
  | { by: "screening"; screeningId: string; creatorId: string };

export function buildStopLiveStreamLookup(
  input: StopLiveStreamInput,
  creatorId: string,
): StopLiveStreamLookup {
  if (!creatorId) throw new Error("A verified creator ID is required.");
  const hasStream = typeof input.streamId === "string" && input.streamId.length > 0;
  const hasScreening = typeof input.screeningId === "string" && input.screeningId.length > 0;
  if (hasStream === hasScreening) throw new Error("Provide exactly one streamId or screeningId.");
  if (hasStream) return { by: "stream", id: input.streamId!, creatorId };
  return { by: "screening", screeningId: input.screeningId!, creatorId };
}
