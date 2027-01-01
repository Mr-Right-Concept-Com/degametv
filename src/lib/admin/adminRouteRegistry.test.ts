import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ADMIN_EXTERNAL_LINKS, ADMIN_NAVIGATION_SECTIONS, ADMIN_ROUTE_REGISTRY, getVisibleAdminNavigationSections, isAdminNavigationItemActive } from "./adminRouteRegistry";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const normalizePath = (value: string) => value.replace(/\/+$/, "") || "/";

test("Admin route registry has unique route IDs and canonical paths", () => {
  const ids = ADMIN_ROUTE_REGISTRY.map((route) => route.id);
  const groups = new Map<string, typeof ADMIN_ROUTE_REGISTRY[number][]>();
  for (const route of ADMIN_ROUTE_REGISTRY) {
    const path = normalizePath(route.path);
    groups.set(path, [...(groups.get(path) ?? []), route]);
  }

  assert.equal(new Set(ids).size, ids.length, "route IDs must be unique");
  for (const [path, routes] of groups) {
    if (routes.length === 1) continue;

    const hasLayoutAndIndexPair =
      routes.length === 2 &&
      routes.some((route) => route.routeFile.endsWith("/route.tsx")) &&
      routes.some((route) => route.routeFile.endsWith("/index.tsx")) &&
      routes.some((route) => !route.path.endsWith("/")) &&
      routes.some((route) => route.path.endsWith("/"));

    assert.ok(hasLayoutAndIndexPair, `duplicate route path is not a valid TanStack layout/index pair: ${path}`);
  }
});

test("registered Admin paths match their actual TanStack route declarations", () => {
  const mismatches = ADMIN_ROUTE_REGISTRY.flatMap((route) => {
    const source = readFileSync(resolve(repositoryRoot, route.routeFile), "utf8");
    const declared = source.match(/createFileRoute\(\s*(['"])([^'"]+)\1\s*\)/)?.[2];
    if (!declared) return [`${route.id}: no literal createFileRoute declaration in ${route.routeFile}`];
    return normalizePath(declared) === normalizePath(route.path)
      ? []
      : [`${route.id}: registry=${route.path}, route=${declared}`];
  });

  assert.deepEqual(mismatches, [], "Admin route registry must describe the actual TanStack route tree");
});

test("every registered Admin route points to an existing route module", () => {
  const missing = ADMIN_ROUTE_REGISTRY
    .filter((route) => !existsSync(resolve(process.cwd(), route.routeFile)))
    .map((route) => `${route.id}: ${route.routeFile}`);

  assert.deepEqual(missing, [], "registry must not advertise missing route modules");
});

test("legacy aliases resolve to a registered canonical route", () => {
  const ids = new Set(ADMIN_ROUTE_REGISTRY.map((route) => route.id));
  const invalidAliases = ADMIN_ROUTE_REGISTRY
    .filter((route) => route.lifecycle === "legacy_alias")
    .filter((route) => !route.aliasOf || !ids.has(route.aliasOf))
    .map((route) => route.id);

  assert.deepEqual(invalidAliases, [], "every legacy alias must identify its canonical route");
});

test("every Admin route has an explicit authorization guard and owner", () => {
  const invalid = ADMIN_ROUTE_REGISTRY
    .filter((route) => !route.owner.trim() || !route.guard)
    .map((route) => route.id);

  assert.deepEqual(invalid, [], "route ownership and authorization must be explicit");
});

test("navigation active state respects route boundaries and trailing slashes", () => {
  assert.equal(isAdminNavigationItemActive("/admin/users/42", "/admin/users"), true);
  assert.equal(isAdminNavigationItemActive("/admin/users/", "/admin/users"), true);
  assert.equal(isAdminNavigationItemActive("/admin/user-settings", "/admin/users"), false);
  assert.equal(isAdminNavigationItemActive("/admin/live", "/admin"), false);
  assert.equal(isAdminNavigationItemActive("/admin/", "/admin"), true);
  assert.equal(isAdminNavigationItemActive("/discover", "/"), false);
});

test("internal Admin navigation entries resolve to registered route paths", () => {
  const registeredPaths = new Set(ADMIN_ROUTE_REGISTRY.map((route) => normalizePath(route.path)));
  const unresolved = ADMIN_NAVIGATION_SECTIONS
    .flatMap((section) => section.items)
    .filter((item) => !item.external && !registeredPaths.has(normalizePath(item.href)))
    .map((item) => item.href);

  assert.deepEqual(unresolved, [], "internal navigation must not point to unregistered routes");
});

test("Admin routes cannot fall back to ordinary authenticated-only guards", () => {
  const weaklyGuarded = ADMIN_ROUTE_REGISTRY
    .filter((route) => route.path.startsWith("/admin"))
    .filter((route) => !["admin", "inherited_admin", "godmode"].includes(route.guard))
    .map((route) => route.id);

  assert.deepEqual(weaklyGuarded, [], "Admin paths must inherit an Admin or God Mode guard");
});

test("God Mode route is explicitly protected by the God Mode guard", () => {
  const godmode = ADMIN_ROUTE_REGISTRY.find((route) => route.path === "/admin/godmode");
  assert.ok(godmode, "God Mode route must be registered");
  assert.equal(godmode.guard, "godmode");
});

test("Admin navigation sections are ordered and do not duplicate destinations", () => {
  const titles = ADMIN_NAVIGATION_SECTIONS.map((section) => section.title);
  const expectedOrder = [
    "Overview",
    "Live & Content",
    "Creators & People",
    "Commerce & Revenue",
    "Platform",
    "Customer Support",
    "Settings",
    "Links",
  ];
  const orderedExpected = expectedOrder.filter((title) => titles.includes(title));
  assert.deepEqual(titles, orderedExpected);

  const hrefs = ADMIN_NAVIGATION_SECTIONS.flatMap((section) => section.items.map((item) => item.href));
  assert.equal(new Set(hrefs).size, hrefs.length, "navigation destinations must not be duplicated");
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


test("Admin mobile navigation drawer exposes an accessible dialog name and description", () => {
  const source = readFileSync(join(repositoryRoot, "src/components/admin/AdminLayout.tsx"), "utf8");
  assert.equal((source.match(/<SheetTitle\b/g) ?? []).length, 2);
  assert.equal((source.match(/<SheetDescription\b/g) ?? []).length, 2);
  assert.match(source, /aria-label="Open menu"/);
  assert.match(source, /onNavigate=\{\(\) => setOpen\(false\)\}/);
});

test("Admin route modules enforce the guard declared by the canonical registry", () => {
  const violations = ADMIN_ROUTE_REGISTRY.flatMap((route) => {
    const source = readFileSync(resolve(repositoryRoot, route.routeFile), "utf8");
    if (route.lifecycle === "redirect" || route.guard === "public_redirect" || source.includes("<Navigate") || source.includes("<NotFound")) return [];

    const requiredGuard = route.guard === "godmode"
      ? "ProtectedGodmodeRoute"
      : route.guard === "admin" || route.guard === "inherited_admin"
        ? "ProtectedAdminRoute"
        : null;

    const isGuardedLayout = route.guard === "inherited_admin" && source.includes("component: Outlet");
    if (requiredGuard && !source.includes(requiredGuard) && !isGuardedLayout) {
      return [`${route.id}: registry requires ${requiredGuard}, but ${route.routeFile} does not declare it`];
    }

    if (route.featureKey && !source.includes(`featureKey="${route.featureKey}"`) && !source.includes(`featureKey='${route.featureKey}'`)) {
      return [`${route.id}: registry feature ${route.featureKey} is not enforced by ${route.routeFile}`];
    }

    return [];
  });

  assert.deepEqual(violations, [], violations.join("\n"));
});


test("Admin shell contains route render failures without removing navigation", () => {
  const source = readFileSync(resolve(repositoryRoot, "src/components/admin/AdminLayout.tsx"), "utf8");

  assert.match(source, /export class AdminRouteErrorBoundary/);
  assert.match(source, /static getDerivedStateFromError/);
  assert.match(source, /componentDidCatch/);
  assert.match(source, /<AdminRouteErrorBoundary>\{children\}<\/AdminRouteErrorBoundary>/);
  assert.match(source, /role="alert"/);
  assert.match(source, /aria-live="assertive"/);
  assert.match(source, /Reload section/);
  assert.match(source, /window\.location\.reload\(\)/);
  assert.match(source, /AdminSidebar/);
  assert.doesNotMatch(source, /\{error\.message\}/);
});


test("Admin lazy-route loading state is announced accessibly", () => {
  const source = readFileSync(resolve(repositoryRoot, "src/components/admin/AdminLayout.tsx"), "utf8");

  assert.match(source, /export function AdminRouteLoading/);
  assert.match(source, /role="status"/);
  assert.match(source, /aria-live="polite"/);
  assert.match(source, /aria-label="Loading administration section"/);
  assert.match(source, /Loading administration section…/);
  assert.match(source, /Loader2/);
});


test("core Admin routes share the accessible lazy-loading fallback", () => {
  const routeFiles = [
    "src/routes/admin/index.tsx",
    "src/routes/admin/analytics.tsx",
    "src/routes/admin/creators.tsx",
    "src/routes/admin/filmmaker-applications.tsx",
    "src/routes/admin/studio-applications.tsx",
    "src/routes/admin/live.tsx",
    "src/routes/admin/screenings.tsx",
    "src/routes/admin/ticketing.tsx",
    "src/routes/admin/tickets.tsx",
    "src/routes/admin/users.tsx",
    "src/routes/admin/payouts.tsx",
    "src/routes/admin/sales.tsx",
    "src/routes/admin/promo-codes.tsx",
    "src/routes/admin/gifts.tsx",
  ];

  for (const routeFile of routeFiles) {
    const source = readFileSync(resolve(repositoryRoot, routeFile), "utf8");
    assert.match(source, /import \{ AdminRouteLoading \} from ['"]@\/components\/admin\/AdminLayout['"]/,
      `${routeFile} must use the shared Admin loading component`);
    assert.match(source, /<Suspense fallback=\{<AdminRouteLoading \/>\}>/,
      `${routeFile} must expose the shared loading state while its page chunk loads`);
  }
});


test("remaining Admin route modules use the shared accessible loading fallback", () => {
  const routeFiles = [
    "src/routes/admin/developer.tsx",
    "src/routes/admin/filmmaker.tsx",
    "src/routes/admin/godmode.tsx",
    "src/routes/admin/marketplace.tsx",
    "src/routes/admin/monetization.tsx",
    "src/routes/admin/ott.tsx",
    "src/routes/admin/providers.tsx",
    "src/routes/admin/settings/brand-profiles.tsx",
    "src/routes/admin/settings/branding.tsx",
    "src/routes/admin/settings/email.tsx",
    "src/routes/admin/settings/verification.tsx",
  ];

  for (const routeFile of routeFiles) {
    const source = readFileSync(resolve(repositoryRoot, routeFile), "utf8");
    assert.match(source, /import \{ AdminRouteLoading \} from ['"]@\/components\/admin\/AdminLayout['"]/,
      routeFile + " must use the shared Admin loading component");
    assert.match(source, /<Suspense fallback=\{<AdminRouteLoading \/>}>/,
      routeFile + " must show the shared loading state while its page chunk loads");
  }
});

test("final Admin route modules use the shared accessible loading fallback", () => {
  const routeFiles = [
    "src/routes/admin/settings/index.tsx",
    "src/routes/admin/support/index.tsx",
    "src/routes/admin/support/knowledgebase.tsx",
    "src/routes/admin/xr.tsx",
  ];

  for (const routeFile of routeFiles) {
    const source = readFileSync(resolve(repositoryRoot, routeFile), "utf8");
    assert.match(source, /import \{ AdminRouteLoading \} from ['"]@\/components\/admin\/AdminLayout['"]/, `${routeFile} must use the shared Admin loading component`);
    assert.match(source, /<Suspense fallback=\{<AdminRouteLoading \/>\}>/, `${routeFile} must use the shared loading fallback`);
  }
});

test("registered Admin page routes resolve their concrete page component imports", () => {
  const unresolved = ADMIN_ROUTE_REGISTRY.flatMap((route) => {
    const source = readFileSync(resolve(repositoryRoot, route.routeFile), "utf8");
    const pageImports = [...source.matchAll(/import\(\s*["'](@\/pages\/[^"']+)["']\s*\)/g)].map((match) => match[1]);
    if (route.lifecycle === "redirect" || route.guard === "public_redirect" || /<Navigate\b/.test(source)) return [];
    if (route.routeFile.endsWith("/route.tsx") || route.routeFile.endsWith("/index.tsx") && pageImports.length === 0) return [];
    if (pageImports.length === 0) {
      return [`${route.id}: route module does not expose a concrete page import/component (${route.routeFile})`];
    }
    for (const pageImport of pageImports) {
      const base = resolve(repositoryRoot, `src/${pageImport.slice(2)}.tsx`);
      const index = resolve(repositoryRoot, `src/${pageImport.slice(2)}/index.tsx`);
      if (!existsSync(base) && !existsSync(index)) return [`${route.id}: unresolved page import ${pageImport}`];
    }
    return [];
  });
  assert.deepEqual(unresolved, [], unresolved.join("\n"));
});


test("Admin navigation hides missing or disabled feature destinations and keeps un-gated links", () => {
  const visible = getVisibleAdminNavigationSections(new Set(["admin.dashboard", "admin.live", "admin.providers"]));
  const hrefs = visible.flatMap((section) => section.items.map((item) => item.href));
  assert.ok(hrefs.includes("/admin"));
  assert.ok(hrefs.includes("/admin/live"));
  assert.ok(hrefs.includes("/admin/providers"));
  assert.ok(hrefs.includes("/support/agent"));
  assert.ok(hrefs.includes("/"));
  assert.ok(!hrefs.includes("/admin/marketplace"));
  assert.ok(!hrefs.includes("/admin/developer"));
  assert.ok(!hrefs.includes("/admin/xr"));
});
