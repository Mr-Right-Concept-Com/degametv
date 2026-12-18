import { describe, expect, it } from "bun:test";

import { toAccount } from "@/lib/api-schemas/account";
import { eventPhase, type EventRow } from "@/lib/api-schemas/event";
import { PassesOutput, toPasses, type PassRow } from "@/lib/api-schemas/passes";

const NOW = Date.parse("2027-01-02T12:00:00Z");

const ticket = (over: Partial<PassRow>): PassRow => ({
  id: "0b0e6c1e-6f0a-4a57-9a65-3a7f6b1f2c11",
  screening_id: "1b0e6c1e-6f0a-4a57-9a65-3a7f6b1f2c12",
  ticket_kind: "live",
  payment_status: "completed",
  created_at: "2027-01-01T10:00:00+00:00",
  expires_at: null,
  refunded_at: null,
  ...over,
});

describe("toPasses", () => {
  it("never lists a ticket whose payment did not complete", () => {
    expect(toPasses([ticket({ payment_status: "pending" }), ticket({ payment_status: "failed" })], [], NOW)).toEqual([]);
  });

  it("keeps a refunded pass listed as refunded, not active", () => {
    const [pass] = toPasses([ticket({ refunded_at: "2027-01-01T11:00:00Z" })], [], NOW);
    expect(pass.status).toBe("refunded");
  });

  it("marks a pass past its expiry as expired and one before it as active", () => {
    const [expired] = toPasses([ticket({ expires_at: "2027-01-02T11:59:59Z" })], [], NOW);
    const [active] = toPasses([ticket({ expires_at: "2027-01-02T12:00:01Z" })], [], NOW);
    expect([expired.status, active.status]).toEqual(["expired", "active"]);
  });

  it("produces output the phone contract accepts, with the event's title attached", () => {
    const passes = toPasses(
      [ticket({})],
      [{ id: "1b0e6c1e-6f0a-4a57-9a65-3a7f6b1f2c12", title: "Premiere", poster_url: null, screening_date: "2027-01-03 19:00:00+00" }],
      NOW,
    );
    const parsed = PassesOutput.parse({ passes });
    expect(parsed.passes[0].eventTitle).toBe("Premiere");
    expect(parsed.passes[0]).not.toHaveProperty("watch_code");
  });
});

const event = (over: Partial<EventRow>): EventRow => ({
  id: "1b0e6c1e-6f0a-4a57-9a65-3a7f6b1f2c12",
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
    expect(eventPhase(event({ cancelled_at: "2027-01-01T00:00:00Z", live_started_at: "2027-01-02T11:00:00Z" }), NOW)).toBe("cancelled");
  });

  it("is live only between broadcast start and end", () => {
    expect(eventPhase(event({ live_started_at: "2027-01-02T11:00:00Z" }), NOW)).toBe("live");
    expect(eventPhase(event({ live_started_at: "2027-01-02T09:00:00Z", live_ended_at: "2027-01-02T11:00:00Z" }), NOW)).toBe("ended");
  });

  it("is upcoming before the start and ended once the start is more than 12 hours past", () => {
    expect(eventPhase(event({}), NOW)).toBe("upcoming");
    expect(eventPhase(event({ screening_date: "2027-01-01T23:00:00Z" }), NOW)).toBe("ended");
  });
});

describe("toAccount", () => {
  it("shows identity as verified only for the exact verified status", () => {
    const base = { display_name: null, full_name: null, email: null, avatar_url: null };
    expect(toAccount({ ...base, kyc_status: "verified" }).identityVerified).toBe(true);
    expect(toAccount({ ...base, kyc_status: "pending" }).identityVerified).toBe(false);
    expect(toAccount(null).identityVerified).toBe(false);
  });
});
