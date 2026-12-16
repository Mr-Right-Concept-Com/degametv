import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const runtimeIdentityFiles = [
  "index.html",
  "public/manifest.webmanifest",
  "src/hooks/usePageTitle.ts",
  "src/components/layout/Navbar.tsx",
  "src/components/layout/Footer.tsx",
  "src/components/admin/AdminSidebar.tsx",
  "src/pages/Auth.tsx",
  "src/pages/Contact.tsx",
];
const hardcodedBrand = /(?:['">])\s*(?:DeGame(?:\s*TV)?|DeGame\s+TV)\s*(?:['"<])/i;
const failures = [];
const brandProfiles = readFileSync("src/pages/admin/settings/BrandProfiles.tsx", "utf8");
const appRoutes = readFileSync("src/App.tsx", "utf8");
const adminSidebar = readFileSync("src/components/admin/AdminSidebar.tsx", "utf8");
const adminBranding = readFileSync("supabase/functions/admin-platform-branding/index.ts", "utf8");
const brandSql = readFileSync("docs/architecture/sql/DEG-BRAND-002-platform-branding-capabilities.sql", "utf8");
const brandSecurityTest = readFileSync("supabase/tests/platform_branding_capabilities_security.sql", "utf8");
const brandingProvider = readFileSync("src/components/branding/BrandingProvider.tsx", "utf8");
const manifestApi = readFileSync("api/manifest.js", "utf8");
const htmlShell = readFileSync("index.html", "utf8");

for (const path of runtimeIdentityFiles) {
  if (hardcodedBrand.test(readFileSync(path, "utf8"))) {
    failures.push(path + ": public identity must come from runtime branding, not a fixed product-name literal.");
  }
}

const compatibilityFiles = [
  {
    path: "src/components/branding/BrandingProvider.tsx",
    required: "['DeGameTV', 'DeGame'].includes(configuredPlatformName) ? 'DeGame' : configuredPlatformName",
  },
  {
    path: "src/pages/admin/settings/WhiteLabel.tsx",
    required: "textValue('platformName', previous.platformName) === 'DeGameTV' ? 'DeGame'",
  },
  {
    path: "supabase/functions/send-watch-email/index.ts",
    required: 'const brandName=configuredName==="DeGameTV"?"DeGame":configuredName||"Platform";',
  },
  {
    path: "supabase/functions/send-watch-email/index.ts",
    required: "const domainBrand=(brandRows??[]).find",
  },
  {
    path: "supabase/functions/send-watch-email/index.ts",
    required: 'subject:"Your "+brandName+" ticket',
  },
  {
    path: "api/manifest.js",
    required: 'configuredName === "DeGameTV" ? "DeGame" : configuredName',
  },
];

for (const { path, required } of compatibilityFiles) {
  if (!readFileSync(path, "utf8").includes(required)) {
    failures.push(path + ": legacy-name compatibility normalization is missing.");
  }
}


if (!appRoutes.includes('path="/admin/settings/brand-profiles"') || !adminSidebar.includes("/admin/settings/brand-profiles")) {
  failures.push("Brand profile CRUD route is not reachable from admin navigation.");
}
for (const action of ["list", "create", "update", "delete"]) {
  if (!brandProfiles.includes("action: '" + action + "'")) failures.push("Brand profile UI is missing the " + action + " action.");
  if (!adminBranding.includes('z.literal("' + action + '")')) failures.push("Branding API is missing the " + action + " contract.");
}
if (!brandSql.includes("id uuid primary key default gen_random_uuid()") ||
    !brandSql.includes("platform.branding.delete") ||
    !brandSql.includes("default_branding_cannot_be_deleted")) {
  failures.push("UUID capability-backed branding CRUD proposal is incomplete.");
}
if (!brandingProvider.includes("domainProfile") || !brandingProvider.includes("customDomain") || !brandSql.includes("branding_domain_already_assigned")) failures.push("Runtime domain-to-brand profile selection or domain uniqueness guard is missing.");
if (!brandingProvider.includes("pwaIconUrl") || !htmlShell.includes('href="/api/manifest"') || !manifestApi.includes("getPublicBrandProfiles")) failures.push("Runtime-configured PWA manifest and icon routing are missing.");
if (!brandSecurityTest.includes("licensee_admin_must_not_receive_platform_branding_capabilities")) {
  failures.push("Branding capability security acceptance test is incomplete.");
}

// Sweep all runtime source, not immutable migrations, technical identifiers or audit history.
// Only the explicit legacy compatibility boundaries above may mention the previous display name.
const compatibilityAllowlist = new Set([
  "src/components/branding/BrandingProvider.tsx",
  "src/pages/admin/settings/WhiteLabel.tsx",
  "supabase/functions/send-watch-email/index.ts",
  "api/manifest.js",
]);
const literalBrand = /(?:['"])\s*(?:DeGameTV|DeGame\s+TV|DeGame)\s*(?:['"])|>\s*(?:DeGameTV|DeGame\s+TV|DeGame)\s*</i;
const extensions = new Set([".ts", ".tsx", ".js", ".jsx", ".html", ".json", ".webmanifest"]);
function walk(directory) {
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else {
      const extension = path.slice(path.lastIndexOf("."));
      if (!extensions.has(extension) || compatibilityAllowlist.has(path) || /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(path)) continue;
      const source = readFileSync(path, "utf8");
      if (literalBrand.test(source)) failures.push(path + ": legacy display-name literal found outside compatibility normalization.");
    }
  }
}
for (const root of ["src", "supabase/functions", "public", "api"]) walk(root);

if (failures.length) {
  console.error("Runtime brand identity guard failed:");
  for (const failure of failures) console.error("- " + failure);
  process.exit(1);
}
console.log("Runtime brand identity guard passed.");
