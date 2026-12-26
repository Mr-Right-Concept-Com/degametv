import assert from "node:assert/strict";
import test from "node:test";

import { isChallengeLifecyclePreflightValid, isSubmissionOwnedByUser } from "../../supabase/functions/_shared/challenge-lifecycle-preflight.ts";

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

test("challenge preflight rejects submissions without a content source", () => {
  const identifiers = {
    action: "submit",
    challengeId: "11111111-1111-4111-8111-111111111111",
    entryId: "22222222-2222-4222-8222-222222222222",
  };
  assert.equal(isChallengeLifecyclePreflightValid(identifiers), false);
  assert.equal(isChallengeLifecyclePreflightValid({ ...identifiers, contentId: "33333333-3333-4333-8333-333333333333" }), true);
  assert.equal(isChallengeLifecyclePreflightValid({ ...identifiers, submissionUrl: "not-a-url" }), false);
});


test("challenge scoring blocks an entrant from scoring their own submission", () => {
  const userId = "11111111-1111-4111-8111-111111111111";
  assert.equal(isSubmissionOwnedByUser([{ entrant_user_id: userId }], userId), true);
  assert.equal(isSubmissionOwnedByUser([{ entrant_user_id: "22222222-2222-4222-8222-222222222222" }], userId), false);
  assert.equal(isSubmissionOwnedByUser({ entrant_user_id: userId }, userId), true);
  assert.equal(isSubmissionOwnedByUser([], userId), false);
});
