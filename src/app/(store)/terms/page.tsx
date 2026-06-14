import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Read the Ecorm WebApp Terms and Conditions before using our store."
};

const LAST_UPDATED = "1 March 2026";

export default function TermsPage() {
  return (
    <div className="animate-fade-in mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="mb-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-medium text-zinc-400">
          Legal
        </span>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-zinc-100">Terms &amp; Conditions</h1>
        <p className="mt-2 text-xs text-zinc-600">Last updated: {LAST_UPDATED}</p>
      </div>

      <div className="prose-custom space-y-8">
        {[
          {
            title: "1. Acceptance of Terms",
            body: "By accessing or using the Ecorm WebApp website and placing an order, you agree to be bound by these Terms and Conditions. If you do not agree, please do not use our service."
          },
          {
            title: "2. Products & Availability",
            body: "All products are subject to availability. We reserve the right to limit quantities, discontinue products, or change prices at any time without prior notice. Product images are illustrative — actual items may vary slightly."
          },
          {
            title: "3. Pricing & Currency",
            body: "All prices are displayed in Ghana Cedis (GHS) and are inclusive of applicable taxes unless stated otherwise. Delivery fees are calculated and displayed at checkout before payment."
          },
          {
            title: "4. Orders & Payment",
            body: "Placing an order constitutes an offer to purchase. Orders are confirmed only after successful payment processing via Stripe. We reserve the right to cancel orders for any reason, including pricing errors or suspected fraud. You will be fully refunded if an order is cancelled by us."
          },
          {
            title: "5. Delivery",
            body: "Delivery timescales are estimates and not guaranteed. We are not responsible for delays caused by third-party couriers, natural events, or circumstances outside our control. Risk of loss passes to you upon delivery."
          },
          {
            title: "6. Returns & Refunds",
            body: "You may return items within 14 days of delivery provided they are in original, unused condition with original packaging. Digital goods and perishable items are non-returnable. Refunds are processed within 5 business days of receiving the returned item."
          },
          {
            title: "7. Intellectual Property",
            body: "All content on this site — including text, images, logos, and product descriptions — is the intellectual property of Ecorm WebApp or its licensors. You may not reproduce or distribute any content without express written permission."
          },
          {
            title: "8. Limitation of Liability",
            body: "Ecorm WebApp shall not be liable for any indirect, incidental, or consequential damages arising from your use of our service. Our total liability to you shall not exceed the amount paid for the specific order giving rise to the claim."
          },
          {
            title: "9. Privacy",
            body: "Your personal data is processed in accordance with our Privacy Policy. By using our service you consent to such processing."
          },
          {
            title: "10. Governing Law",
            body: "These Terms are governed by the laws of Ghana. Any disputes shall be subject to the exclusive jurisdiction of the courts of Ghana."
          },
          {
            title: "11. Changes to Terms",
            body: "We reserve the right to update these Terms at any time. Continued use of the site after changes constitutes acceptance of the updated Terms."
          }
        ].map(({ title, body }) => (
          <section key={title}>
            <h2 className="text-base font-bold text-zinc-100">{title}</h2>
            <p className="mt-2 text-sm leading-8 text-zinc-400">{body}</p>
          </section>
        ))}

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
          <h2 className="text-base font-bold text-zinc-100">Questions?</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Contact us at{" "}
            <a href="mailto:support@example.com" className="text-amber-400 hover:text-amber-300">
              support@example.com
            </a>{" "}
            or visit our{" "}
            <Link href="/contact" className="text-amber-400 hover:text-amber-300">Contact page</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
