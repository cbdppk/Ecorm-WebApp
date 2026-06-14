import { NextResponse } from "next/server";
import { getSession } from "@/server/auth/session";
import { getCartForRequest } from "@/server/services/payments/cart";
import { createStripeCheckoutSession } from "@/server/services/payments/checkout";
import { enforceRateLimit } from "@/server/services/payments/rate-limit";
import { headers } from "next/headers";
import { checkoutInputSchema } from "@/server/validators/checkout";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = checkoutInputSchema.parse(body);

    const [session, cart, hdrs] = await Promise.all([getSession(), getCartForRequest(), headers()]);

    const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const key = session?.userId ?? cart?.sessionId ?? ip;
    await enforceRateLimit(`checkout:${key}`, 8, 5 * 60 * 1000);

    const result = await createStripeCheckoutSession(parsed);

    return NextResponse.json({
      checkoutUrl: result.checkoutUrl,
      sessionId: result.sessionId,
      orderId: result.orderId,
      orderNumber: result.orderNumber
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout failed";
    const status = message === "RATE_LIMITED" ? 429 : 400;
    // Don't leak internal error details to the client
    const clientMessage = message === "RATE_LIMITED" ? "Too many requests" : "Checkout failed";
    return NextResponse.json({ error: clientMessage }, { status });
  }
}
