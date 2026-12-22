import { describe, expect, it } from "vitest";
import { buildCanonicalUrl, isManagedHostname, normalizeHostname } from "./contracts";

describe("portable domain primitives", () => {
  it("normalizes hostnames without assuming a product domain", () => {
    expect(normalizeHostname("  WWW.Example.ORG. ")).toBe("www.example.org");
  });
  it("rejects malformed hostnames", () => {
    expect(() => normalizeHostname("https://example.org")).toThrow("Invalid hostname");
  });
  it("only recognizes roots supplied by the domain registry", () => {
    expect(isManagedHostname("store.example.org", ["example.org"])).toBe(true);
    expect(isManagedHostname("example.net", ["example.org"])).toBe(false);
    expect(isManagedHostname("degametv.com", [])).toBe(false);
  });
  it("builds canonical URLs from runtime configuration", () => {
    expect(buildCanonicalUrl("example.org", "watch/live")).toBe("https://example.org/watch/live");
  });
});
