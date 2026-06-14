import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { extractRequestMeta, requireAdminAccess, requireInventoryAccess } from "@/server/auth/rbac";
import { writeAuditLog } from "@/server/services/audit";
import { authJsonError, redirectWithStatus } from "../_utils";

const createProductSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be kebab-case"),
  title: z.string().min(2).max(120),
  description: z.string().max(5000).optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT")
});

async function parseCreateInput(req: Request) {
  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return createProductSchema.parse(await req.json());
  }

  const form = await req.formData();
  return createProductSchema.parse({
    slug: String(form.get("slug") || ""),
    title: String(form.get("title") || ""),
    description: String(form.get("description") || "") || undefined,
    status: String(form.get("status") || "DRAFT")
  });
}

export async function GET() {
  try {
    await requireAdminAccess();

    const products = await prisma.product.findMany({
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        variants: {
          include: { inventory: true }
        }
      }
    });

    return NextResponse.json({ products });
  } catch (error) {
    return authJsonError(error);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireInventoryAccess();
    const input = await parseCreateInput(req);

    const created = await prisma.product.create({
      data: {
        slug: input.slug,
        title: input.title,
        description: input.description,
        status: input.status
      }
    });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "PRODUCT_CREATE",
      entityType: "Product",
      entityId: created.id,
      before: null,
      after: {
        id: created.id,
        slug: created.slug,
        title: created.title,
        status: created.status
      },
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      return redirectWithStatus(req, "/admin/products");
    }

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    return authJsonError(error);
  }
}
