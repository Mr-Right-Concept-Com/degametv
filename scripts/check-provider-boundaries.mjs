import { readdir, readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve, relative } from "node:path";

const root = process.cwd();
const scanRoots = ["src", "supabase/functions", "native/lib"];
const allowedAdapterPath = (path) =>
  path.includes("/_shared/") && /(?:^|\/)[^/]*adapter[^/]*\.ts$/.test(path);
const ignoredPath = (path) =>
  allowedAdapterPath(path) || /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(path) || path.includes("/node_modules/");

const directEndpoint = /https?:\/\/(?:api\.paystack\.co|api\.flutterwave\.com|api\.stripe\.com|api\.resend\.com|api\.sendgrid\.com|api\.mux\.com|api\.cloudinary\.com|ai\.gateway\.lovable\.dev|generativelanguage\.googleapis\.com)/i;
const vendorSdk = /from\s+["'](?:stripe|@stripe\/stripe-js|@aws-sdk\/[^"']+|resend|@google\/generative-ai|@anthropic-ai\/sdk|mux-embed|@mux\/mux-node)["']/i;
const protocolWire = /\b(?:x-paystack-signature|tx_ref|authorization_url|checkout\.session\.completed|charge\.success|payment_intent|AWS4-HMAC-SHA256|x-amz-|HtmlBody|personalizations)\b/i;
const providerKeys = /\b(?:paystack|stripe|flutterwave|resend|sendgrid|postmark|lovable|gemini|openai|anthropic)\b/i;
// Match actual database API invocations, not generated schema type declarations or
// policy strings that merely name a retired table/key.
const legacyDbProviderApi = /(?:\.from\s*\(\s*["'](?:admin_configure_payment_provider|admin_configure_email_provider|get_email_provider_runtime_config|payment_provider_configs|email_provider_configs|payment_gateways)["']\s*\)|\.rpc\s*\(\s*["'](?:admin_configure_payment_provider|admin_configure_email_provider|get_email_provider_runtime_config|create_guest_payment_order)["']\s*\))/i;

async function walk(directory) {
  const output = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) output.push(...await walk(path));
    else if (/\.(?:[cm]?[jt]sx?|dart)$/.test(entry.name)) output.push(path);
  }
  return output;
}

const violations = [];
for (const scanRoot of scanRoots) {
  const directory = resolve(root, scanRoot);
  for (const absolutePath of await walk(directory)) {
    const path = relative(root, absolutePath).replaceAll("\\", "/");
    if (ignoredPath("/" + path)) continue;
    const source = await readFile(absolutePath, "utf8");
    const patterns = [
      ["direct provider endpoint", directEndpoint],
      ["direct provider SDK import", vendorSdk],
      ["legacy provider-specific DB API/table invocation", legacyDbProviderApi],
    ];
    if (path.startsWith("supabase/functions/") || path.startsWith("native/lib/")) patterns.push(["provider wire format outside adapter", protocolWire], ["provider key outside adapter", providerKeys]);
    for (const [label, pattern] of patterns) {
      const match = pattern.exec(source);
      if (match) {
        const line = source.slice(0, match.index).split("\n").length;
        violations.push({ path, line, label, token: match[0] });
      }
    }
  }
}


// SQL provider-boundary enforcement: reject vendor protocol/allowlist additions in
// migration files changed by the current commit. Existing historical migrations are
// immutable evidence and are handled by the database baseline test/reconciliation.
const sqlProviderHardcode = /\b(?:paystack|flutterwave|stripe|resend|sendgrid|postmark|lovable|gemini|openai|anthropic)\b|(?:api\.(?:paystack|flutterwave|stripe|resend|sendgrid)|generativelanguage\.googleapis\.com|x-paystack-signature|x-amz-)/i;
const legacyMigrationFiles = new Set([
  "supabase/migrations/20261118003200_vault_backed_email_provider_control_plane.sql",
]);

function changedMigrationFiles() {
  try {
    return execFileSync("git", ["diff", "--name-only", "HEAD^", "HEAD", "--", "supabase/migrations"], { encoding: "utf8" })
      .trim().split("\n").filter(Boolean);
  } catch (error) {
    console.error("Unable to determine changed SQL migrations. Ensure checkout includes the parent commit.");
    throw error;
  }
}

const changedMigrations = changedMigrationFiles();
for (const path of changedMigrations) {
  if (legacyMigrationFiles.has(path)) continue;
  const source = await readFile(resolve(root, path), "utf8");
  const match = sqlProviderHardcode.exec(source);
  if (match) {
    const line = source.slice(0, match.index).split("\n").length;
    violations.push({ path, line, label: "provider identifier/protocol in changed SQL migration", token: match[0] });
  }
}

if (violations.length) {
  console.error("Provider boundary violations found outside adapter modules:");
  for (const item of violations) console.error(item.path + ":" + item.line + " — " + item.label + " (" + item.token + ")");
  process.exitCode = 1;
} else {
  console.log("Provider boundary guard passed: no direct provider endpoints, SDK imports, provider wire formats or legacy provider-specific DB API calls outside adapters.");
}