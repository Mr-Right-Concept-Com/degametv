import { readdir, readFile, writeFile, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const routesRoot = join(root, "src/routes");
const pageCatalogPath = join(root, "src/components/routing/route-page-elements.tsx");
const routePagePath = join(root, "src/components/routing/RoutePage.tsx");

if (!existsSync(pageCatalogPath)) {
  console.log("TanStack file routes already contain their page components; no generation needed.");
  process.exit(0);
}

const catalog = await readFile(pageCatalogPath, "utf8");
const lazyImports = new Map(
  [...catalog.matchAll(/const\s+([A-Z][A-Za-z0-9_]*)\s*=\s*lazy\(\(\)\s*=>\s*import\(["']([^"']+)["']\)\);/g)]
    .map((match) => [match[1], match[2]]),
);
const mapStart = catalog.indexOf("export const routePageElements = {");
if (mapStart < 0) throw new Error("Route page element map was not found.");
const mapSource = catalog.slice(mapStart);
const pageElements = new Map(
  [...mapSource.matchAll(/^\s{2}([A-Za-z][A-Za-z0-9_]*):\s*(.*),$/gm)]
    .map((match) => [match[1], match[2].trim()]),
);
const wrapperImports = new Map([
  ["FeatureGate", "@/components/auth/FeatureGate"],
  ["ProtectedRoute", "@/components/auth/ProtectedRoute"],
  ["ProtectedCreatorRoute", "@/components/auth/ProtectedCreatorRoute"],
  ["ProtectedAdminRoute", "@/components/auth/ProtectedAdminRoute"],
  ["Navigate", "@/lib/routing/router-compat"],
]);
const fallback = '<div className="grid min-h-[35vh] place-items-center bg-background text-foreground"><span className="text-sm text-muted-foreground">Loading…</span></div>';
const generated = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(path);
      continue;
    }
    if (!/\.(tsx|jsx)$/.test(entry.name)) continue;

    const source = await readFile(path, "utf8");
    if (!source.includes("<RoutePage")) continue;

    const routeMatch = source.match(/createFileRoute\(["']([^"']+)["']\)/);
    const pageMatch = source.match(/<RoutePage\s+page=(?:\{"([^"]+)"\}|"([^"]+)")\s*\/>/);
    if (!routeMatch || !pageMatch) {
      throw new Error(`Cannot resolve TanStack route path/page key in ${relative(root, path)}`);
    }
    if (/\b(beforeLoad|loader|validateSearch|head|pendingComponent|errorComponent|notFoundComponent)\s*:/.test(source)) {
      throw new Error(`Refusing to overwrite route lifecycle options in ${relative(root, path)}`);
    }

    const routePath = routeMatch[1];
    const pageKey = pageMatch[1] ?? pageMatch[2];
    const element = pageElements.get(pageKey);
    if (!element) throw new Error(`Unknown route page key "${pageKey}" in ${relative(root, path)}`);

    const componentNames = [...new Set([...element.matchAll(/<([A-Z][A-Za-z0-9_]*)\b/g)].map((match) => match[1]))];
    const imports = new Map();
    const lazyDeclarations = [];
    for (const name of componentNames) {
      if (name === "Suspense") continue;
      if (lazyImports.has(name)) {
        lazyDeclarations.push(`const ${name} = lazy(() => import(${JSON.stringify(lazyImports.get(name))}));`);
        continue;
      }
      if (wrapperImports.has(name)) {
        imports.set(name, wrapperImports.get(name));
        continue;
      }
      throw new Error(`No component import is registered for <${name}> in route page "${pageKey}"`);
    }

    const importLines = [
      'import { createFileRoute } from "@tanstack/react-router";',
      'import { lazy, Suspense } from "react";',
      ...[...imports.entries()].map(([name, module]) => `import { ${name} } from ${JSON.stringify(module)};`),
    ];
    const output = [
      ...importLines,
      "",
      ...lazyDeclarations,
      ...(lazyDeclarations.length ? [""] : []),
      `export const Route = createFileRoute(${JSON.stringify(routePath)})({`,
      "  component: () => (",
      `    <Suspense fallback={${JSON.stringify(fallback)} }>`,
      `      ${element}`,
      "    </Suspense>",
      "  ),",
      "});",
      "",
    ].join("\n");

    await writeFile(path, output, "utf8");
    generated.push(relative(root, path));
  }
}

await walk(routesRoot);
if (!generated.length) throw new Error("No RoutePage-based file routes were generated.");
await unlink(pageCatalogPath);
if (existsSync(routePagePath)) await unlink(routePagePath);

console.log(`Generated ${generated.length} native TanStack file-route components:`);
for (const path of generated.sort()) console.log(` - ${path}`);
console.log("Removed the shared route page catalog and RoutePage adapter.");
