²×hº×.¶Ø^•«-ãM4¡ýzãmÊ×¬ect(digitalReversedRetry.body.rewardResult.already_reversed).toBe(true);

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
