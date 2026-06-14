/**
 * Distributed rate limiter using Upstash Redis REST API (no extra packages needed).
 * Falls back to a no-op in development when UPSTASH env vars are not set.
 *
 * Required env vars:
 *   UPSTASH_REDIS_REST_URL
 *   UPSTASH_REDIS_REST_TOKEN
 */

async function redisRateLimit(key: string, limit: number, windowMs: number): Promise<void> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    // Dev fallback — warn once and allow the request
    if (process.env.NODE_ENV !== "production") {
      console.warn("[rate-limit] Upstash not configured — rate limiting is DISABLED in dev.");
    } else {
      // In production with missing config, fail safe by blocking
      throw new Error("RATE_LIMITED");
    }
    return;
  }

  const windowSecs = Math.ceil(windowMs / 1000);
  const windowKey = `rl:${key}:${Math.floor(Date.now() / windowMs)}`;

  const res = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify([
      ["INCR", windowKey],
      ["EXPIRE", windowKey, windowSecs]
    ])
  });

  if (!res.ok) {
    // Log but fail open — don't break checkout if Redis is unavailable
    console.error("[rate-limit] Upstash request failed with status:", res.status);
    return;
  }

  const data = (await res.json()) as Array<{ result: number }>;
  const count = data[0]?.result ?? 0;

  if (count > limit) {
    throw new Error("RATE_LIMITED");
  }
}

export async function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<void> {
  await redisRateLimit(key, limit, windowMs);
}
