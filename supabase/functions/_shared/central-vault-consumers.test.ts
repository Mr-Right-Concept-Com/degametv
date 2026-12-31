import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const consumers = [
  "platform-ai",
  "live-stream-webhook",
  "media-provider-control",
  "email-admin-management",
  "authorize-live-playback",
  "ai-concierge",
  "dispatch-email",
] as const;

test("all workload consumers use the signed Central Vault assertion client", () => {
  for (const name of consumers) {
    const source = readFileSync(new URL(`../${name}/index.ts`, import.meta.url), "utf8");
    assert.match(source, /assertionKey\s*:/, `${name} must supply the HMAC assertion key`);
    assert.doesNotMatch(source, /\bserviceToken\s*:/, `${name} must not use the legacy bearer argument`);
    assert.match(source, /DEGAME_VAULT_RESOLVE_HMAC_KEY/, `${name} must prefer the dedicated HMAC key`);
  }
});

test("email and admin paths never send the legacy static vault bearer header", () => {
  for (const name of ["dispatch-email", "admin-provider-control"]) {
    const source = readFileSync(new URL(`../${name}/index.ts`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /x-degame-vault-service-token/i);
  }
});

test("email credential resolution never accepts a caller-selected API base", () => {
  const source = readFileSync(new URL("../dispatch-email/index.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /x-degame-api-base/);
  assert.match(source, /resolveCentralVaultSecret\(/);
});
