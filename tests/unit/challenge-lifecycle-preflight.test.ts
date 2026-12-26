import assert from "node:assert/strict";
import test from "node:test";

import { isChallengeLifecyclePreflightValid } from "../../supabase/functions/_shared/challenge-lifecycle-preflight.ts";

const validCreate = {
  action: "create",
  title: "Community design challenge",
  slug: "community-design-challenge",
  challengeType: "judged",
  visibility: "public",
};

test("challenge preflight accepts a structurally valid create request", () => {
  assert.equal(isChallengeLifecyclePreflightValid(validCreate), true);
});

test("challenge preflight rejects malformed create fields before runtime imports", () => {
  assert.equal(
    isChallengeLifecyclePreflightValid({
      action: "create",
      title: "x",
      slug: "INVALID SLUG",
      challengeType: "not-a-type",
    }),
    false,
  );
});

test("challenge preflight rejects unknown actions and non-object payloads", () => {
  assert.equal(isChallengeLifecyclePreflightValid({ action: "admin_override" }), false);
  assert.equal(isChallengeLifecyclePreflightValid(null), false);
  assert.equal(isChallengeLifecyclePreflightValid([]), false);
});

test("challenge preflight rejects invalid optional create fields", () => {
  assert.equal(isChallengeLifecyclePreflightValid({ ...validCreate, pageId: "not-a-uuid" }), false);
  assert.equal(isChallengeLifecyclePreflightValid({ ...validCreate, endsAt: "not-a-date" }), false);
  assert.equal(isChallengeLifecyclePreflightValid({ ...validCreate, entryLimit: 0 }), false);
});
