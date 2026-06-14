import { NextResponse } from "next/server";
import { isAuthzError } from "@/server/auth/rbac";

export function authJsonError(error: unknown) {
  if (isAuthzError(error)) {
    return NextResponse.json({ error: error.code }, { status: error.status });
  }
  return NextResponse.json({ error: "INTERNAL_SERVER_ERROR" }, { status: 500 });
}

export function redirectWithStatus(req: Request, fallbackPath: string) {
  const nextParam = new URL(req.url).searchParams.get("next");
  const location = nextParam?.startsWith("/") ? nextParam : fallbackPath;
  return NextResponse.redirect(new URL(location, req.url), 303);
}
