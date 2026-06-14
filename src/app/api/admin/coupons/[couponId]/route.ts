import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { extractRequestMeta, requireAdminAccess } from "@/server/auth/rbac";
import { writeAuditLog } from "@/server/services/audit";
import { authJsonError, redirectWithStatus } from "../../_utils";

const updateSchema = z.object({
  isActive: z.coerce.boolean(),
  maxRedemptions: z.coerce.number().int().min(1).optional().nullable(),
  endsAt: z.string().optional().nullable()
});

export async function POST(req: Request, context: { params: Promise<{ couponId: string }> }) {
  const { couponId } = await context.params;
  const form = await req.formData();
  if (String(form.get("_action") || "") === "delete") return DELETE(req, context);

  try {
    const session = await requireAdminAccess();

    const existing = await prisma.discount.findUnique({ where: { id: couponId } });
    if (!existing) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

    const input = updateSchema.parse({
      isActive: form.get("isActive") === "on" || form.get("isActive") === "true",
      maxRedemptions: form.get("maxRedemptions") || null,
      endsAt: String(form.get("endsAt") || "") || null
    });

    const updated = await prisma.discount.update({
      where: { id: couponId },
      data: {
        isActive: input.isActive,
        maxRedemptions: input.maxRedemptions ?? null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null
      }
    });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "COUPON_UPDATE",
      entityType: "Discount",
      entityId: updated.id,
      before: { isActive: existing.isActive, maxRedemptions: existing.maxRedemptions },
      after: { isActive: updated.isActive, maxRedemptions: updated.maxRedemptions },
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/coupons");
  } catch (error) {
    return authJsonError(error);
  }
}

async function DELETE(req: Request, context: { params: Promise<{ couponId: string }> }) {
  try {
    const session = await requireAdminAccess();
    const { couponId } = await context.params;

    const existing = await prisma.discount.findUnique({ where: { id: couponId } });
    if (!existing) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

    await prisma.discount.delete({ where: { id: couponId } });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "COUPON_DELETE",
      entityType: "Discount",
      entityId: existing.id,
      before: { code: existing.code, type: existing.type, value: existing.value },
      after: null,
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/coupons");
  } catch (error) {
    return authJsonError(error);
  }
}
