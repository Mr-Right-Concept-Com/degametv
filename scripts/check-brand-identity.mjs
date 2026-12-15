import { readFileSync } from "node:fs";

const runtimeIdentityFiles = [
  "index.html",
  "public/manifest.webmanifest",
  "src/hooks/usePageTitle.ts",
  "src/components/layout/Navbar.tsx",
  "src/components/layout/Footer.tsx",
  "src/pages/Auth.tsx",
  "src/pages/Contact.tsx",
];

// Match rendered text/quoted UI values, not the technical domain "degame.tv".
const hardcodedBrand = /(?:['">])\s*DeGame(?:\s*TV)?\s*(?:['"<])/i;
const failures = [];

for (const path of runtimeIdentityFiles) {
  const source = readFileSync(path, "utf8");
  if (hardcodedBrand.test(source)) {
    failures.push(\`\${path}: public identity must come from runtime branding, not a fixed product-name literal.\`);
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
  const source = readFileSync(path, "utf8");
  if (!source.includes(required)) {
    failures.push(\`\${path}: legacy-name compatibility normalization is missing.\`);
  }
}

if (failures.length) {
  console.error("Runtime brand identity guard failed:");
  for (const failure of failures) console.error(\`- \${failure}\`);
  process.exit(1);
}

console.log("Runtime brand identity guard passed.");
