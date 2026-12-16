import { readFileSync } from "node:fs";

const read = path => readFileSync(path, "utf8");
const workflow = read(".github/workflows/quality-gate.yml");
const phase2Workflow = read(".github/workflows/phase2-certification.yml");
const adminPage = read("src/pages/admin/settings/PlatformTestEnvironment.tsx");
const app = read("src/App.tsx");
const sidebar = read("src/components/admin/AdminSidebar.tsx");
const adminFunction = read("supabase/functions/admin-test-environment/index.ts");
const ciFunction = read("supabase/functions/ci-test-environment/index.ts");
const config = read("supabase/config.toml");
const migration = read("docs/architecture/sql/DEG-CI-ENV-001-platform-test-environments.sql");
const securityTest = read("supabase/tests/platform_test_environment_security.sql");

const checks = [
  ["admin verification route is wired", app.includes('path="/admin/settings/verification"') && sidebar.includes("/admin/settings/verification")],
  ["admin UI calls the authenticated environment API", adminPage.includes("admin-test-environment")],
  ["admin API verifies a user and platform capability", adminFunction.includes("auth.getUser()") && adminFunction.includes("platform.ci_environment.manage")],
  ["Secret storage is behind replaceable adapter functions", ["platform_secret_adapter_store", "platform_secret_adapter_update", "platform_secret_adapter_resolve", "vault.create_secret", "vault.update_secret"].every(value => migration.includes(value))],
  ["CI environment table is FORCE RLS and client-inaccessible", migration.toLowerCase().replace(/\\s+/g, " ").replace(/,\\s*/g, ",").includes("force row level security") && migration.toLowerCase().replace(/\\s+/g, " ").replace(/,\\s*/g, ",").includes("revoke all on public.platform_test_environments from public,anon,authenticated")],
  ["CI secrets are delivered only through the server-side retrieval RPC", migration.includes("get_platform_ci_environment") && migration.includes("vault.decrypted_secrets")],
  ["GitHub OIDC issuer and JWKS are verified", ciFunction.includes("token.actions.githubusercontent.com/.well-known/jwks") && ciFunction.includes('issuer: "https://token.actions.githubusercontent.com"')],
  ["GitHub OIDC repo/ref/workflow/audience are matched", ["payload.repository", "payload.ref", "payload.workflow_ref", "data.oidcAudience"].every(value => ciFunction.includes(value))],
  ["CI responses are not cached", ciFunction.includes("no-store")],
  ["Quality Gate retrieves dynamic values through OIDC", workflow.includes("Load admin-managed test environment using GitHub OIDC") && workflow.includes("ACTIONS_ID_TOKEN_REQUEST_TOKEN")],
  ["Phase 2 Certification also retrieves dynamic values through OIDC", phase2Workflow.includes("Load admin-managed test environment using GitHub OIDC") && phase2Workflow.includes("ACTIONS_ID_TOKEN_REQUEST_TOKEN")],
  ["Phase 2 Certification runs this wiring guard", phase2Workflow.includes("node scripts/check-ci-environment-wiring.mjs")],
  ["CI uses no committed placeholder key or direct DB secret fallback", !workflow.includes("ci-placeholder-public-key") && !workflow.includes("secrets.SUPABASE_TEST_DB_URL") && !phase2Workflow.includes("ci-placeholder-public-key") && !phase2Workflow.includes("secrets.SUPABASE_TEST_DB_URL")],
  ["CI function uses custom OIDC validation while admin API requires Supabase JWT", config.includes("[functions.ci-test-environment]\nverify_jwt = false") && config.includes("[functions.admin-test-environment]\nverify_jwt = true")],
  ["security acceptance test is present and required", securityTest.includes("relforcerowsecurity") && workflow.includes("platform_test_environment_security.sql")],
];

const failures = checks.filter(([, passed]) => !passed);
for (const [label, passed] of checks) console.log((passed ? "PASS " : "FAIL ") + label);
if (failures.length) process.exit(1);
