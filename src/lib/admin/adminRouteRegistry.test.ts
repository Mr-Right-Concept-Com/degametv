import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { ADMIN_EXTERNAL_LINKS, ADMIN_NAVIGATION_SECTIONS, ADMIN_ROUTE_REGISTRY } from "./adminRouteRegistry.ts";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const walk = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const fullPath = join(directory, entry.name);
  return entry.isDirectory() ? walk(fullPath) : entry.isFile() && entry.name.endsWith(".tsx") ? [fullPath] : [];
});

test("Admin route registry covers every file-based Admin route exactly once", () => {
  const actual = walk(join(repositoryRoot, "src/routes/admin"))
    .map((path) => path.slice(repositoryRoot.length + 1).replaceAll("\\", "/")).sort();
  const registered = ADMIN_ROUTE_REGISTRY.filter((route) => route.routeFile.startsWith("src/routes/admin/"))
    .map((route) => route.routeFile).sort();
  assert.deepEqual(registered, actual);
  assert.equal(new Set(ADMIN_ROUTE_REGISTRY.map((route) => route.id)).size, ADMIN_ROUTE_REGISTRY.length);
  assert.equal(new Set(registered).size, registered.length);
  for (const route of ADMIN_ROUTE_REGISTRY.filter((item) => item.lifecycle === "legacy_alias")) {
    assert.ok(route.aliasOf, `${route.id} must identify its canonical route`);
    assert.ok(ADMIN_ROUTE_REGISTRY.some((item) => item.id === route.aliasOf), `${route.id} alias target must exist`);
  }
});

test("registered routes match their real TanStack path, owner and access guard", () => {
  const parent = readFileSync(join(repositoryRoot, "src/routes/admin/route.tsx"), "utf8");
  assert.match(parent, /ProtectedAdminRoute/);
  for (const route of ADMIN_ROUTE_REGISTRY) {
    const source = readFileSync(join(repositoryRoot, route.routeFile), "utf8");
    const escapedPath = route.path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.match(source, new RegExp(`createFileRoute\\([\\"']${escapedPath}[\\"']\\)`), route.id);
    assert.ok(route.owner.trim().length > 0, `${route.id} must have an owner`);
    if (route.guard === "admin") assert.match(source, /ProtectedAdminRoute/);
    if (route.guard === "inherited_admin") assert.match(parent, /ProtectedAdminRoute/);
    if (route.guard === "godmode") assert.match(source, /ProtectedGodmodeRoute/);
    if (route.guard === "authenticated") assert.match(source, /ProtectedRoute/);
    if (route.guard === "public_redirect") assert.match(source, /redirect\(/);
    if (route.permissionCheck === "active_support_agent") {
      const page = readFileSync(join(repositoryRoot, "src/pages/SupportAgentInbox.tsx"), "utf8");
      const dataAccess = readFileSync(join(repositoryRoot, "src/integrations/supabase/support.ts"), "utf8");
      assert.match(page, /getSupportAgent\(user\.id\)/);
      assert.match(page, /if \(!agent\?\.is_active\) return/);
      assert.match(dataAccess, /from\('support_agents'\)/);
    }
    if (route.featureKey) assert.ok(source.includes(route.featureKey), `${route.id} is missing ${route.featureKey}`);
  }
});

test("every sidebar item maps to a registered route or declared external link", () => {
  const routes = new Set(ADMIN_ROUTE_REGISTRY.map((route) => route.path));
  const navItems = ADMIN_NAVIGATION_SECTIONS.flatMap((section) => section.items);
  const externalHrefs = new Set(ADMIN_EXTERNAL_LINKS.map((item) => item.href));
  assert.ok(navItems.length >= 15);
  assert.equal(new Set(navItems.map((item) => item.href)).size, navItems.length, "Admin navigation must not contain duplicate destinations");
  for (const item of navItems) {
    assert.ok(routes.has(item.href) || (item.href === "/admin" && routes.has("/admin/")) || externalHrefs.has(item.href), `Unmapped Admin nav link: ${item.href}`);
  }
  assert.deepEqual(ADMIN_EXTERNAL_LINKS.map((item) => item.href), ["/filmmaker", "/"]);
  const sidebar = readFileSync(join(repositoryRoot, "src/components/admin/AdminSidebar.tsx"), "utf8");
  assert.match(sidebar, /ADMIN_NAVIGATION_SECTIONS/);
  assert.doesNotMatch(sidebar, /const sections:/);
});

test("Admin mobile navigation uses an accessible responsive sheet and closes after navigation", () => {
  const layout = readFileSync(join(repositoryRoot, "src/components/admin/AdminLayout.tsx"), "utf8");
  const sidebar = readFileSync(join(repositoryRoot, "src/components/admin/AdminSidebar.tsx"), "utf8");
  assert.match(layout, /<Sheet open=\{open\} onOpenChange=\{setOpen\}>/);
  assert.match(layout, /<SheetContent side="left"/);
  assert.match(layout, /hidden md:block/);
  assert.match(layout, /md:pl-64/);
  assert.match(layout, /aria-label="Open menu"/);
  assert.match(layout, /onClick=\{\(\) => setOpen\(true\)\}/);
  assert.match(layout, /onNavigate=\{\(\) => setOpen\(false\)\}/);
  assert.match(sidebar, /onClick=\{onNavigate\}/);
});

test("route paths are unique, with parent and index root represented as a deliberate pair", () => {
  const pathGroups = new Map<string, typeof ADMIN_ROUTE_REGISTRY[number][]>();
  for (const route of ADMIN_ROUTE_REGISTRY) {
    const key = route.path.replace(/\/$/, "") || "/";
    pathGroups.set(key, [...(pathGroups.get(key) ?? []), route]);
  }
  const permittedParentIndexPairs: Record<string, string[]> = {
    "/admin": ["admin-root", "dashboard"],
    "/admin/settings": ["admin-settings-index", "admin-settings-route"],
    "/admin/support": ["admin-support-index", "admin-support-route"],
  };
  for (const [path, routes] of pathGroups) {
    if (routes.length === 1) continue;
    assert.deepEqual(
      routes.map((route) => route.id).sort(),
      permittedParentIndexPairs[path],
      `${path} may only be shared by its registered parent and index route`,
    );
  }
});

test("Admin mobile navigation drawer exposes an accessible dialog name and description", () => {
  const source = readFileSync(join(repositoryRoot, "src/components/admin/AdminLayout.tsx"), "utf8");
  assert.equal((source.match(/<SheetTitle\b/g) ?? []).length, 2);
  assert.equal((source.match(/<SheetDescription\b/g) ?? []).length, 2);
  assert.match(source, /aria-label="Open menu"/);
  assert.match(source, /onNavigate=\{\(\) => setOpen\(false\)\}/);
});
