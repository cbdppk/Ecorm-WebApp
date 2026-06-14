import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { extractRequestMeta, requireInventoryAccess } from "@/server/auth/rbac";
import { writeAuditLog } from "@/server/services/audit";
import { authJsonError, redirectWithStatus } from "../../../_utils";

const statusSchema = z.object({
  status: z.enum([
    "CREATED",
    "PAYMENT_PENDING",
    "PAID",
    "FULFILLING",
    "SHIPPED",
    "DELIVERED",
    "CANCELED",
    "REFUNDED"
  ])
});

export async function POST(req: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const session = await requireInventoryAccess();
    const { orderId } = await context.params;
    const form = await req.formData();
    const input = statusSchema.parse({ status: String(form.get("status") || "") });

    const existing = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const updated = await prisma.order.update({ where: { id: orderId }, data: { status: input.status } });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "ORDER_STATUS_CHANGE",
      entityType: "Order",
      entityId: updated.id,
      before: { id: existing.id, status: existing.status },
      after: { id: updated.id, status: updated.status },
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, `/admin/orders/${orderId}`);
  } catch (error) {
    return authJsonError(error);
  }
}
