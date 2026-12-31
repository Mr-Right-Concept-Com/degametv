import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getLiveReadinessDecision, isVerifiedSfuHealth } from "./readiness";
import type { LiveReadiness } from "./signaling";

const health = {
  ok: true,
  ready: true,
  service: "native-sfu",
  node_id: "node-1",
  attestation: {
    algorithm: "HMAC-SHA256",
    endpoint_configured: true,
    claim_contract: ["node_id", "room_id", "session_id", "iat", "exp", "nonce"],
    max_ttl_seconds: 60,
  },
};

describe("isVerifiedSfuHealth", () => {
  it("accepts a complete signed-health contract", () => assert.equal(isVerifiedSfuHealth(health), true));
  it("fails closed for missing health, service, or node identity", () => {
    assert.equal(isVerifiedSfuHealth(null), false);
    assert.equal(isVerifiedSfuHealth({ ...health, service: "  " }), false);
    assert.equal(isVerifiedSfuHealth({ ...health, node_id: "  " }), false);
  });
  it("requires every attested claim", () => {
    assert.equal(isVerifiedSfuHealth({ ...health, attestation: { ...health.attestation, claim_contract: ["node_id"] } }), false);
  });
  it("requires a finite TTL within the supported range", () => {
    for (const max_ttl_seconds of [0, -1, 61, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.equal(isVerifiedSfuHealth({ ...health, attestation: { ...health.attestation, max_ttl_seconds } }), false);
    }
  });
  it("rejects an unconfigured endpoint or wrong signature algorithm", () => {
    assert.equal(isVerifiedSfuHealth({ ...health, attestation: { ...health.attestation, endpoint_configured: false } }), false);
    assert.equal(isVerifiedSfuHealth({ ...health, attestation: { ...health.attestation, algorithm: "none" } }), false);
  });
});

describe("getLiveReadinessDecision", () => {
  const ready: LiveReadiness = { signalingReady: true, peerReady: true, mediaReady: true, sfuHealthVerified: true };
  it("returns READY only when every independent gate is true", () => {
    assert.deepEqual(getLiveReadinessDecision(ready), { ready: true, state: "READY", missing: [] });
  });
  it("reports every missing gate and remains NO_GO", () => {
    assert.deepEqual(getLiveReadinessDecision({ ...ready, peerReady: false, mediaReady: false }), {
      ready: false, state: "NO_GO", missing: ["peerReady", "mediaReady"],
    });
  });
});
