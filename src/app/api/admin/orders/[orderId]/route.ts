import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdminAccess } from "@/server/auth/rbac";
import { authJsonError } from "../../_utils";

export async function GET(_req: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    await requireAdminAccess();
    const { orderId } = await context.params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: {
          select: { id: true, email: true, name: true }
        },
        items: {
          select: {
            id: true,
            qty: true,
            unitPriceCents: true,
            titleSnapshot: true,
            variantId: true
          }
        },
        payments: {
          select: {
            id: true,
            provider: true,
            status: true,
            amountCents: true,
            currency: true,
            createdAt: true
          }
        }
      }
    });

    if (!order) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    return authJsonError(error);
  }
}
