import { describe, expect, it } from "vitest";
import { searchQuerySchema } from "@/server/services/search/schema";

describe("searchQuerySchema", () => {
  it("parses default pagination and sort", () => {
    const parsed = searchQuerySchema.parse({ q: "tee" });

    expect(parsed.page).toBe(0);
    expect(parsed.pageSize).toBe(12);
    expect(parsed.sort).toBe("relevance");
  });

  it("rejects invalid min/max ranges", () => {
    const parsed = searchQuerySchema.safeParse({ minPriceCents: "200", maxPriceCents: "100" });

    expect(parsed.success).toBe(false);
  });
});
