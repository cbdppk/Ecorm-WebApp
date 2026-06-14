import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with the Ecorm WebApp support team."
};

export default function ContactPage() {
  return (
    <div className="animate-fade-in mx-auto max-w-4xl px-4 py-14 sm:px-6">

      {/* Header */}
      <div className="mb-10 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/8 px-3 py-1 text-xs font-semibold text-amber-400">
          We&apos;re here to help
        </span>
        <h1 className="mt-4 text-4xl font-black tracking-tight text-zinc-100">Contact Us</h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-400">
          Have a question about an order, a product, or anything else? Reach out — we&apos;ll
          get back to you as quickly as possible.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">

        {/* Contact options */}
        <div className="space-y-4">
          {[
            {
              icon: "M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75",
              title: "Email Support",
              value: "support@example.com",
              note: "Response within 24 hours"
            },
            {
              icon: "M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z",
              title: "WhatsApp",
              value: "+233 XX XXX XXXX",
              note: "Mon–Fri, 9am – 6pm"
            },
            {
              icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
              title: "Track an Order",
              value: "Use our order tracker",
              note: "No account needed",
              href: "/track-order"
            }
          ].map(({ icon, title, value, note, href }) => (
            <div key={title} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
              <div className="flex items-start gap-4">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/10">
                  <svg className="h-5 w-5 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">{title}</p>
                  {href ? (
                    <Link href={href} className="mt-1 block text-sm font-semibold text-amber-400 hover:text-amber-300">
                      {value} →
                    </Link>
                  ) : (
                    <p className="mt-1 text-sm font-semibold text-zinc-100">{value}</p>
                  )}
                  <p className="mt-0.5 text-xs text-zinc-600">{note}</p>
                </div>
              </div>
            </div>
          ))}

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Helpful Links</p>
            <div className="mt-3 space-y-2">
              {[
                { href: "/faq", label: "Frequently Asked Questions" },
                { href: "/orders", label: "View My Orders" },
                { href: "/track-order", label: "Track a Guest Order" }
              ].map(({ href, label }) => (
                <Link key={href} href={href} className="flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-zinc-100">
                  <span className="h-1 w-1 rounded-full bg-amber-400/60" />
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Message form */}
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-6 sm:p-8">
          <h2 className="text-base font-bold text-zinc-100">Send us a message</h2>
          <p className="mt-1 text-xs text-zinc-500">Fill in the form and we&apos;ll reply to your email.</p>
          <form className="mt-6 space-y-4" action="mailto:support@example.com" method="get">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Full name <span className="text-red-400">*</span>
                </label>
                <input
                  name="name"
                  required
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Email address <span className="text-red-400">*</span>
                </label>
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">Order ID (optional)</label>
              <input
                name="orderId"
                placeholder="e.g. cm1abc..."
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Subject <span className="text-red-400">*</span>
              </label>
              <select
                name="subject"
                required
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
              >
                <option value="">Select a topic…</option>
                <option>Order issue</option>
                <option>Delivery / tracking</option>
                <option>Return or refund</option>
                <option>Product question</option>
                <option>Payment problem</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Message <span className="text-red-400">*</span>
              </label>
              <textarea
                name="body"
                required
                rows={5}
                placeholder="Describe your issue or question in as much detail as possible…"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-amber-400 py-3 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-300"
            >
              Send Message
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
