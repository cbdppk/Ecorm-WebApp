import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Ecorm WebApp Privacy Policy — how we collect, use, and protect your data."
};

const LAST_UPDATED = "1 March 2026";

export default function PrivacyPage() {
  return (
    <div className="animate-fade-in mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <div className="mb-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-medium text-zinc-400">
          Legal
        </span>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-zinc-100">Privacy Policy</h1>
        <p className="mt-2 text-xs text-zinc-600">Last updated: {LAST_UPDATED}</p>
      </div>

      <div className="space-y-8">
        {[
          {
            title: "1. Information We Collect",
            body: "We collect information you provide directly: name, email address, phone number, delivery address, and payment information (handled entirely by Stripe — we never store card details). We also collect order history, browsing behaviour on our site, and device/browser information for analytics."
          },
          {
            title: "2. How We Use Your Information",
            body: "Your information is used to: process and fulfil orders; send order confirmations and delivery updates; respond to customer service requests; improve our products and website; comply with legal obligations. We do not sell your personal data to third parties."
          },
          {
            title: "3. Data Sharing",
            body: "We share data only with trusted partners who help us operate: Stripe (payment processing), Clerk (authentication), Resend (transactional email), Cloudinary (product images), and Vercel (hosting). Each partner operates under their own privacy policy and data processing agreement."
          },
          {
            title: "4. Cookies",
            body: "We use essential cookies (cart session, authentication). We do not use advertising or tracking cookies. You can clear cookies at any time via your browser settings; this will log you out and clear your cart."
          },
          {
            title: "5. Data Retention",
            body: "Order data is retained for 7 years to comply with financial regulations. Account data is retained until you delete your account. Inactive guest carts are deleted after 14 days."
          },
          {
            title: "6. Your Rights",
            body: "You have the right to: access the personal data we hold about you; correct inaccurate data; request deletion of your data (subject to legal retention obligations); object to processing. To exercise any right, contact us at support@example.com."
          },
          {
            title: "7. Security",
            body: "We use HTTPS encryption for all data in transit, Stripe for PCI-compliant payment handling, and industry-standard authentication via Clerk. Despite these measures, no internet transmission is 100% secure."
          },
          {
            title: "8. Children",
            body: "Our service is not directed at children under 18. We do not knowingly collect personal information from minors. If you believe a minor has provided us with data, please contact us immediately."
          },
          {
            title: "9. Changes to This Policy",
            body: "We may update this Privacy Policy from time to time. Material changes will be communicated via email to registered users. Continued use after changes constitutes acceptance."
          }
        ].map(({ title, body }) => (
          <section key={title}>
            <h2 className="text-base font-bold text-zinc-100">{title}</h2>
            <p className="mt-2 text-sm leading-8 text-zinc-400">{body}</p>
          </section>
        ))}

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
          <h2 className="text-base font-bold text-zinc-100">Contact us about privacy</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Email:{" "}
            <a href="mailto:privacy@example.com" className="text-amber-400 hover:text-amber-300">
              privacy@example.com
            </a>{" "}
            ·{" "}
            <Link href="/contact" className="text-amber-400 hover:text-amber-300">Contact form</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
