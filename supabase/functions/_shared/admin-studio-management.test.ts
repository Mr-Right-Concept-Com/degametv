import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  hasPlatformAdminRole,
  mapCreatorActionFailure,
  toCreatorAccountSummary,
  toStudioApplicationSummary,
} from "./admin-studio-management.ts";

test("creator account listing accepts only platform administrator roles", () => {
  assert.equal(hasPlatformAdminRole([{ role: "super_admin" }]), true);
  assert.equal(hasPlatformAdminRole([{ role: "platform_admin" }]), true);
  assert.equal(hasPlatformAdminRole([{ role: "moderator" }]), false);
  assert.equal(hasPlatformAdminRole([{ role: "creator" }, { role: "viewer" }]), false);
  assert.equal(hasPlatformAdminRole([]), false);
});

test("creator summaries expose only management fields and derived business evidence", () => {
  const result = toCreatorAccountSummary({
    id: "account-1", user_id: "user-1", tier: "business", status: "approved",
    verification_status: "APPROVED", entity_type: "business", company_name: "Example Studio",
    rights_declared: true, cac_doc_path: "private/user-1/cac.pdf", instant_live_enabled: false,
    created_at: "2026-12-31T00:00:00.000Z",
  });
  assert.equal(result.business_evidence_complete, true);
  assert.equal("cac_doc_path" in result, false);
  assert.deepEqual(Object.keys(result).sort(), [
    "business_evidence_complete", "company_name", "created_at", "entity_type", "id",
    "instant_live_enabled", "rights_declared", "status", "tier", "user_id", "verification_status",
  ].sort());
});

test("Studio application summaries return temporary document URLs, never storage paths or full payout/tax secrets", () => {
  const result = toStudioApplicationSummary({
    id: "account-2", user_id: "user-2", tier: "business", company_name: "Example Studio",
    cac_number: "RC12345", tax_identifier_suffix: "6789", payout_bank_suffix: "4321",
    payout_account_name: "Example Studio Ltd", base_currency: "NGN", bank_name: "Example Bank",
    cac_doc_path: "private/user-2/cac.pdf", rights_declared: true, seats: 5,
    status: "pending", created_at: "2026-12-31T00:00:00.000Z", review_notes: null,
  }, { full_name: "Example Owner", email: "owner@example.test" }, "https://storage.example/signed-cac");
  assert.equal(result.cac_document_url, "https://storage.example/signed-cac");
  assert.equal(result.cac_document_available, true);
  assert.equal("cac_doc_path" in result, false);
  assert.equal("bank_account_number" in result, false);
  assert.equal("tax_id" in result, false);
  assert.equal(result.payout_bank_suffix, "4321");
});

test("all Admin studio-account readers use the authenticated server boundary", () => {
  const paths = [
    "../../../src/pages/admin/filmmaker/CreatorManagement.tsx",
    "../../../src/pages/admin/StudioApplications.tsx",
    "../../../src/pages/admin/Payouts.tsx",
    "../../../src/pages/admin/Godmode.tsx",
  ];
  for (const path of paths) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(source, /admin-studio-management/);
    assert.doesNotMatch(source, /from\(['"]studio_accounts['"]\)/);
  }
});

test("Payouts uses the audited Studio review RPC rather than direct status mutation", () => {
  const source = readFileSync(new URL("../../../src/pages/admin/Payouts.tsx", import.meta.url), "utf8");
  assert.match(source, /review_studio_account/);
  assert.doesNotMatch(source, /from\(['"]studio_accounts['"]\)\.update/);
  assert.match(source, /reason\.trim\(\)\.length < 10/);
});


test("creator action failures expose stable authorization, validation, state and availability codes", () => {
  assert.deepEqual(mapCreatorActionFailure("platform_admin_required", "42501"), { status: 403, code: "ADMIN_ACTION_FORBIDDEN" });
  assert.deepEqual(mapCreatorActionFailure("admin_reason_required", "22023"), { status: 400, code: "CREATOR_ACTION_INVALID" });
  assert.deepEqual(mapCreatorActionFailure("creator_not_approvable_from_current_state", "23514"), { status: 409, code: "CREATOR_STATE_CONFLICT" });
  assert.deepEqual(mapCreatorActionFailure("creator_account_not_found", "P0002"), { status: 404, code: "CREATOR_RESOURCE_NOT_FOUND" });
  assert.deepEqual(mapCreatorActionFailure("unexpected database failure", "XX000"), { status: 503, code: "CREATOR_ACTION_UNAVAILABLE" });
  assert.deepEqual(mapCreatorActionFailure("self_review_forbidden"), { status: 403, code: "CREATOR_SELF_ACTION_FORBIDDEN" });
  assert.deepEqual(mapCreatorActionFailure("creator_identity_role_required"), { status: 409, code: "CREATOR_IDENTITY_REQUIRED" });
  assert.deepEqual(mapCreatorActionFailure("business_document_missing"), { status: 409, code: "CREATOR_BUSINESS_DOCUMENT_MISSING" });
  assert.deepEqual(mapCreatorActionFailure("review_reason_required"), { status: 400, code: "CREATOR_ACTION_INVALID" });
});

test("creator and Studio mutations use the authenticated admin Edge Function boundary", () => {
  const studio = readFileSync(new URL("../../../src/pages/admin/StudioApplications.tsx", import.meta.url), "utf8");
  const creator = readFileSync(new URL("../../../src/pages/admin/filmmaker/CreatorManagement.tsx", import.meta.url), "utf8");
  const endpoint = readFileSync(new URL("../admin-studio-management/index.ts", import.meta.url), "utf8");
  assert.match(studio, /runCreatorAdminAction\(\{ action: 'review_studio_application'/);
  assert.doesNotMatch(studio, /supabase\.rpc\(['"]review_studio_account/);
  assert.match(creator, /runCreatorAdminAction\(payload\)/);
  assert.doesNotMatch(creator, /const rpc = supabase\.rpc/);
  for (const action of ["review_studio_application", "manage_creator", "moderate_creator_content", "set_creator_live_permission"]) {
    assert.match(endpoint, new RegExp(`action: z\\.literal\\("${action}"\\)`));
  }
  assert.match(endpoint, /caller\.rpc\("admin_manage_creator"/);
  assert.match(endpoint, /caller\.rpc\("admin_moderate_creator_content"/);
  assert.match(endpoint, /caller\.rpc\("admin_set_creator_live_permission"/);
});

test("Creator Management content reads stay behind the admin service-role boundary", () => {
  const creator = readFileSync(new URL("../../../src/pages/admin/filmmaker/CreatorManagement.tsx", import.meta.url), "utf8");
  const endpoint = readFileSync(new URL("../admin-studio-management/index.ts", import.meta.url), "utf8");
  assert.match(creator, /action: 'list_creator_content'/);
  assert.doesNotMatch(creator, /supabase\.from\(['"]content['"]\)/);
  assert.match(endpoint, /action: z\.literal\("list_creator_content"\)/);
  assert.match(endpoint, /admin\.from\("content"\)/);
});

test("Live Operations reads use the server-side admin boundary and report bounded results", () => {
  const live = readFileSync(new URL("../../../src/pages/admin/live/StreamManagement.tsx", import.meta.url), "utf8");
  const endpoint = readFileSync(new URL("../admin-studio-management/index.ts", import.meta.url), "utf8");
  assert.match(live, /action: 'list_live_operations'/);
  assert.doesNotMatch(live, /supabase\.from\(['"]live_streams['"]\)/);
  assert.doesNotMatch(live, /supabase\.from\(['"]tickets['"]\)/);
  assert.match(endpoint, /action: z\.literal\("list_live_operations"\)/);
  assert.match(endpoint, /admin\.from\("live_streams"\)/);
  assert.match(endpoint, /admin\.from\("tickets"\)/);
  assert.match(endpoint, /truncated: totalStreams > streamLimit \|\| totalTickets > ticketLimit/);
});

test("live operations reads use the authenticated platform-admin service boundary", () => {
  const page = readFileSync(new URL("../../../src/pages/admin/live/StreamManagement.tsx", import.meta.url), "utf8");
  const endpoint = readFileSync(new URL("../admin-studio-management/index.ts", import.meta.url), "utf8");
  assert.match(page, /action: 'list_live_operations'/);
  assert.doesNotMatch(page, /supabase\.from\(['"](?:live_streams|tickets)['"]\)/);
  assert.match(endpoint, /action: z\.literal\("list_live_operations"\)/);
  assert.match(endpoint, /admin\.from\("live_streams"\)/);
  assert.match(endpoint, /admin\.from\("tickets"\)/);
  assert.match(endpoint, /caller\.auth\.getUser\(\)/);
  assert.match(endpoint, /hasPlatformAdminRole\(roles \?\? \[\]\)/);
  assert.match(endpoint, /streamLimit: z\.number\(\)\.int\(\)\.min\(1\)\.max\(1000\)/);
  assert.match(endpoint, /ticketLimit: z\.number\(\)\.int\(\)\.min\(1\)\.max\(10000\)/);
  assert.match(endpoint, /truncated: totalStreams > streamLimit \|\| totalTickets > ticketLimit/);
});
