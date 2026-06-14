import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdminAccess } from "@/server/auth/rbac";
import { authJsonError } from "../_utils";

export async function GET() {
  try {
    await requireAdminAccess();

    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 250,
      include: {
        actor: {
          select: { id: true, email: true, name: true }
        }
      }
    });

    return NextResponse.json({ logs });
  } catch (error) {
    return authJsonError(error);
  }
}
