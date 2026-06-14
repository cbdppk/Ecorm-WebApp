type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

export type RateLimitDecision = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
};

export function applySlidingRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  nowMs = Date.now()
): RateLimitDecision {
  const current = buckets.get(key);

  if (!current || nowMs >= current.resetAt) {
    const resetAt = nowMs + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(limit - 1, 0),
      resetAt
    };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: current.resetAt
    };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: Math.max(limit - current.count, 0),
    resetAt: current.resetAt
  };
}

export function clearRateLimitBuckets() {
  buckets.clear();
}
