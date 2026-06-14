import type { NextRequest, NextResponse } from "next/server";

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' js.stripe.com *.clerk.accounts.dev *.clerk.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  "connect-src 'self' api.stripe.com *.algolia.net *.algolianet.com *.sentry.io *.clerk.com *.clerk.accounts.dev",
  "frame-src 'self' js.stripe.com hooks.stripe.com *.clerk.accounts.dev *.clerk.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'"
].join("; ");

export function securityHeaders(res: NextResponse, req?: NextRequest) {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.headers.set("Content-Security-Policy", CSP);

  // HSTS only on production — skip on localhost
  const host = req?.headers.get("host") ?? "";
  const isLocal = host.includes("localhost") || host.startsWith("127.") || host.startsWith("::1");
  if (!isLocal) {
    res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }

  return res;
}
