import assert from "node:assert/strict";
import test from "node:test";
import { AdminAnalyticsOverviewSchema } from "./admin-analytics";

const response = {
  range: "30d",
  generatedAt: "2027-01-01T12:00:00.000Z",
  windowStart: "2026-12-02T12:00:00.000Z",
  truncated: false,
  scope: "platform",
  dashboard: {
    revenueByCurrency: { NGN: 12500 },
    totalTickets: 4,
    completedTickets: 3,
    totalScreenings: 2,
    recentTickets: [{
      id: "11111111-1111-4111-8111-111111111111",
      email: null,
      price: "12500",
      currency: "NGN",
      payment_status: "completed",
      screening: { title: "Premiere" },
    }],
    recentSubmissions: [],
    truncated: false,
  },
  summary: {
    newAccounts: 5,
    paidScreeningTickets: 3,
    livePassesIssued: 2,
    playbackStarts: 8,
    uniqueViewers: 6,
    activeSessions: 1,
    meanSessionMinutes: 12.5,
  },
  contentPerformance: [],
  playbackIntegrity: {
    activeSessions: 1,
    flaggedTickets: 0,
    flaggedScreenings: 0,
    overTicketConcurrency: [],
    overScreeningConcurrency: [],
    multiCountry: [],
  },
};

test("admin analytics schema accepts the complete deployed dashboard contract", () => {
  const parsed = AdminAnalyticsOverviewSchema.safeParse(response);
  assert.equal(parsed.success, true);
  if (parsed.success) {
    assert.equal(parsed.data.dashboard.revenueByCurrency.NGN, 12500);
    assert.equal(parsed.data.dashboard.recentTickets[0]?.price, 12500);
  }
});

test("admin analytics schema rejects incomplete dashboard and negative aggregates", () => {
  const { dashboard: _dashboard, ...incomplete } = response;
  assert.equal(AdminAnalyticsOverviewSchema.safeParse(incomplete).success, false);
  assert.equal(AdminAnalyticsOverviewSchema.safeParse({
    ...response,
    summary: { ...response.summary, paidScreeningTickets: -1 },
  }).success, false);
});
