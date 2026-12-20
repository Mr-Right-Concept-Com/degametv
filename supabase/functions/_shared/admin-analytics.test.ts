import { aggregatePlaybackAnalytics, type PlaybackSessionRow, type ScreeningAnalyticsRow } from "./admin-analytics.ts";
function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
const SCREENING_ID = "11111111-1111-4111-8111-111111111111";
const TICKET_ID = "22222222-2222-4222-8222-222222222222";
const session = (over: Partial<PlaybackSessionRow> = {}): PlaybackSessionRow => ({
  screening_id: SCREENING_ID, ticket_id: TICKET_ID,
  user_id: "33333333-3333-4333-8333-333333333333", country_code: "NG",
  started_at: "2026-12-20T10:00:00.000Z", last_seen_at: "2026-12-20T10:10:00.000Z",
  expires_at: "2026-12-20T11:00:00.000Z", revoked_at: null, ...over,
});
const screening = (over: Partial<ScreeningAnalyticsRow> = {}): ScreeningAnalyticsRow => ({
  id: SCREENING_ID, title: "CI live screening", event_type: "live",
  max_streams_per_ticket: 1, max_concurrent_streams: 2, ...over,
});
Deno.test("aggregates playback starts, distinct viewers and observed session duration", () => {
  const rows = [
    session(),
    session({ ticket_id: "44444444-4444-4444-8444-444444444444", user_id: "55555555-5555-4555-8555-555555555555" }),
  ];
  const result = aggregatePlaybackAnalytics(rows, rows, [screening()], Date.parse("2026-12-20T10:20:00.000Z"));
  assert(result.playbackStarts === 2, "playback starts should be counted");
  assert(result.uniqueViewers === 2, "unique authenticated viewers should be distinct");
  assert(result.activeSessions === 2, "active sessions should be counted");
  assert(result.meanSessionMinutes === 10, "mean duration should use observed heartbeat timestamps");
  assert(result.contentPerformance[0]?.plays === 2, "screening performance should aggregate its plays");
});
Deno.test("flags per-ticket concurrency and simultaneous cross-country sessions", () => {
  const rows = [session({ country_code: "NG" }), session({ user_id: "55555555-5555-4555-8555-555555555555", country_code: "GB" })];
  const result = aggregatePlaybackAnalytics(rows, rows, [screening()], Date.parse("2026-12-20T10:20:00.000Z"));
  assert(result.playbackIntegrity.overTicketConcurrency.length === 1, "over-limit ticket should be flagged");
  assert(result.playbackIntegrity.multiCountry.length === 1, "cross-country sessions should be a review signal");
  assert(result.playbackIntegrity.overScreeningConcurrency.length === 0, "screening at its configured limit should not be flagged");
  assert(result.playbackIntegrity.flaggedTickets === 1, "ticket flags should be deduplicated");
});
Deno.test("does not invent concurrency limits when the screening has no configured limits", () => {
  const rows = [session(), session({ country_code: "NG" })];
  const result = aggregatePlaybackAnalytics(rows, rows, [screening({ max_streams_per_ticket: null, max_concurrent_streams: null })], Date.parse("2026-12-20T10:20:00.000Z"));
  assert(result.playbackIntegrity.overTicketConcurrency.length === 0, "missing ticket limits must not be guessed");
  assert(result.playbackIntegrity.overScreeningConcurrency.length === 0, "missing screening limits must not be guessed");
});
