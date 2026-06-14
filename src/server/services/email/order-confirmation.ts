/**
 * Order confirmation email via Resend.
 * Requires: RESEND_API_KEY env var.
 * Install: pnpm add resend
 */

interface OrderItem {
  titleSnapshot: string;
  qty: number;
  unitPriceCents: number;
}

interface SendOrderConfirmationArgs {
  to: string;
  orderId: string;
  items: OrderItem[];
  totalCents: number;
  currency: string;
}

function toMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    maximumFractionDigits: 2
  }).format(cents / 100);
}

function buildEmailHtml(args: SendOrderConfirmationArgs): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const orderUrl = `${appUrl}/orders/${args.orderId}`;

  const itemRows = args.items
    .map(
      (item) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #27272a;color:#a1a1aa;font-size:14px;">
        ${item.titleSnapshot} × ${item.qty}
      </td>
      <td style="padding:10px 0;border-bottom:1px solid #27272a;color:#fafafa;font-size:14px;text-align:right;">
        ${toMoney(item.unitPriceCents * item.qty, args.currency)}
      </td>
    </tr>`
    )
    .join("");

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#09090b;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:560px;background:#18181b;border-radius:16px;border:1px solid #27272a;overflow:hidden;">

          <!-- Header -->
          <tr>
            <td style="padding:32px;background:#18181b;border-bottom:1px solid #27272a;">
              <p style="margin:0;font-size:22px;font-weight:700;color:#fafafa;">
                <span style="color:#fbbf24;">ECOM</span>BEAST
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px;">
              <div style="display:inline-block;background:#16a34a1a;border:1px solid #16a34a33;border-radius:999px;padding:6px 16px;margin-bottom:20px;">
                <span style="color:#4ade80;font-size:12px;font-weight:600;">✓ Order Confirmed</span>
              </div>

              <h1 style="margin:0 0 8px;font-size:20px;color:#fafafa;font-weight:700;">
                Your order is confirmed!
              </h1>
              <p style="margin:0 0 24px;font-size:14px;color:#a1a1aa;line-height:1.6;">
                Thank you for your purchase. We&apos;ll send you an update when your order ships.
              </p>

              <!-- Order ID -->
              <div style="background:#09090b;border:1px solid #27272a;border-radius:12px;padding:16px;margin-bottom:24px;">
                <p style="margin:0 0 4px;font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#71717a;">Order ID</p>
                <p style="margin:0;font-family:monospace;font-size:13px;color:#a1a1aa;">${args.orderId}</p>
              </div>

              <!-- Items -->
              <table width="100%" cellpadding="0" cellspacing="0">
                ${itemRows}
                <tr>
                  <td style="padding:16px 0 0;color:#a1a1aa;font-size:14px;font-weight:600;">Total</td>
                  <td style="padding:16px 0 0;color:#fafafa;font-size:18px;font-weight:700;text-align:right;">
                    ${toMoney(args.totalCents, args.currency)}
                  </td>
                </tr>
              </table>

              <!-- CTA -->
              <div style="margin-top:32px;text-align:center;">
                <a href="${orderUrl}"
                   style="display:inline-block;background:#fbbf24;color:#09090b;font-size:14px;font-weight:700;padding:12px 28px;border-radius:999px;text-decoration:none;">
                  Track Your Order
                </a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 32px;border-top:1px solid #27272a;text-align:center;">
              <p style="margin:0;font-size:12px;color:#52525b;">
                © ${new Date().getFullYear()} Ecorm WebApp · You received this because you placed an order.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOrderConfirmationEmail(
  args: SendOrderConfirmationArgs
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[email] RESEND_API_KEY not set — skipping order confirmation email.");
    return;
  }

  const fromAddress =
    process.env.EMAIL_FROM ?? "Ecorm WebApp <orders@yourdomain.com>";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [args.to],
      subject: `Order confirmed — ${toMoney(args.totalCents, args.currency)}`,
      html: buildEmailHtml(args)
    })
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("[email] Resend API error:", res.status, body);
  }
}
