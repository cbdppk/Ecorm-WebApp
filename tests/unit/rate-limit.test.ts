import { beforeEach, describe, expect, it } from "vitest";
import { applySlidingRateLimit, clearRateLimitBuckets } from "@/server/services/search/rate-limit";

describe("applySlidingRateLimit", () => {
  beforeEach(() => {
    clearRateLimitBuckets();
  });

  it("allows requests under the limit", () => {
    const first = applySlidingRateLimit("key-a", 2, 10_000, 0);
    const second = applySlidingRateLimit("key-a", 2, 10_000, 1);

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
  });

  it("blocks requests over the limit", () => {
    applySlidingRateLimit("key-b", 1, 10_000, 0);
    const blocked = applySlidingRateLimit("key-b", 1, 10_000, 5);

    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("resets after the window", () => {
    applySlidingRateLimit("key-c", 1, 100, 0);
    const afterWindow = applySlidingRateLimit("key-c", 1, 100, 101);

    expect(afterWindow.allowed).toBe(true);
  });
});
