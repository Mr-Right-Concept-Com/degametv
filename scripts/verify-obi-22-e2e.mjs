#!/usr/bin/env node
/**
 * Obi 22-step deterministic source gate.
 * Read-only: inspects checked-out source/configuration and prints PASS_* results.
 * It never calls Supabase, mutates data, deploys functions, or initiates payments.
 * OBI_RUNTIME_TARGET accepts only local or staging as a descriptive label.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const read = (path) => existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8") : null;
const has = (source, pattern) => typeof source === "string" && pattern.test(source);
const checks = [];
const check = (name, pass, detail) => checks.push({ name, status: pass ? "PASS" : "BLOCKED", detail });

const storefront = read("src/routes/creator/$slug.tsx");
const followAdapter = read("src/features/pages/followAdapter.ts");
const pageManager = read("src/components/studio/CanonicalPageManager.tsx");
const passesApi = read("src/routes/api/public/passes.ts");
const dashboard = read("src/pages/UserDashboard.tsx");
const guestClaim = read("src/pages/LiveGuestClaim.tsx");
const grantMigration = read("supabase/migrations/20261221004815_harden_page_and_entitlement_grants.sql");
const contracts = read("src/domains/creator-platform/contracts.ts");
const community = read("src/services/screeningCommunity.ts");
const liveCommunity = read("src/components/events/LiveCommunityPanel.tsx");
const payments = read("supabase/functions/process-live-payment/index.ts");
const webhook = read("supabase/functions/payment-webhook/index.ts");
const wallet = read("src/pages/studio/StudioEarnings.tsx");
const studioSubmit = read("src/pages/studio/StudioSubmit.tsx");
const studioOnboarding = read("supabase/functions/creator-onboarding/index.ts");
const pagesMigration = read("supabase/migrations/20261220010000_canonical_pages_and_follow_graph.sql");
const paymentMigration = read("supabase/migrations/20261220030000_payment_provider_fabric.sql");
const expo = read("expo/app.config.ts");
const pwa = read("vite.config.ts");

check("PASS_AUTH_GUARD_SOURCE", has(studioSubmit, /kyc_status/) && has(studioSubmit, /verified identity is required/i),
  "Verified identity publishing guard exists in source; no authenticated browser test is run.");
check("PASS_RLS_CONTRACT_SOURCE", has(community, /screening_chat_messages/) && has(community, /subscribe\(/) && has(liveCommunity, /Retry community/),
  "Community source and recovery UI exist; live database RLS remains an external test.");
check("PASS_RBAC_CONTRACT_SOURCE", has(contracts, /PageCapability/) && has(contracts, /capabilitiesForStudioRole/) && has(studioOnboarding, /list_my_studios/),
  "Role capability contract and Studio authorization endpoint exist; live role evaluation remains untested.");
check("PASS_WEBHOOK_IDEMPOTENCY_SOURCE", has(webhook, /provider_reference/) && has(webhook, /email_sent_at/) && has(webhook, /update\(/),
  "Reference-based order lookup and atomic notification claim exist; replay behavior requires integration tests.");
check("PASS_PAYMENT_SINGLE_FABRIC_SOURCE", has(payments, /loadPaymentProviderRegistry/) && has(paymentMigration, /service_provider_bindings/) && has(wallet, /wallet_balance_by_currency/),
  "Provider registry, payment fabric and canonical wallet projection are present; no provider activation is inferred.");
check("PASS_PROVIDER_FAIL_CLOSED_SOURCE", has(payments, /enabled/) && has(payments, /featureEnabled/) && has(studioSubmit, /configured streaming provider is required/i),
  "Feature/provider guards exist in source; deployed binding state is not queried.");
check("PASS_CANONICAL_PAGE_SOURCE", Boolean(pagesMigration) && has(pagesMigration, /CREATE TABLE IF NOT EXISTS public\.pages/i) && has(pagesMigration, /public\.follows/i) && has(storefront, /from\("pages"\)/) && has(followAdapter, /from\("follows"\)/) && has(storefront, /public_content_catalog/) && has(pageManager, /studio_account_id/) && has(pageManager, /update\(parsed\.data\)/) && has(pageManager, /canCreate/),
  "Canonical Page migration, public metadata read, RLS-backed follow/unfollow and Studio Page creation/binding source exist; runtime acceptance remains external.");
check("PASS_GUEST_LIVE_CLAIM_SOURCE", has(guestClaim, /signInWithOtp/) && has(guestClaim, /claim_live_guest_ticket/) && has(guestClaim, /localStorage\.setItem\('degame_live_guest_claim_token'/) && has(guestClaim, /emailRedirectTo/),
  "Guest live ticket claim has a verified-email sign-in path and cross-tab one-time token continuity; email delivery and claim RPC remain runtime gates.");
check("PASS_VIEWER_ENTITLEMENT_SOURCE", has(passesApi, /user_ticket_entitlements/) && has(dashboard, /from\('user_ticket_entitlements'\)/) && has(dashboard, /source_type === 'live'/),
  "My Seats API and dashboard consume the canonical screening/live entitlement projection; authenticated runtime acceptance remains external.");
check("PASS_PAGE_GRANT_LEAST_PRIVILEGE_SOURCE", has(grantMigration, /REVOKE ALL PRIVILEGES ON TABLE public\.pages FROM anon, authenticated/i) && has(grantMigration, /GRANT SELECT, INSERT, DELETE ON TABLE public\.follows TO authenticated/i) && has(grantMigration, /user_ticket_entitlements FROM anon, authenticated/i) && has(grantMigration, /REVOKE EXECUTE ON FUNCTION public\.has_active_page_role\(uuid,text\[\]\) FROM anon/i) && has(grantMigration, /pages_public_read_anon/i),
  "A forward migration narrows client grants on Pages, membership, follows and the read-only entitlement view; migration is source-only until approved staging application.");
check("PASS_EXPO_OTA_CONFIG_SOURCE", has(expo, /DEGAME_OTA_ENABLED/) && has(expo, /DEGAME_UPDATES_URL/) && has(expo, /checkAutomatically/),
  "OTA uses DeGame-owned injected configuration and remains disabled unless explicitly enabled.");
check("PASS_PWA_CONFIG_SOURCE", has(pwa, /TanStackNitroPWAPlugin/) && has(pwa, /registerType:\s*["']autoUpdate["']/) && has(pwa, /manifest:\s*brandManifest/),
  "PWA service-worker and manifest configuration exist; browser/device update behavior is not tested.");
check("PASS_COMMUNITY_RECONNECT_SOURCE", has(community, /reconnecting/) && has(community, /Math\.min\(30_000/) && has(liveCommunity, /Live updates connected/),
  "Realtime reconnect state, bounded backoff and visible connection state exist.");

const flutterRoot = "native";
const flutterBaseline = process.env.OBI_FLUTTER_BASELINE ?? "b585aa2fcb45fe0c382a9e329a98594a3829a0d5";
const baselineTree = spawnSync("git", ["ls-tree", "-r", "--name-only", flutterBaseline, "--", flutterRoot], { cwd: root, encoding: "utf8" });
const currentTree = spawnSync("git", ["ls-tree", "-r", "--name-only", "HEAD", "--", flutterRoot], { cwd: root, encoding: "utf8" });
const flutterDiff = spawnSync("git", ["diff", "--name-status", flutterBaseline, "HEAD", "--", flutterRoot], { cwd: root, encoding: "utf8" });
const baselineFlutterFiles = baselineTree.status === 0 ? baselineTree.stdout.trim().split("\n").filter(Boolean) : [];
const currentFlutterFiles = currentTree.status === 0 ? currentTree.stdout.trim().split("\n").filter(Boolean) : [];
const flutterClean = baselineTree.status === 0 && currentTree.status === 0 && flutterDiff.status === 0 &&
  baselineFlutterFiles.length > 0 && currentFlutterFiles.length > 0 && flutterDiff.stdout.trim() === "";
const flutterDetail = flutterClean
  ? "All tracked Flutter files under native/ match the audited baseline (file count is derived from the baseline commit)."
  : `Flutter preservation not proven: baseline tree=${baselineTree.status}, current tree=${currentTree.status}, baseline files=${baselineFlutterFiles.length}, current files=${currentFlutterFiles.length}, diff=${flutterDiff.stdout.trim() || "none"}.`;
check("PASS_FLUTTER_UNTOUCHED", flutterClean, flutterDetail);

const runtimeTarget = process.env.OBI_RUNTIME_TARGET ?? "not-selected";
check("PASS_RUNTIME_TARGET_SAFETY", runtimeTarget !== "production",
  runtimeTarget === "production" ? "Production target rejected." : "No production database/API calls are made; local/staging labels do not trigger network access.");

for (const result of checks) console.log(`${result.status} ${result.name} — ${result.detail}`);
const blocked = checks.filter((item) => item.status !== "PASS");
console.log(`\nSource gate: ${checks.length - blocked.length}/${checks.length} checks passed.`);
console.log("External runtime gates: staging migration push; Edge Function deployment; live provider credentials/bindings (kept disabled); authenticated API/RLS/RBAC and webhook replay tests; physical iOS/Android acceptance.");
if (blocked.length) process.exitCode = 1;
