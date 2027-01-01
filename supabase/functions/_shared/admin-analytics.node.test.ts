import { test as nodeTest } from "node:test";

(globalThis as unknown as { Deno: { test: typeof nodeTest } }).Deno = { test: nodeTest };
await import("./admin-analytics.deno.ts");
