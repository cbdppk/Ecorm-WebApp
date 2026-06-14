import type { NextRequest } from "next/server";
import { getSession, type Role, type Session } from "./session";

const ADMIN_ROLES: Role[] = ["ADMIN", "OPS", "SUPPORT"];
const INVENTORY_ROLES: Role[] = ["ADMIN", "OPS"];

export class AuthzError extends Error {
  readonly status: 401 | 403;
  readonly code: "UNAUTHENTICATED" | "FORBIDDEN";

  constructor(code: "UNAUTHENTICATED" | "FORBIDDEN") {
    super(code);
    this.code = code;
    this.status = code === "UNAUTHENTICATED" ? 401 : 403;
  }
}

export function isAuthzError(error: unknown): error is AuthzError {
  return error instanceof AuthzError;
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new AuthzError("UNAUTHENTICATED");
  return session;
}

export async function requireAnyRole(roles: Role[]): Promise<Session> {
  const session = await requireSession();
  if (!roles.some((role) => session.roles.includes(role))) {
    throw new AuthzError("FORBIDDEN");
  }
  return session;
}

export async function requireAdminAccess() {
  return requireAnyRole(ADMIN_ROLES);
}

export async function requireInventoryAccess() {
  return requireAnyRole(INVENTORY_ROLES);
}

export async function requireRole(role: Role) {
  return requireAnyRole([role]);
}

export function extractRequestMeta(req: Request | NextRequest) {
  const forwardedFor = req.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || null;
  const userAgent = req.headers.get("user-agent") || null;

  return {
    ip: ip ? ip.slice(0, 100) : null,
    userAgent: userAgent ? userAgent.slice(0, 512) : null
  };
}
