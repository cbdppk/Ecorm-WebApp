import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { extractRequestMeta, requireAdminAccess, requireInventoryAccess } from "@/server/auth/rbac";
import { writeAuditLog } from "@/server/services/audit";
import { authJsonError, redirectWithStatus } from "../_utils";

const createCategorySchema = z.object({
  slug: z.string().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be kebab-case"),
  name: z.string().min(2).max(80),
  description: z.string().max(500).optional(),
  parentId: z.string().optional().nullable()
});

export async function GET() {
  try {
    await requireAdminAccess();
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        parent: { select: { name: true } },
        _count: { select: { products: true } }
      }
    });
    return NextResponse.json({ categories });
  } catch (error) {
    return authJsonError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireInventoryAccess();
    const form = await req.formData();

    const input = createCategorySchema.parse({
      slug: String(form.get("slug") || ""),
      name: String(form.get("name") || ""),
      description: String(form.get("description") || "") || undefined,
      parentId: String(form.get("parentId") || "") || null
    });

    const created = await prisma.category.create({
      data: {
        slug: input.slug,
        name: input.name,
        description: input.description,
        parentId: input.parentId
      }
    });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "CATEGORY_CREATE",
      entityType: "Category",
      entityId: created.id,
      before: null,
      after: { id: created.id, slug: created.slug, name: created.name },
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/categories");
  } catch (error) {
    return authJsonError(error);
  }
}
