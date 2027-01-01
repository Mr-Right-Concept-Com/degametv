import assert from "node:assert/strict";
import test from "node:test";
import { aggregatePlaybackAnalytics, getAnalyticsWindowStart, type PlaybackSessionRow } from "./admin-analytics-overview.ts";

const session = (ticket_id: string, user_id: string, country_code: string | null): PlaybackSessionRow => ({
  screening_id: "11111111-1111-4111-8111-111111111111",
  ticket_id,
  user_id,
  country_code,
  started_at: "2027-01-01T10:00:00.000Z",
  last_seen_at: "2027-01-01T10:12:00.000Z",
});

test("analytics range windows are deterministic and bounded", () => {
  assert.equal(getAnalyticsWindowStart("24h", new Date("2027-01-01T12:00:00.000Z")), "2026-12-31T12:00:00.000Z");
  assert.equal(getAnalyticsWindowStart("7d", new Date("2027-01-08T00:00:00.000Z")), "2027-01-01T00:00:00.000Z");
});

test("playback analytics aggregates viewers, active sessions and concurrency anomalies", () => {
  const screeningId = "11111111-1111-4111-8111-111111111111";
  const ticketA = "22222222-2222-4222-8222-222222222222";
  const ticketB = "33333333-3333-4333-8333-333333333333";
  const userA = "44444444-4444-4444-8444-444444444444";
  const userB = "55555555-5555-4555-8555-555555555555";
  const windowRows = [session(ticketA, userA, "US"), session(ticketA, userA, "GB"), session(ticketB, userB, "US")];
  const result = aggregatePlaybackAnalytics(windowRows, windowRows, [{
    id: screeningId, title: "Real screening", event_type: "premiere", max_streams_per_ticket: 1, max_concurrent_streams: 2,
  }]);
  assert.deepEqual(result.contentPerformance, [{
    screeningId, title: "Real screening", eventType: "premiere", plays: 3, uniqueViewers: 2, activeSessions: 3,
  }]);
  assert.equal(result.playbackIntegrity.activeSessions, 3);
  assert.equal(result.playbackIntegrity.flaggedTickets, 1);
  assert.equal(result.playbackIntegrity.flaggedScreenings, 1);
  assert.equal(result.playbackIntegrity.overTicketConcurrency[0]?.ticketId, ticketA);
  assert.equal(result.playbackIntegrity.overScreeningConcurrency[0]?.screeningId, screeningId);
  assert.deepEqual(result.playbackIntegrity.multiCountry[0]?.countries, ["GB", "US"]);
  assert.equal(result.truncated, false);
});

test("Admin Analytics endpoint reads live data only behind authenticated administrator authorization", async () => {
  const { readFileSync } = await import("node:fs");
  const source = readFileSync(new URL("../admin-analytics-overview/index.ts", import.meta.url), "utf8");
  assert.match(source, /auth\.getUser\(\)/);
  assert.match(source, /hasPlatformAdminRole\(roles/);
  assert.match(source, /from\("profiles"\)/);
  assert.match(source, /from\("screening_tickets"\)/);
  assert.match(source, /from\("tickets"\)/);
  assert.match(source, /from\("screening_playback_sessions"\)/);
  assert.match(source, /from\("screenings"\)/);
  assert.match(source, /limit\(1000\)/);
  assert.match(source, /truncated/);
  assert.doesNotMatch(source, /new URL\("https:\/\//);
});

test("analytics truncation is set only when result limits actually omit rows", () => {
  const rows = Array.from({ length: 100 }, (_, index) => ({
    screening_id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    ticket_id: `10000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    user_id: `20000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    country_code: null,
    started_at: "2027-01-01T10:00:00.000Z",
    last_seen_at: "2027-01-01T10:01:00.000Z",
  }));
  const exactlyAtLimit = aggregatePlaybackAnalytics(rows, [], []);
  const beyondLimit = aggregatePlaybackAnalytics([...rows, { ...rows[0], screening_id: "30000000-0000-4000-8000-000000000001" }], [], []);
  assert.equal(exactlyAtLimit.truncated, false);
  assert.equal(beyondLimit.truncated, true);
  assert.equal(beyondLimit.contentPerformance.length, 100);
});
