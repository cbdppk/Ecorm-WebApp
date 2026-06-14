import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { createUploadSignature, MediaError } from "@/server/services/media/service";
import { applySlidingRateLimit } from "@/server/services/search/rate-limit";
import {
  MEDIA_UPLOAD_SIGN_LIMIT_PER_MINUTE,
  MEDIA_UPLOAD_SIGN_WINDOW_MS
} from "@/server/services/media/constants";
import { extractRequestMeta } from "@/server/auth/rbac";

export async function POST(request: NextRequest) {
  const meta = extractRequestMeta(request);
  const key = meta.ip ?? "unknown";
  const rate = applySlidingRateLimit(
    `upload-sign:${key}`,
    MEDIA_UPLOAD_SIGN_LIMIT_PER_MINUTE,
    MEDIA_UPLOAD_SIGN_WINDOW_MS
  );

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many upload signature requests" },
      {
        status: 429,
        headers: {
          "Cache-Control": "private, no-store",
          "Retry-After": String(Math.max(Math.ceil((rate.resetAt - Date.now()) / 1000), 1))
        }
      }
    );
  }

  try {
    const payload = await request.json();
    const result = await createUploadSignature(payload);
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
        "X-RateLimit-Remaining": String(rate.remaining)
      }
    });
  } catch (error) {
    if (error instanceof MediaError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.issues.map((issue) => issue.message) },
        { status: 400 }
      );
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
