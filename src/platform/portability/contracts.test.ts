import assert from "node:assert/strict";
import test from "node:test";
import { buildCanonicalUrl, isManagedHostname, normalizeHostname } from "./contracts";

test("normalizes hostnames without assuming a product domain", () => {
  assert.equal(normalizeHostname("  WWW.Example.ORG. "), "www.example.org");
});

test("rejects malformed hostnames", () => {
  assert.throws(() => normalizeHostname("https://example.org"), /Invalid hostname/);
});

test("only recognizes roots supplied by the domain registry", () => {
  assert.equal(isManagedHostname("store.example.org", ["example.org"]), true);
  assert.equal(isManagedHostname("example.net", ["example.org"]), false);
  assert.equal(isManagedHostname("degametv.com", []), false);
});

test("builds canonical URLs from runtime configuration", () => {
  assert.equal(buildCanonicalUrl("example.org", "watch/live"), "https://example.org/watch/live");
});
