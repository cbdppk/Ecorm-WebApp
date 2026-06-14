import { NextResponse } from "next/server";
import { constructStripeEvent, handleStripeWebhookEvent } from "@/server/services/payments/webhooks";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature" }, { status: 400 });
  }

  const payload = await req.text();

  try {
    const event = constructStripeEvent(payload, signature);
    const result = await handleStripeWebhookEvent(event);

    return NextResponse.json({
      received: true,
      duplicated: result.duplicated
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook processing failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
