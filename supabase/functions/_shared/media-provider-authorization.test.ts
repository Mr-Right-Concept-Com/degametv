import {
  canStopLiveStream,
  requiresApprovedCreatorStudio,
  stopLiveProviderPayload,
} from "./media-provider-authorization.ts";

function expect(actual: boolean, expected: boolean, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, received ${actual}`);
}

Deno.test("stop_live does not require permission to create new media", () => {
  expect(requiresApprovedCreatorStudio("create_upload"), true, "upload gate");
  expect(requiresApprovedCreatorStudio("create_live"), true, "live creation gate");
  expect(requiresApprovedCreatorStudio("stop_live"), false, "stop must remain available");
});

Deno.test("stream owner can stop their own stream after start permission is revoked", () => {
  expect(canStopLiveStream("owner-1", "owner-1", null), true, "stream owner");
});

Deno.test("non-owner without a scoped live-operator membership is denied", () => {
  expect(canStopLiveStream("other-1", "owner-1", null), false, "unrelated user");
  expect(canStopLiveStream("other-1", "owner-1", { studioOwnerId: "different-owner", role: "BROADCASTER" }), false, "foreign studio");
});

Deno.test("only scoped Studio roles with operate_live can stop another owner's stream", () => {
  expect(canStopLiveStream("operator-1", "owner-1", { studioOwnerId: "owner-1", role: "BROADCASTER" }), true, "scoped broadcaster");
  expect(canStopLiveStream("operator-1", "owner-1", { studioOwnerId: "owner-1", role: "ADMIN" }), true, "scoped admin");
  expect(canStopLiveStream("operator-1", "owner-1", { studioOwnerId: "owner-1", role: "PRODUCER" }), false, "producer lacks operate_live");
  expect(canStopLiveStream("operator-1", "owner-1", { studioOwnerId: "owner-1", role: "MODERATOR" }), false, "moderator lacks operate_live");
});

Deno.test("provider stop payload is bound to the selected stream and its provider session", () => {
  const payload = stopLiveProviderPayload({
    id: "stream-1",
    metadata: { provider_reference: "provider-session-1" },
  });
  if (payload.stream_id !== "stream-1" || payload.provider_reference !== "provider-session-1") {
    throw new Error("stop payload was not bound to the selected provider session");
  }
});
