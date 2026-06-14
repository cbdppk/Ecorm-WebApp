import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { extractRequestMeta, requireInventoryAccess } from "@/server/auth/rbac";
import { writeAuditLog } from "@/server/services/audit";
import { authJsonError, redirectWithStatus } from "../../_utils";

const updateProductSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().max(5000).optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"])
});

export async function POST(req: Request, context: { params: Promise<{ productId: string }> }) {
  const { productId } = await context.params;
  const form = await req.formData();
  const action = String(form.get("_action") || "update");

  if (action === "delete") {
    return DELETE(req, context);
  }

  return PATCH(req, context);
}

export async function PATCH(req: Request, context: { params: Promise<{ productId: string }> }) {
  try {
    const session = await requireInventoryAccess();
    const { productId } = await context.params;
    const form = await req.formData();

    const input = updateProductSchema.parse({
      title: String(form.get("title") || ""),
      description: String(form.get("description") || "") || undefined,
      status: String(form.get("status") || "DRAFT")
    });

    const existing = await prisma.product.findUnique({ where: { id: productId } });
    if (!existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: {
        title: input.title,
        description: input.description,
        status: input.status
      }
    });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "PRODUCT_UPDATE",
      entityType: "Product",
      entityId: updated.id,
      before: {
        id: existing.id,
        title: existing.title,
        description: existing.description,
        status: existing.status
      },
      after: {
        id: updated.id,
        title: updated.title,
        description: updated.description,
        status: updated.status
      },
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/products");
  } catch (error) {
    return authJsonError(error);
  }
}

export async function DELETE(req: Request, context: { params: Promise<{ productId: string }> }) {
  try {
    const session = await requireInventoryAccess();
    const { productId } = await context.params;

    const existing = await prisma.product.findUnique({ where: { id: productId } });
    if (!existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    await prisma.product.delete({ where: { id: productId } });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "PRODUCT_DELETE",
      entityType: "Product",
      entityId: existing.id,
      before: {
        id: existing.id,
        slug: existing.slug,
        title: existing.title,
        status: existing.status
      },
      after: null,
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/products");
  } catch (error) {
    return authJsonError(error);
  }
}
