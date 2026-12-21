import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("stop_live resolves request stream ID or screening fallback before reading a stream", async () => {
  const source = await readFile(new URL("../media-provider-control/index.ts", import.meta.url), "utf8");
  assert.match(source, /eq\("id",p\.streamId\)/);
  assert.match(source, /eq\("screening_id",p\.screeningId!\)/);
  assert.doesNotMatch(source, /eq\("id",stream\.id\).*maybeSingle\(\)/);
  assert.equal((source.match(/eq\("creator_id",user\.id\)/g) || []).length >= 2, true);
});

test("new live creation fails closed before provider configuration or network access", async () => {
  const source = await readFile(new URL("../media-provider-control/index.ts", import.meta.url), "utf8");
  const guard = source.indexOf('if(p.action==="create_live")return json({error:"The first-party DeGame Live media plane is not yet deployed.');
  assert.ok(guard >= 0, "first-party media-plane guard must be present");
  assert.ok(guard < source.indexOf("get_service_provider_runtime_config"), "must fail closed before reading provider secrets");
  assert.ok(guard < source.indexOf("fetch("), "must fail closed before provider network requests");
});
