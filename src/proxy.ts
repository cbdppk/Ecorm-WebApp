import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { securityHeaders } from "@/lib/security/headers";
import { isClerkAuthConfigured } from "@/server/auth/config";

const clerkConfigured = isClerkAuthConfigured();

const withSecurityHeaders = (req: NextRequest) => {
  const res = NextResponse.next();
  securityHeaders(res, req);
  return res;
};

const clerkProxy = clerkConfigured
  ? clerkMiddleware((_auth, req: NextRequest) => withSecurityHeaders(req))
  : null;

function shouldRunClerk(pathname: string) {
  return (
    pathname.startsWith("/account") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/orders") ||
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up")
  );
}

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  if (clerkProxy && shouldRunClerk(req.nextUrl.pathname)) {
    return clerkProxy(req, event);
  }

  return withSecurityHeaders(req);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
