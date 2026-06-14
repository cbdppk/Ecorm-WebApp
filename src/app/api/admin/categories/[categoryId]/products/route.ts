import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { requireInventoryAccess } from "@/server/auth/rbac";
import { authJsonError, redirectWithStatus } from "../../../_utils";

const schema = z.object({
  productId: z.string().min(1),
  action: z.enum(["add", "remove"])
});

export async function POST(req: Request, context: { params: Promise<{ categoryId: string }> }) {
  try {
    await requireInventoryAccess();
    const { categoryId } = await context.params;
    const form = await req.formData();
    const input = schema.parse({
      productId: String(form.get("productId") || ""),
      action: String(form.get("action") || "add")
    });

    if (input.action === "add") {
      await prisma.productCategory.upsert({
        where: { productId_categoryId: { productId: input.productId, categoryId } },
        update: {},
        create: { productId: input.productId, categoryId }
      });
    } else {
      await prisma.productCategory.deleteMany({
        where: { productId: input.productId, categoryId }
      });
    }

    return redirectWithStatus(req, "/admin/categories");
  } catch (error) {
    return authJsonError(error);
  }
}
