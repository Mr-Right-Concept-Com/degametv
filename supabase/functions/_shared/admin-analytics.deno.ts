import {
  aggregatePlaybackAnalytics,
  resolveAnalyticsAccessScope,
  type PlaybackSessionRow,
  type ScreeningAnalyticsRow,
} from "./admin-analytics.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const SCREENING_ID = "10000000-0000-4000-8000-000000000001";
const NOW = Date.parse("2026-12-26T10:20:00.000Z");

function playbackRow(
  id: string,
  userId: string | null,
  overrides: Partial<PlaybackSessionRow> = {},
): PlaybackSessionRow {
  return {
    screening_id: SCREENING_ID,
    ticket_id: `ticket-${id}`,
    user_id: userId,
    country_code: "NG",
    started_at: "2026-12-26T10:00:00.000Z",
    last_seen_at: "2026-12-26T10:10:00.000Z",
    expires_at: "2026-12-26T11:00:00.000Z",
    revoked_at: null,
    ...overrides,
  };
}

const screening: ScreeningAnalyticsRow = {
  id: SCREENING_ID,
  title: "Founding Live",
  event_type: "live",
  max_streams_per_ticket: 1,
  max_concurrent_streams: 2,
};

Deno.test("admin analytics grants platform scope only to an unscoped super administrator", () => {
  const scope = resolveAnalyticsAccessScope([
    { role: "platform_admin", tenant_id: "tenant-a" },
    { role: "super_admin", tenant_id: null },
  ]);
  assert(scope.kind === "platform", "an unscoped super administrator must have platform scope");
});

Deno.test("admin analytics confines scoped administrators to unique assigned tenants", () => {
  const scope = resolveAnalyticsAccessScope([
    { role: "platform_admin", tenant_id: "tenant-a" },
    { role: "super_admin", tenant_id: "tenant-b" },
    { role: "platform_admin", tenant_id: "tenant-a" },
    { role: "creator", tenant_id: "tenant-c" },
  ]);
  assert(scope.kind === "tenant", "scoped administrators must receive tenant scope");
  assert(scope.tenantIds.length === 2, "tenant scope must deduplicate repeated assignments");
  assert(scope.tenantIds.includes("tenant-a") && scope.tenantIds.includes("tenant-b"), "only assigned admin tenants must be returned");
});

Deno.test("admin analytics denies unscoped platform roles and non-administrators", () => {
  const unscopedPlatformAdmin = resolveAnalyticsAccessScope([{ role: "platform_admin", tenant_id: null }]);
  const nonAdmin = resolveAnalyticsAccessScope([
    { role: "creator", tenant_id: null },
    { role: "viewer", tenant_id: "tenant-a" },
  ]);
  const noRoles = resolveAnalyticsAccessScope([]);
  assert(unscopedPlatformAdmin.kind === "denied", "platform admin without an explicit tenant must fail closed");
  assert(nonAdmin.kind === "denied", "creator and viewer roles must not grant analytics access");
  assert(noRoles.kind === "denied", "missing role assignments must fail closed");
});

Deno.test("admin analytics aggregates playback starts, unique viewers and observed duration", () => {
  const rows = [
    playbackRow("session-1", "viewer-1"),
    playbackRow("session-2", "viewer-2"),
    playbackRow("session-3", "viewer-1"),
    playbackRow("session-anonymous", null),
  ];

  const result = aggregatePlaybackAnalytics(rows, rows.slice(0, 2), [screening], NOW);

  assert(result.playbackStarts === 4, "all playback starts must be counted");
  assert(result.uniqueViewers === 2, "anonymous sessions must not inflate unique viewers");
  assert(result.activeSessions === 2, "only the supplied active sessions must be counted");
  assert(
    result.meanSessionMinutes !== null && result.meanSessionMinutes > 0,
    "observed session duration must be included",
  );
});

Deno.test("admin analytics reports zero active sessions without discarding playback history", () => {
  const rows = [playbackRow("session-1", "viewer-1")];
  const result = aggregatePlaybackAnalytics(rows, [], [screening], NOW);

  assert(result.playbackStarts === 1, "historical playback must remain counted");
  assert(result.activeSessions === 0, "an empty active-session set must remain zero");
});
