import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";

export async function GET() {
  const ts = new Date().toISOString();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, service: "ecom-beast", db: "ok", ts });
  } catch {
    return NextResponse.json(
      { ok: false, service: "ecom-beast", db: "unreachable", ts },
      { status: 503 }
    );
  }
}
