import {
  canStopLiveStream,
  requiresApprovedCreatorStudio,
  stopLiveProviderPayload,
} from "./media-provider-authorization.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("creator approval is required for creation but not owner-controlled stop actions", () => {
  assert(requiresApprovedCreatorStudio("create_upload"), "uploads require approved Studio access");
  assert(requiresApprovedCreatorStudio("create_live"), "live creation requires approved Studio access");
  assert(!requiresApprovedCreatorStudio("stop_live"), "stopping an existing stream is not creation");
});

Deno.test("only the stream owner or an authorized Studio broadcaster may stop a stream", () => {
  assert(canStopLiveStream("owner-1", "owner-1", null), "stream owner may stop their stream");
  assert(
    canStopLiveStream("broadcaster-1", "owner-1", {
      studioOwnerId: "owner-1",
      role: "BROADCASTER",
    }),
    "Studio broadcaster may stop an owner's stream",
  );
  assert(
    !canStopLiveStream("moderator-1", "owner-1", {
      studioOwnerId: "owner-1",
      role: "MODERATOR",
    }),
    "moderator without live-operation capability may not stop a stream",
  );
  assert(
    !canStopLiveStream("unrelated-1", "owner-1", {
      studioOwnerId: "different-owner",
      role: "BROADCASTER",
    }),
    "membership in another Studio grants no stop authority",
  );
});

Deno.test("provider stop payload is derived from the stored stream reference", () => {
  const payload = stopLiveProviderPayload({
    id: "stream-1",
    metadata: { provider_reference: "provider-stream-1" },
  });

  assert(payload.stream_id === "stream-1", "stop payload must preserve the canonical stream id");
  assert(
    payload.provider_reference === "provider-stream-1",
    "stop payload must use the stored provider reference",
  );
});
