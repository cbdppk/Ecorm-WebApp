import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { extractRequestMeta, requireRole } from "@/server/auth/rbac";
import { writeAuditLog } from "@/server/services/audit";
import { authJsonError, redirectWithStatus } from "../../../_utils";

const roleSchema = z.object({
  roles: z.array(z.enum(["USER", "ADMIN", "OPS", "SUPPORT"]))
});

export async function POST(req: Request, context: { params: Promise<{ userId: string }> }) {
  try {
    const session = await requireRole("ADMIN");
    const { userId } = await context.params;
    const form = await req.formData();

    const rawRoles = form.getAll("roles").map((value) => String(value));
    const parsed = roleSchema.parse({
      roles: rawRoles.length ? rawRoles : ["USER"]
    });

    const dedupedRoles = Array.from(new Set(parsed.roles));

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, roles: true, email: true }
    });

    if (!existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { roles: dedupedRoles },
      select: { id: true, roles: true, email: true }
    });

    const meta = extractRequestMeta(req);
    await writeAuditLog({
      session,
      action: "USER_ROLE_CHANGE",
      entityType: "User",
      entityId: updated.id,
      before: {
        id: existing.id,
        email: existing.email,
        roles: existing.roles
      },
      after: {
        id: updated.id,
        email: updated.email,
        roles: updated.roles
      },
      ip: meta.ip,
      userAgent: meta.userAgent
    });

    return redirectWithStatus(req, "/admin/users");
  } catch (error) {
    return authJsonError(error);
  }
}
