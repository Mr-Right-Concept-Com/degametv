// DeGame's entry to the phone API generator (`npm run gen:api`, `npm run gen:api -- --check`).
//
// The skill-owned scripts/gen-api.ts loads the full vite.config.ts, whose Nitro environment has no module
// runner and whose plugins do not load under Bun. The contract only needs the route modules and the "@" alias,
// so this entry gives the same generator a plain Vite server with that alias and nothing else.
import path from "node:path";
import { createServer } from "vite";

import { ContractError, generateFromServer, versionProblems } from "./api-contract";

const check = process.argv.includes("--check");
const root = path.resolve(import.meta.dirname, "..");
process.env["LOVABLE_API_CONTRACT_CLI"] = "1";

const server = await createServer({
  root,
  configFile: false,
  appType: "custom",
  logLevel: "error",
  resolve: { alias: { "@": path.join(root, "src") } },
  server: { middlewareMode: true, hmr: false, watch: null },
});
let exitCode = 0;
try {
  for (const problem of versionProblems(root)) {
    console.error(`${problem}; the publish build refuses it`);
    exitCode = 1;
  }
  const result = await generateFromServer(server, { check });
  if (check && result.changed.length > 0) {
    console.error(`stale: ${result.changed.join(", ")}. Run npm run gen:api.`);
    exitCode = 1;
  } else if (result.changed.length > 0) {
    console.log(`wrote ${result.changed.join(", ")} (${result.operations} operations)`);
  } else {
    console.log(`up to date (${result.operations} operations)`);
  }
} catch (error) {
  console.error(error instanceof ContractError ? error.message : error);
  exitCode = 1;
} finally {
  await server.close();
}
process.exit(exitCode);
