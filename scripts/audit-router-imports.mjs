import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const root = process.cwd();
const sourceRoot = join(root, "src");
const extensions = new Set([".ts", ".tsx", ".js", ".jsx"]);
const reactRouterImports = [];
const legacyBridgeReferences = [];
const routePageCatalogReferences = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!extensions.has(path.slice(path.lastIndexOf(".")))) continue;
    const source = await readFile(path, "utf8");
    const relativePath = relative(root, path);
    if (/from\s*["']react-router-dom["']|import\s*\(["']react-router-dom["']\)|require\(["']react-router-dom["']\)/.test(source)) {
      reactRouterImports.push(relativePath);
    }
    if (/LegacyRouteBridge/.test(source)) legacyBridgeReferences.push(relativePath);
    if (/RoutePage|route-page-elements/.test(source)) routePageCatalogReferences.push(relativePath);
  }
}

await walk(sourceRoot);
for (const [label, paths] of [
  ["Remaining direct React Router imports", reactRouterImports],
  ["Remaining LegacyRouteBridge references", legacyBridgeReferences],
  ["Remaining RoutePage catalog references", routePageCatalogReferences],
]) {
  console.log(`\n${label} (${paths.length}):`);
  for (const path of paths.sort()) console.log(` - ${path}`);
}

if (reactRouterImports.length || legacyBridgeReferences.length || routePageCatalogReferences.length) {
  console.error("TanStack router migration audit failed: legacy routing references remain.");
  process.exitCode = 1;
}
