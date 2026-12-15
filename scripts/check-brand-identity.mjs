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
    required: 'subject:"Your "+brandName+" ticket',
  },
];

for (const { path, required } of compatibilityFiles) {
  if (!readFileSync(path, "utf8").includes(required)) {
    failures.push(path + ": legacy-name compatibility normalization is missing.");
  }
}

// Sweep all runtime source, not immutable migrations, technical identifiers or audit history.
// Only the three explicit compatibility boundaries above may mention the previous display name.
const compatibilityAllowlist = new Set([
  "src/components/branding/BrandingProvider.tsx",
  "src/pages/admin/settings/WhiteLabel.tsx",
  "supabase/functions/send-watch-email/index.ts",
]);
const literalBrand = /(?:['"`])\s*(?:DeGameTV|DeGame\s+TV|DeGame)\s*(?:['"`])/i;
const extensions = new Set([".ts", ".tsx", ".js", ".jsx", ".html", ".json", ".webmanifest"]);
function walk(directory) {
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else {
      const extension = path.slice(path.lastIndexOf("."));
      if (!extensions.has(extension) || compatibilityAllowlist.has(path)) continue;
      const source = readFileSync(path, "utf8");
      if (literalBrand.test(source)) failures.push(path + ": legacy display-name literal found outside compatibility normalization.");
    }
  }
}
for (const root of ["src", "supabase/functions", "public"]) walk(root);

if (failures.length) {
  console.error("Runtime brand identity guard failed:");
  for (const failure of failures) console.error("- " + failure);
  process.exit(1);
}
console.log("Runtime brand identity guard passed.");
