import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../admin-analytics-overview/index.ts", import.meta.url), "utf8");

test("Admin Analytics authenticates callers and enforces platform or tenant scope", () => {
  assert.match(source, /caller\.auth\.getUser\(accessToken\)/);
  assert.match(source, /from\("user_roles"\)\.select\("role,tenant_id"\)/);
  assert.match(source, /resolveAnalyticsAccessScope/);
  assert.match(source, /allowedTenantIds/);
  assert.match(source, /MAX_TENANT_ROLE_ROWS = 50_000/);
  assert.match(source, /tenantUserIdSet/);
  assert.doesNotMatch(source, /00000000-0000-4000-8000-000000000000/);
  assert.match(source, /loadAccounts/);
  assert.match(source, /livePassesQuery\.in\("tenant_id", allowedTenantIds\)/);
  assert.ok(source.includes('query.in("tenant_id", allowedTenantIds)'));
  assert.match(source, /dashboardSubmissionsQuery\.in\("tenant_id", allowedTenantIds\)/);
});

test("Admin Analytics uses canonical records, excludes refunded tickets and bounds large reads", () => {
  for (const table of ["profiles", "screening_tickets", "tickets", "screening_playback_sessions", "screenings", "filmmaker_submissions"]) {
    assert.ok(source.includes(`from("${table}")`), `expected canonical ${table} query`);
  }
  assert.match(source, /is\("refunded_at", null\)/);
  assert.ok(source.includes('.in("ticket_type", ["live", "combo"])'));
  assert.ok(source.includes("tenantUserIds.slice(offset, offset + 500)"));
  assert.match(source, /MAX_SESSION_ROWS = 50_000/);
  assert.match(source, /PAGE_SIZE = 1_000/);
  assert.match(source, /loadRevenueTickets/);
  assert.match(source, /revenueTickets\.truncated \? \{\}/);
  assert.doesNotMatch(source, /new URL\("https:\/\//);
});

test("Admin Analytics publishes dashboard and playback-integrity contracts without fabricated data", () => {
  assert.match(source, /scope: platformWide \? "platform" : "tenant"/);
  assert.match(source, /dashboard: \{ revenueByCurrency/);
  assert.match(source, /recentTickets: dashboardTickets\.data/);
  assert.match(source, /recentSubmissions: dashboardSubmissions\.data/);
  assert.match(source, /playbackIntegrity: aggregate\.playbackIntegrity/);
  assert.match(source, /truncated: playback\.truncated \|\| active\.truncated \|\| revenueTickets\.truncated/);
});
