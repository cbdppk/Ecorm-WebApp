import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { extractRequestMeta, requireInventoryAccess } from "@/server/auth/rbac";
import { writeAuditLog } from "@/server/services/audit";
import { authJsonError, redirectWithStatus } from "../../_utils";

const updateSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(500).optional()
});

export async function POST(req: Request, context: { params: Promise<{ categoryId: string }> }) {
  const { categoryId } = await context.params;
  const form = await req.formData();
  if (String(form.get("_action") || "") === "delete") return DELETE(req, context);

  try {
    const session = await requireInventoryAccess();
    const input = updateSchema.parse({
      name: String(form.get("name") || ""),
      description: String(form.get("description") || "") || undefined
    });

    const existing = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!existing) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

    const updated = await prisma.category.update({
      where: { id: categoryId },
      data: { name: input.name, description: input.description }
    });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "CATEGORY_UPDATE",
      entityType: "Category",
      entityId: updated.id,
      before: { name: existing.name },
      after: { name: updated.name },
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/categories");
  } catch (error) {
    return authJsonError(error);
  }
}

async function DELETE(req: Request, context: { params: Promise<{ categoryId: string }> }) {
  try {
    const session = await requireInventoryAccess();
    const { categoryId } = await context.params;

    const existing = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!existing) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

    await prisma.category.delete({ where: { id: categoryId } });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "CATEGORY_DELETE",
      entityType: "Category",
      entityId: existing.id,
      before: { slug: existing.slug, name: existing.name },
      after: null,
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/categories");
  } catch (error) {
    return authJsonError(error);
  }
}
