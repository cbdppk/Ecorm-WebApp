import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/server/auth/session";
import { refundOrder } from "@/server/services/payments/refunds";

const inputSchema = z.object({
  reason: z.string().trim().max(300).optional()
});

export async function POST(req: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const session = await getSession();
    if (!session || (!session.roles.includes("ADMIN") && !session.roles.includes("OPS"))) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const { orderId } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = inputSchema.parse(body);

    const hdrs = await headers();
    const result = await refundOrder({
      orderId,
      actorUserId: session.userId,
      reason: parsed.reason,
      ip: hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? undefined,
      userAgent: hdrs.get("user-agent") ?? undefined
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Refund failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
