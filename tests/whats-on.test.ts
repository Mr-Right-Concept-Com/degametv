import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { toWhatsOnItems, WhatsOnOutput, type WhatsOnRow } from "../src/lib/api-schemas/whats-on.ts";

const row = (over: Partial<WhatsOnRow>): WhatsOnRow => ({
  id: "0b0e6c1e-6f0a-4a57-9a65-3a7f6b1f2c11",
  slug: "premiere",
  title: "Premiere",
  poster_url: null,
  banner_url: null,
  screening_date: "2027-01-02T19:00:00+01:00",
  live_started_at: null,
  live_ended_at: null,
  age_rating: null,
  duration: null,
  ...over,
});

describe("toWhatsOnItems", () => {
  it("puts a live event before an earlier upcoming one", () => {
    const items = toWhatsOnItems([
      row({ id: "0b0e6c1e-6f0a-4a57-9a65-3a7f6b1f2c11", title: "Upcoming" }),
      row({ id: "1b0e6c1e-6f0a-4a57-9a65-3a7f6b1f2c12", title: "Live", live_started_at: "2027-01-03T18:00:00Z" }),
    ]);
    assert.deepEqual(items.map((item) => item.title), ["Live", "Upcoming"]);
    assert.equal(items[0].isLive, true);
  });

  it("does not call an ended broadcast live", () => {
    const [item] = toWhatsOnItems([row({ live_started_at: "2027-01-02T18:00:00Z", live_ended_at: "2027-01-02T20:00:00Z" })]);
    assert.equal(item.isLive, false);
  });

  it("drops rows without an id or title and never exposes a price", () => {
    const items = toWhatsOnItems([row({ id: null }), row({ title: null }), row({})]);
    assert.equal(items.length, 1);
    assert.equal(Object.keys(items[0]).some((key) => /price|currency/i.test(key)), false);
    assert.equal(WhatsOnOutput.parse({ items, past: [] }).items[0].startsAt, "2027-01-02T18:00:00.000Z");
  });
});
