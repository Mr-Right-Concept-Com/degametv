import { test, expect, type APIRequestContext } from "@playwright/test";

const supabaseUrl = process.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const endpoint = supabaseUrl ? `${supabaseUrl}/functions/v1/challenge-lifecycle` : null;
const organizerToken = process.env.DEGAME_J16_ORGANIZER_ACCESS_TOKEN;
const entrantToken = process.env.DEGAME_J16_ENTRANT_ACCESS_TOKEN;
const secondEntrantToken = process.env.DEGAME_J16_SECOND_ENTRANT_ACCESS_TOKEN;
const judgeToken = process.env.DEGAME_J16_JUDGE_ACCESS_TOKEN;
const judgeUserId = process.env.DEGAME_J16_JUDGE_USER_ID;
const walletReady = process.env.DEGAME_J16_WALLET_READY === "true";
const fixtureReady = Boolean(endpoint && organizerToken && entrantToken && secondEntrantToken && judgeToken && judgeUserId && walletReady);

type ApiResult = { status: number; body: Record<string, unknown> };

async function call(
  request: APIRequestContext,
  token: string,
  data: Record<string, unknown>,
): Promise<ApiResult> {
  const response = await request.post(endpoint!, {
    headers: { Authorization: `Bearer ${token}` },
    data,
  });
  return { status: response.status(), body: await response.json() };
}

test.describe("J16 challenge lifecycle — authenticated staging E2E", () => {
  test.skip(
    !fixtureReady,
    "Requires an isolated non-production Supabase project and four real test-user sessions; wallet test entrant must have a funded canonical wallet account. No fixtures or credentials are fabricated.",
  );

  test("runs organizer, entrant, judge, ranking and wallet reward lifecycle", async ({ request }) => {
    const suffix = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
    const slug = `j16-e2e-${suffix}`;
    const created = await call(request, organizerToken!, {
      action: "create",
      title: `J16 E2E ${suffix}`,
      slug,
      challengeType: "judged",
      entryLimit: 1,
      currency: "NGN",
    });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const challengeId = created.body.challenge.id as string;
    expect(challengeId).toBeTruthy();

    const invalidClose = await call(request, organizerToken!, { action: "close", challengeId });
    expect(invalidClose.status).toBe(409);

    const published = await call(request, organizerToken!, { action: "publish", challengeId });
    expect(published.status, JSON.stringify(published.body)).toBe(200);
    expect(published.body.challenge.status).toBe("open");

    const entered = await call(request, entrantToken!, { action: "enter", challengeId });
    expect(entered.status, JSON.stringify(entered.body)).toBe(201);
    const entryId = entered.body.entry.id as string;

    const duplicateEntry = await call(request, entrantToken!, { action: "enter", challengeId });
    expect(duplicateEntry.status).toBe(409);

    const overLimit = await call(request, secondEntrantToken!, { action: "enter", challengeId });
    expect(overLimit.status).toBe(409);

    const submitted = await call(request, entrantToken!, {
      action: "submit",
      challengeId,
      entryId,
      submissionUrl: "https://example.invalid/j16-test-submission",
      description: "Automated isolated staging lifecycle submission.",
    });
    expect(submitted.status, JSON.stringify(submitted.body)).toBe(201);
    const submissionId = submitted.body.submission.id as string;

    const closed = await call(request, organizerToken!, { action: "close", challengeId });
    expect(closed.status, JSON.stringify(closed.body)).toBe(200);
    expect(closed.body.challenge.status).toBe("closed");

    const judging = await call(request, organizerToken!, { action: "start_judging", challengeId });
    expect(judging.status, JSON.stringify(judging.body)).toBe(200);
    expect(judging.body.challenge.status).toBe("judging");

    const invited = await call(request, organizerToken!, {
      action: "invite_judge",
      challengeId,
      judgeUserId,
    });
    expect(invited.status, JSON.stringify(invited.body)).toBe(201);

    const accepted = await call(request, judgeToken!, { action: "accept_judge", challengeId });
    expect(accepted.status, JSON.stringify(accepted.body)).toBe(200);

    const scored = await call(request, judgeToken!, {
      action: "score",
      submissionId,
      score: 95,
      rubric: { quality: 95 },
      feedback: "Automated staging score.",
    });
    expect(scored.status, JSON.stringify(scored.body)).toBe(200);

    const selfScore = await call(request, entrantToken!, { action: "score", submissionId, score: 100 });
    expect(selfScore.status).toBe(403);

    const dispute = await call(request, entrantToken!, {
      action: "dispute",
      challengeId,
      entryId,
      reason: "Request a documented review of the published judging score.",
      evidence: [],
    });
    expect(dispute.status, JSON.stringify(dispute.body)).toBe(201);

    const blockedResults = await call(request, organizerToken!, { action: "publish_results", challengeId });
    expect(blockedResults.status).toBe(409);

    const resolved = await call(request, organizerToken!, {
      action: "resolve_dispute",
      disputeId: dispute.body.dispute.id,
      outcome: "rejected",
      resolution: "The submitted score and rubric were reviewed and upheld.",
    });
    expect(resolved.status, JSON.stringify(resolved.body)).toBe(200);

    const results = await call(request, organizerToken!, { action: "publish_results", challengeId });
    expect(results.status, JSON.stringify(results.body)).toBe(200);
    expect(results.body.results).toHaveLength(1);
    expect(results.body.results[0].entry_id).toBe(entryId);
    expect(results.body.results[0].rank).toBe(1);

    const publishRetry = await call(request, organizerToken!, { action: "publish_results", challengeId });
    expect(publishRetry.status, JSON.stringify(publishRetry.body)).toBe(200);
    expect(publishRetry.body.alreadyPublished).toBe(true);

    const reward = await call(request, organizerToken!, {
      action: "create_reward",
      challengeId,
      entryId,
      rewardType: "wallet_credit",
      amountMinor: 100,
      currency: "NGN",
      description: "J16 E2E wallet reward.",
    });
    expect(reward.status, JSON.stringify(reward.body)).toBe(201);
    const rewardId = reward.body.reward.id as string;

    const fulfilled = await call(request, organizerToken!, { action: "fulfill_reward", challengeId, rewardId });
    expect(fulfilled.status, JSON.stringify(fulfilled.body)).toBe(200);
    const fulfilledRetry = await call(request, organizerToken!, { action: "fulfill_reward", challengeId, rewardId });
    expect(fulfilledRetry.status, JSON.stringify(fulfilledRetry.body)).toBe(200);

    const reversed = await call(request, organizerToken!, {
      action: "reverse_reward",
      challengeId,
      rewardId,
      reason: "Automated E2E compensation verification.",
    });
    expect(reversed.status, JSON.stringify(reversed.body)).toBe(200);
    const reversedRetry = await call(request, organizerToken!, {
      action: "reverse_reward",
      challengeId,
      rewardId,
      reason: "Automated E2E compensation verification.",
    });
    expect(reversedRetry.status, JSON.stringify(reversedRetry.body)).toBe(200);

    const digitalReward = await call(request, organizerToken!, {
      action: "create_reward",
      challengeId,
      entryId,
      rewardType: "digital",
      description: "J16 E2E digital reward delivery.",
    });
    expect(digitalReward.status, JSON.stringify(digitalReward.body)).toBe(201);
    const digitalRewardId = digitalReward.body.reward.id as string;
    const digitalFulfilled = await call(request, organizerToken!, {
      action: "fulfill_reward",
      challengeId,
      rewardId: digitalRewardId,
      fulfillmentReference: `e2e-delivery-${suffix}`,
      fulfillmentNote: "Delivered to the staging recipient using the test delivery process.",
    });
    expect(digitalFulfilled.status, JSON.stringify(digitalFulfilled.body)).toBe(200);
    expect(digitalFulfilled.body.rewardResult.already_fulfilled).toBe(false);
    const digitalRetry = await call(request, organizerToken!, {
      action: "fulfill_reward",
      challengeId,
      rewardId: digitalRewardId,
      fulfillmentReference: `e2e-delivery-${suffix}`,
    });
    expect(digitalRetry.status, JSON.stringify(digitalRetry.body)).toBe(200);
    expect(digitalRetry.body.rewardResult.already_fulfilled).toBe(true);

    const digitalReversed = await call(request, organizerToken!, {
      action: "reverse_reward", challengeId, rewardId: digitalRewardId,
      reason: "Revoke digital reward access after cancellation.",
      disposition: "digital_access_revoked", operationalReference: `e2e-revoke-${suffix}`,
    });
    expect(digitalReversed.status, JSON.stringify(digitalReversed.body)).toBe(200);
    expect(digitalReversed.body.rewardResult.already_reversed).toBe(false);
    const digitalReversedRetry = await call(request, organizerToken!, {
      action: "reverse_reward", challengeId, rewardId: digitalRewardId,
      reason: "Revoke digital reward access after cancellation.",
      disposition: "digital_access_revoked", operationalReference: `e2e-revoke-${suffix}`,
    });
    expect(digitalReversedRetry.status, JSON.stringify(digitalReversedRetry.body)).toBe(200);
    expect(digitalReversedRetry.body.rewardResult.already_reversed).toBe(true);

    const physicalReward = await call(request, organizerToken!, {
      action: "create_reward", challengeId, entryId, rewardType: "physical",
      description: "J16 E2E physical reward return.",
    });
    expect(physicalReward.status, JSON.stringify(physicalReward.body)).toBe(201);
    const physicalRewardId = physicalReward.body.reward.id as string;
    const physicalFulfilled = await call(request, organizerToken!, {
      action: "fulfill_reward", challengeId, rewardId: physicalRewardId,
      fulfillmentReference: `e2e-physical-delivery-${suffix}`,
      fulfillmentNote: "Physical reward delivered to the staging recipient.",
    });
    expect(physicalFulfilled.status, JSON.stringify(physicalFulfilled.body)).toBe(200);
    const physicalReversed = await call(request, organizerToken!, {
      action: "reverse_reward", challengeId, rewardId: physicalRewardId,
      reason: "Physical item return inspected and confirmed.",
      disposition: "return_confirmed", operationalReference: `e2e-return-${suffix}`,
    });
    expect(physicalReversed.status, JSON.stringify(physicalReversed.body)).toBe(200);
    expect(physicalReversed.body.rewardResult.already_reversed).toBe(false);

    const pointsReward = await call(request, organizerToken!, {
      action: "create_reward", challengeId, entryId, rewardType: "loyalty_points", points: 50,
      description: "J16 E2E loyalty points reward.",
    });
    expect(pointsReward.status, JSON.stringify(pointsReward.body)).toBe(201);
    const pointsRewardId = pointsReward.body.reward.id as string;
    const pointsFulfilled = await call(request, organizerToken!, {
      action: "fulfill_reward", challengeId, rewardId: pointsRewardId,
      fulfillmentNote: "Loyalty points credited to the canonical points ledger.",
    });
    expect(pointsFulfilled.status, JSON.stringify(pointsFulfilled.body)).toBe(200);
    expect(pointsFulfilled.body.rewardResult.points_ledger_id).toBeTruthy();
    const pointsRetry = await call(request, organizerToken!, {
      action: "fulfill_reward", challengeId, rewardId: pointsRewardId,
    });
    expect(pointsRetry.status, JSON.stringify(pointsRetry.body)).toBe(200);
    expect(pointsRetry.body.rewardResult.already_fulfilled).toBe(true);
    const pointsReversed = await call(request, organizerToken!, {
      action: "reverse_reward", challengeId, rewardId: pointsRewardId,
      reason: "Authenticated staging loyalty reward reversal.",
    });
    expect(pointsReversed.status, JSON.stringify(pointsReversed.body)).toBe(200);
    const pointsReversedRetry = await call(request, organizerToken!, {
      action: "reverse_reward", challengeId, rewardId: pointsRewardId,
      reason: "Authenticated staging loyalty reward reversal.",
    });
    expect(pointsReversedRetry.status, JSON.stringify(pointsReversedRetry.body)).toBe(200);
    expect(pointsReversedRetry.body.rewardResult.already_reversed).toBe(true);
  });
});
