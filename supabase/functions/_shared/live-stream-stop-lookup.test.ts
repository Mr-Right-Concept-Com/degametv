import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { buildStopLiveStreamLookup } from "./live-stream-stop-lookup.ts";

test("stop_live resolves the requested stream ID before reading the stream record", async () => {
  const source = await readFile(new URL("../media-provider-control/index.ts", import.meta.url), "utf8");
  assert.match(source, /eq\("id",lookup\.id\)/);
  assert.match(source, /eq\("screening_id",lookup\.screeningId\)/);
  assert.match(source, /eq\("creator_id",lookup\.creatorId\)/);
});

test("stop_live keeps the verified creator identity in both lookup paths", () => {
  assert.deepEqual(buildStopLiveStreamLookup({ streamId: "stream-1" }, "creator-1"), {
    by: "stream", id: "stream-1", creatorId: "creator-1",
  });
  assert.deepEqual(buildStopLiveStreamLookup({ screeningId: "screening-1" }, "creator-1"), {
    by: "screening", screeningId: "screening-1", creatorId: "creator-1",
  });
});

test("stop_live rejects ambiguous selectors and missing creator identity", () => {
  assert.throws(() => buildStopLiveStreamLookup({} as never, "creator-1"));
  assert.throws(() => buildStopLiveStreamLookup({ streamId: "s", screeningId: "e" } as never, "creator-1"));
  assert.throws(() => buildStopLiveStreamLookup({ streamId: "s" }, ""));
});
