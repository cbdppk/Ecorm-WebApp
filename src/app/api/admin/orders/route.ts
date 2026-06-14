import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdminAccess } from "@/server/auth/rbac";
import { authJsonError } from "../_utils";

export async function GET() {
  try {
    await requireAdminAccess();

    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: {
          select: { id: true, email: true, name: true }
        },
        items: {
          select: {
            id: true,
            qty: true,
            unitPriceCents: true,
            titleSnapshot: true
          }
        }
      }
    });

    return NextResponse.json({ orders });
  } catch (error) {
    return authJsonError(error);
  }
}
