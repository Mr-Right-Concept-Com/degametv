import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { toAccount } from "../src/lib/api-schemas/account.ts";
import { eventPhase, type EventRow } from "../src/lib/api-schemas/event.ts";
import { PassesOutput, toPasses, type PassRow } from "../src/lib/api-schemas/passes.ts";

const NOW = Date.parse("2027-01-02T12:00:00Z");
const EVENT_ID = "1b0e6c1e-6f0a-4a57-9a65-3a7f6b1f2c12";

const ticket = (over: Partial<PassRow>): PassRow => ({
  entitlement_id: "0b0e6c1e-6f0a-4a57-9a65-3a7f6b1f2c11",
  source_type: "live",
  screening_id: EVENT_ID,
  ticket_type: "live",
  payment_status: "paid",
  purchased_at: "2027-01-01T10:00:00Z",
  valid_until: null,
  entitlement_status: "active",
  is_active: true,
  ...over,
});

describe("toPasses", () => {
  it("never lists a ticket whose payment did not complete", () => {
    assert.deepEqual(toPasses([
      ticket({ payment_status: "pending" }),
      ticket({ payment_status: "failed" }),
      ticket({ source_type: "screening", payment_status: "pending" }),
    ], [], NOW), []);
  });

  it("keeps refunded and revoked passes visible without presenting them as active", () => {
    const passes = toPasses([
      ticket({ entitlement_status: "refunded", payment_status: "refunded" }),
      ticket({ entitlement_id: "2b0e6c1e-6f0a-4a57-9a65-3a7f6b1f2c13", entitlement_status: "revoked" }),
    ], [], NOW);
    assert.deepEqual(passes.map((pass) => pass.status), ["refunded", "revoked"]);
  });

  it("marks a pass expired when its canonical validity timestamp has elapsed", () => {
    const [expired] = toPasses([ticket({ valid_until: "2027-01-02T11:59:59Z" })], [], NOW);
    const [active] = toPasses([ticket({ valid_until: "2027-01-02T12:00:01Z" })], [], NOW);
    assert.deepEqual([expired.status, active.status], ["expired", "active"]);
  });

  it("keeps a paid future pass upcoming and omits ticket credentials", () => {
    const passes = toPasses(
      [ticket({})],
      [{ id: EVENT_ID, title: "Premiere", poster_url: null, screening_date: "2027-01-03T19:00:00Z" }],
      NOW,
    );
    const parsed = PassesOutput.parse({ passes });
    assert.equal(parsed.passes[0].eventTitle, "Premiere");
    assert.equal(parsed.passes[0].startsAt, "2027-01-03T19:00:00.000Z");
    assert.equal(parsed.passes[0].status, "upcoming");
    assert.equal(Object.hasOwn(parsed.passes[0], "ticket_code"), false);
    assert.equal(Object.hasOwn(parsed.passes[0], "watch_code"), false);
  });
});

const event = (over: Partial<EventRow>): EventRow => ({
  id: EVENT_ID,
  slug: null,
  title: "Premiere",
  description: null,
  poster_url: null,
  banner_url: null,
  screening_date: "2027-01-02T19:00:00Z",
  live_started_at: null,
  live_ended_at: null,
  live_replay_ready_at: null,
  cancelled_at: null,
  age_rating: null,
  duration: null,
  ...over,
});

describe("eventPhase", () => {
  it("shows a cancelled event as cancelled even while its broadcast timestamps say live", () => {
    assert.equal(eventPhase(event({ cancelled_at: "2027-01-01T00:00:00Z", live_started_at: "2027-01-02T11:00:00Z" }), NOW), "cancelled");
  });

  it("is live only between broadcast start and end", () => {
    assert.equal(eventPhase(event({ live_started_at: "2027-01-02T11:00:00Z" }), NOW), "live");
    assert.equal(eventPhase(event({ live_started_at: "2027-01-02T09:00:00Z", live_ended_at: "2027-01-02T11:00:00Z" }), NOW), "ended");
  });

  it("is upcoming before the start and ended once the start is more than 12 hours past", () => {
    assert.equal(eventPhase(event({}), NOW), "upcoming");
    assert.equal(eventPhase(event({ screening_date: "2027-01-01T23:00:00Z" }), NOW), "ended");
  });
});

describe("toAccount", () => {
  it("shows identity as verified only for the exact verified status", () => {
    const base = { display_name: null, full_name: null, email: null, avatar_url: null };
    assert.equal(toAccount({ ...base, kyc_status: "verified" }).identityVerified, true);
    assert.equal(toAccount({ ...base, kyc_status: "pending" }).identityVerified, false);
    assert.equal(toAccount(null).identityVerified, false);
  });
});
