export interface SignalingRateLimitOptions {
  capacity?: number;
  refillPerSecond?: number;
  now?: () => number;
}

export interface SignalingRateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

export interface SignalingMessageRateLimiter {
  consume(): SignalingRateLimitDecision;
}

export const DEFAULT_SIGNALING_RATE_LIMIT = Object.freeze({
  capacity: 60,
  refillPerSecond: 12,
});

export function createSignalingMessageRateLimiter(
  options: SignalingRateLimitOptions = {},
): SignalingMessageRateLimiter {
  const capacity = options.capacity ?? DEFAULT_SIGNALING_RATE_LIMIT.capacity;
  const refillPerSecond = options.refillPerSecond ?? DEFAULT_SIGNALING_RATE_LIMIT.refillPerSecond;
  const now = options.now ?? Date.now;

  if (!Number.isFinite(capacity) || capacity < 1) {
    throw new Error("Signaling rate-limit capacity must be a positive finite number.");
  }
  if (!Number.isFinite(refillPerSecond) || refillPerSecond <= 0) {
    throw new Error("Signaling rate-limit refill must be a positive finite number.");
  }

  let tokens = capacity;
  let lastRefillAt = now();

  return {
    consume(): SignalingRateLimitDecision {
      const currentTime = Math.max(lastRefillAt, now());
      const elapsedMs = currentTime - lastRefillAt;
      tokens = Math.min(capacity, tokens + (elapsedMs / 1_000) * refillPerSecond);
      lastRefillAt = currentTime;

      if (tokens < 1) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterMs: Math.ceil(((1 - tokens) / refillPerSecond) * 1_000),
        };
      }

      tokens -= 1;
      return {
        allowed: true,
        remaining: Math.floor(tokens),
        retryAfterMs: 0,
      };
    },
  };
}
