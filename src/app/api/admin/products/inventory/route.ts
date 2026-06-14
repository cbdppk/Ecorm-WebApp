import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { extractRequestMeta, requireInventoryAccess } from "@/server/auth/rbac";
import { writeAuditLog } from "@/server/services/audit";
import { authJsonError, redirectWithStatus } from "../../_utils";

const inventoryAdjustSchema = z.object({
  variantId: z.string().min(6).max(64),
  delta: z.number().int().min(-10000).max(10000)
});

export async function POST(req: Request) {
  try {
    const session = await requireInventoryAccess();
    const form = await req.formData();

    const input = inventoryAdjustSchema.parse({
      variantId: String(form.get("variantId") || ""),
      delta: Number(form.get("delta") || 0)
    });

    const existing = await prisma.inventory.findUnique({ where: { variantId: input.variantId } });
    if (!existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const nextStock = existing.stockOnHand + input.delta;
    if (nextStock < existing.reserved) {
      return NextResponse.json(
        { error: "INVALID_STOCK", message: "stockOnHand cannot be less than reserved" },
        { status: 422 }
      );
    }

    const updated = await prisma.inventory.update({
      where: { variantId: input.variantId },
      data: { stockOnHand: nextStock }
    });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "INVENTORY_ADJUST",
      entityType: "Inventory",
      entityId: updated.variantId,
      before: {
        variantId: existing.variantId,
        stockOnHand: existing.stockOnHand,
        reserved: existing.reserved
      },
      after: {
        variantId: updated.variantId,
        stockOnHand: updated.stockOnHand,
        reserved: updated.reserved,
        delta: input.delta
      },
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/products");
  } catch (error) {
    return authJsonError(error);
  }
}
