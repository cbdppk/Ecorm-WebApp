import { NextRequest, NextResponse } from "next/server";
import { searchQuerySchema } from "@/server/services/search/schema";
import { searchProducts } from "@/server/services/search/service";
import { applySlidingRateLimit } from "@/server/services/search/rate-limit";

function getIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function GET(req: NextRequest) {
  const ip = getIp(req);
  const rate = applySlidingRateLimit(`search:${ip}`, 60, 60_000);

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: {
          "Cache-Control": "private, no-store",
          "Retry-After": String(Math.max(Math.ceil((rate.resetAt - Date.now()) / 1000), 1))
        }
      }
    );
  }

  const parsed = searchQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams.entries()));

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid search query",
        issues: parsed.error.flatten()
      },
      {
        status: 400,
        headers: {
          "Cache-Control": "private, no-store"
        }
      }
    );
  }

  const results = await searchProducts(parsed.data);

  return NextResponse.json(results, {
    status: 200,
    headers: {
      // This endpoint is not personalized and can be safely cached by shared CDNs.
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      "X-RateLimit-Remaining": String(rate.remaining)
    }
  });
}
