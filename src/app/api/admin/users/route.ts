import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdminAccess } from "@/server/auth/rbac";
import { authJsonError } from "../_utils";

export async function GET() {
  try {
    await requireAdminAccess();

    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        email: true,
        name: true,
        roles: true,
        createdAt: true
      }
    });

    return NextResponse.json({ users });
  } catch (error) {
    return authJsonError(error);
  }
}
