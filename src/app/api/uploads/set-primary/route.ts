import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { extractRequestMeta } from "@/server/auth/rbac";
import { MediaError, setPrimaryProductMedia } from "@/server/services/media/service";

export async function POST(request: Request) {
  try {
    const meta = extractRequestMeta(request);
    const payload = await request.json();
    const result = await setPrimaryProductMedia(payload, meta);
    return NextResponse.json(result, { status: 200 });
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
