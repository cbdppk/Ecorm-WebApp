import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { extractRequestMeta, requireInventoryAccess } from "@/server/auth/rbac";
import { writeAuditLog } from "@/server/services/audit";
import { authJsonError, redirectWithStatus } from "../../_utils";

const createVariantSchema = z.object({
  productId: z.string().min(1),
  sku: z
    .string()
    .min(1)
    .max(80)
    .regex(/^[A-Za-z0-9_-]+$/, "SKU must contain only letters, numbers, hyphens, underscores"),
  priceCents: z.coerce.number().int().min(1).max(100_000_000),
  compareAtCents: z.coerce.number().int().min(0).optional().nullable(),
  stockOnHand: z.coerce.number().int().min(0).default(0),
  // e.g. "Size:L,Colour:Black"  → { Size: "L", Colour: "Black" }
  attributes: z.string().max(300).optional().nullable()
});

function parseAttributes(raw?: string | null): Record<string, string> | null {
  if (!raw?.trim()) return null;
  const result: Record<string, string> = {};
  for (const pair of raw.split(",")) {
    const [k, v] = pair.split(":").map((s) => s.trim());
    if (k && v) result[k] = v;
  }
  return Object.keys(result).length > 0 ? result : null;
}

export async function POST(req: Request) {
  try {
    const session = await requireInventoryAccess();
    const form = await req.formData();

    const input = createVariantSchema.parse({
      productId: String(form.get("productId") || ""),
      sku: String(form.get("sku") || ""),
      priceCents: form.get("priceCents"),
      compareAtCents: form.get("compareAtCents") || null,
      stockOnHand: form.get("stockOnHand") ?? 0,
      attributes: String(form.get("attributes") || "") || null
    });

    const product = await prisma.product.findUnique({ where: { id: input.productId } });
    if (!product) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    // Check SKU uniqueness
    const existing = await prisma.productVariant.findUnique({ where: { sku: input.sku } });
    if (existing) {
      return NextResponse.json({ error: "SKU_TAKEN", message: "That SKU is already in use." }, { status: 409 });
    }

    const variant = await prisma.productVariant.create({
      data: {
        productId: input.productId,
        sku: input.sku,
        priceCents: input.priceCents,
        compareAtCents: input.compareAtCents ?? null,
        attributes: parseAttributes(input.attributes) ?? undefined,
        inventory: {
          create: { stockOnHand: input.stockOnHand, reserved: 0 }
        }
      }
    });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "VARIANT_CREATE",
      entityType: "ProductVariant",
      entityId: variant.id,
      before: null,
      after: {
        id: variant.id,
        productId: variant.productId,
        sku: variant.sku,
        priceCents: variant.priceCents,
        stockOnHand: input.stockOnHand
      },
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/products");
  } catch (error) {
    return authJsonError(error);
  }
}
