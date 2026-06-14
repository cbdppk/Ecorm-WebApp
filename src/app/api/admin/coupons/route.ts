import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { extractRequestMeta, requireAdminAccess } from "@/server/auth/rbac";
import { writeAuditLog } from "@/server/services/audit";
import { authJsonError, redirectWithStatus } from "../_utils";

const createCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[A-Z0-9_-]+$/, "Code must be uppercase letters, numbers, hyphens, or underscores")
    .transform((v) => v.toUpperCase()),
  type: z.enum(["PERCENT", "FIXED"]),
  value: z.coerce.number().int().min(1).max(10_000_000),
  minOrderCents: z.coerce.number().int().min(0).optional().nullable(),
  maxDiscount: z.coerce.number().int().min(0).optional().nullable(),
  maxRedemptions: z.coerce.number().int().min(1).optional().nullable(),
  startsAt: z.string().optional().nullable(),
  endsAt: z.string().optional().nullable(),
  isActive: z.coerce.boolean().default(true)
});

export async function GET() {
  try {
    await requireAdminAccess();
    const coupons = await prisma.discount.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { orders: true } } }
    });
    return NextResponse.json({ coupons });
  } catch (error) {
    return authJsonError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAdminAccess();
    const form = await req.formData();

    const raw = {
      code: String(form.get("code") || ""),
      type: String(form.get("type") || "PERCENT"),
      value: form.get("value"),
      minOrderCents: form.get("minOrderCents") || null,
      maxDiscount: form.get("maxDiscount") || null,
      maxRedemptions: form.get("maxRedemptions") || null,
      startsAt: String(form.get("startsAt") || "") || null,
      endsAt: String(form.get("endsAt") || "") || null,
      isActive: form.get("isActive") === "on" || form.get("isActive") === "true"
    };

    const input = createCouponSchema.parse(raw);

    const existing = await prisma.discount.findFirst({ where: { code: input.code } });
    if (existing) {
      return NextResponse.json({ error: "CODE_TAKEN", message: "That code is already in use." }, { status: 409 });
    }

    const created = await prisma.discount.create({
      data: {
        code: input.code,
        type: input.type,
        value: input.value,
        minOrderCents: input.minOrderCents ?? null,
        maxDiscount: input.maxDiscount ?? null,
        maxRedemptions: input.maxRedemptions ?? null,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        isActive: input.isActive
      }
    });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "COUPON_CREATE",
      entityType: "Discount",
      entityId: created.id,
      before: null,
      after: { code: created.code, type: created.type, value: created.value, isActive: created.isActive },
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/coupons");
  } catch (error) {
    return authJsonError(error);
  }
}
