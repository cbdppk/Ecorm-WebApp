import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Frequently asked questions about ordering, delivery, returns, and payments at Ecorm WebApp."
};

const faqs = [
  {
    section: "Orders & Checkout",
    items: [
      { q: "How do I place an order?", a: "Browse products, add items to your cart, then click 'Checkout'. You'll be redirected to our secure Stripe payment page. Once payment is confirmed, you'll receive an email confirmation." },
      { q: "Can I order without an account?", a: "Yes! Guest checkout is fully supported. Just enter your email at checkout — no account required. Creating an account lets you track all orders in one place." },
      { q: "How do I apply a coupon code?", a: "On the cart page, you'll see a 'Coupon code' field. Enter your code and click 'Apply' before proceeding to checkout." },
      { q: "Can I change or cancel my order?", a: "Orders can be cancelled while they are in PAYMENT_PENDING status. Once payment is confirmed and fulfilment begins, we cannot guarantee changes. Contact us immediately at support@example.com." }
    ]
  },
  {
    section: "Delivery & Tracking",
    items: [
      { q: "How do I track my order?", a: "Visit the Track Order page and enter your Order ID. You can also view live status in your account under 'My Orders'." },
      { q: "How long does delivery take?", a: "Standard delivery typically takes 3–7 business days depending on your location. Express options (where available) are shown at checkout." },
      { q: "Do you deliver outside Ghana?", a: "Currently we serve within Ghana only. International shipping is on our roadmap — sign up for our newsletter to be notified." }
    ]
  },
  {
    section: "Payments & Security",
    items: [
      { q: "What payment methods do you accept?", a: "We accept all major cards (Visa, Mastercard, Amex) and mobile money via our Stripe-powered checkout. No card details are stored on our servers." },
      { q: "Is my payment secure?", a: "Yes. All payments are processed by Stripe, one of the world's most trusted payment processors. Your card details never touch our servers." },
      { q: "Will I get a receipt?", a: "Yes — a confirmation email with your order summary is sent as soon as payment is confirmed." }
    ]
  },
  {
    section: "Returns & Refunds",
    items: [
      { q: "What is your return policy?", a: "We accept returns within 14 days of delivery for items in their original condition. Contact us at support@example.com to initiate a return." },
      { q: "How long do refunds take?", a: "Refunds are processed within 3–5 business days after we receive the returned item. The refund will appear on your original payment method." },
      { q: "What if my order arrives damaged?", a: "We're sorry! Please take a photo and contact us within 48 hours of delivery. We'll arrange a replacement or full refund." }
    ]
  }
];

export default function FAQPage() {
  return (
    <div className="animate-fade-in mx-auto max-w-3xl px-4 py-14 sm:px-6">

      {/* Header */}
      <div className="mb-10 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/8 px-3 py-1 text-xs font-semibold text-amber-400">
          Help centre
        </span>
        <h1 className="mt-4 text-4xl font-black tracking-tight text-zinc-100">
          Frequently Asked Questions
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-400">
          Can&apos;t find your answer below?{" "}
          <Link href="/contact" className="text-amber-400 hover:text-amber-300">Contact our support team</Link>.
        </p>
      </div>

      {/* FAQ sections */}
      <div className="space-y-8">
        {faqs.map((section) => (
          <div key={section.section}>
            <h2 className="mb-4 text-xs font-bold uppercase tracking-widest text-zinc-500">
              {section.section}
            </h2>
            <div className="space-y-3">
              {section.items.map(({ q, a }) => (
                <details
                  key={q}
                  className="group rounded-2xl border border-zinc-800 bg-zinc-900 px-5 py-4"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                    <span className="text-sm font-semibold text-zinc-100">{q}</span>
                    <svg className="h-4 w-4 shrink-0 text-zinc-500 transition-transform group-open:rotate-45" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
                    </svg>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-400">{a}</p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Still need help */}
      <div className="mt-10 rounded-3xl border border-zinc-800 bg-zinc-900 p-6 text-center">
        <p className="text-sm font-semibold text-zinc-100">Still have questions?</p>
        <p className="mt-1 text-xs text-zinc-500">Our support team is ready to help.</p>
        <Link href="/contact" className="mt-4 inline-block rounded-full bg-amber-400 px-6 py-2.5 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-300">
          Contact Support
        </Link>
      </div>
    </div>
  );
}
