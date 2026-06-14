import { NextResponse } from "next/server";
import { extractRequestMeta } from "@/server/auth/rbac";
import { MediaError, deleteProductMedia } from "@/server/services/media/service";

export async function DELETE(_: Request, context: { params: Promise<{ imageId: string }> }) {
  try {
    const meta = extractRequestMeta(_);
    const params = await context.params;
    const result = await deleteProductMedia({ imageId: params.imageId }, meta);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof MediaError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
