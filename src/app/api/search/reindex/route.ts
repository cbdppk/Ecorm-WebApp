import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/server/auth/rbac";
import { reindexBodySchema } from "@/server/services/search/schema";
import { indexProductsFromDatabase } from "@/server/services/search/indexer";
import { applySlidingRateLimit } from "@/server/services/search/rate-limit";

function getIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function POST(req: NextRequest) {
  await requireRole("ADMIN");

  const ip = getIp(req);
  const rate = applySlidingRateLimit(`search-reindex:${ip}`, 10, 60_000);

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

  const body = await req.json().catch(() => null);
  const parsed = reindexBodySchema.safeParse(body ?? {});

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid reindex payload", issues: parsed.error.flatten() },
      {
        status: 400,
        headers: {
          "Cache-Control": "private, no-store"
        }
      }
    );
  }

  const result = await indexProductsFromDatabase(parsed.data.full ? undefined : parsed.data.productId);

  return NextResponse.json(result, {
    status: 200,
    headers: {
      "Cache-Control": "private, no-store"
    }
  });
}
