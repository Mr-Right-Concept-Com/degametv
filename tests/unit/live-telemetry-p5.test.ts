import test from "node:test";
import assert from "node:assert/strict";
import { summarizePeerStats } from "../../src/lib/live/telemetry";
import { isVerifiedSfuHealth } from "../../src/lib/live/readiness";
import { verifyConfiguredSfuHealth } from "../../src/lib/live/sfu-health.server";
import { readFileSync } from "node:fs";
test("WebRTC telemetry derives bitrate, RTT, jitter, and packet loss from stats", () => {
  const stats = new Map<string, RTCStats>([
    ["out", { type: "outbound-rtp", bytesSent: 1000 } as RTCStats],
    ["in", { type: "inbound-rtp", packetsLost: 2, packetsReceived: 98, jitter: 0.012 } as RTCStats],
    ["pair", { type: "candidate-pair", state: "succeeded", currentRoundTripTime: 0.045 } as RTCStats],
  ]) as unknown as RTCStatsReport;
  assert.deepEqual(summarizePeerStats(stats, { bytesSent: 0, sampledAt: 1000 }, 2000), { bitrateBps: 8000, rttMs: 45, jitterMs: 12, packetLoss: 0.02 });
});
test("SFU readiness rejects offline, malformed, or unidentified nodes", () => {
  assert.equal(isVerifiedSfuHealth({ ok: true, ready: false, service: "sfu", node_id: "node" }), false);
  assert.equal(isVerifiedSfuHealth({ ok: true, ready: true, service: "sfu", node_id: "" }), false);
  assert.equal(isVerifiedSfuHealth({ ok: true, ready: true, service: "sfu", node_id: "node", attestation: { algorithm: "HMAC-SHA256", endpoint_configured: true, claim_contract: ["node_id","room_id","session_id","iat","exp","nonce"], max_ttl_seconds: 60 } }), true);
});

test("server SFU adapter verifies authenticated /healthz and attestation contract", async () => {
  const previousUrl = process.env.DEGAME_LIVE_SFU_HEALTH_URL;
  const previousToken = process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN;
  process.env.DEGAME_LIVE_SFU_HEALTH_URL = "https://sfu.example.invalid/control";
  process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN = "health-secret";
  let requestedUrl = "";
  let authorization = "";
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    requestedUrl = String(input);
    authorization = new Headers(init?.headers).get("authorization") ?? "";
    return new Response(JSON.stringify({
      ok: true, ready: true, service: "degame-sfu", node_id: "node-1",
      attestation: { algorithm: "HMAC-SHA256", endpoint_configured: true,
        claim_contract: ["node_id","room_id","session_id","iat","exp","nonce"], max_ttl_seconds: 60 },
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  try {
    const result = await verifyConfiguredSfuHealth(fetcher);
    assert.equal(result.verified, true);
    assert.equal(requestedUrl, "https://sfu.example.invalid/healthz");
    assert.equal(authorization, "Bearer health-secret");
  } finally {
    if (previousUrl === undefined) delete process.env.DEGAME_LIVE_SFU_HEALTH_URL; else process.env.DEGAME_LIVE_SFU_HEALTH_URL = previousUrl;
    if (previousToken === undefined) delete process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN; else process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN = previousToken;
  }
});

test("server SFU adapter fails closed when health or attestation is incomplete", async () => {
  const previousUrl = process.env.DEGAME_LIVE_SFU_HEALTH_URL;
  const previousToken = process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN;
  process.env.DEGAME_LIVE_SFU_HEALTH_URL = "https://sfu.example.invalid";
  process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN = "health-secret";
  try {
    const fetcher = (async () => new Response(JSON.stringify({ ok: true, ready: true, service: "degame-sfu", node_id: "node-1" }), { status: 200 })) as typeof fetch;
    const result = await verifyConfiguredSfuHealth(fetcher);
    assert.equal(result.verified, false);
  } finally {
    if (previousUrl === undefined) delete process.env.DEGAME_LIVE_SFU_HEALTH_URL; else process.env.DEGAME_LIVE_SFU_HEALTH_URL = previousUrl;
    if (previousToken === undefined) delete process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN; else process.env.DEGAME_LIVE_SFU_HEALTH_TOKEN = previousToken;
  }
});

test("Studio wires peer telemetry to the authenticated health API and keeps public LIVE blocked", () => {
  const workspace = readFileSync("src/components/studio/LiveSessionWorkspace.tsx", "utf8");
  const studio = readFileSync("src/pages/studio/StudioLive.tsx", "utf8");
  const telemetryRoute = readFileSync("src/routes/api/live/sessions.$id.health.ts", "utf8");
  const sessionRoute = readFileSync("src/routes/api/live/sessions.$id.ts", "utf8");
  assert.ok(workspace.includes("reportLiveTelemetry"));
  assert.ok(workspace.includes("window.setInterval"));
  assert.ok(telemetryRoute.includes("live_record_broadcast_health"));
  assert.ok(sessionRoute.includes("verifyConfiguredSfuHealth"));
  assert.ok(studio.includes("First-party broadcast engine not deployed"));
  assert.ok(workspace.includes("Public LIVE: NO-GO"));
});
