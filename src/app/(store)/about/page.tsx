import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about Ecorm WebApp — who we are, what we stand for, and how we serve our customers."
};

export default function AboutPage() {
  return (
    <div className="animate-fade-in mx-auto max-w-4xl px-4 py-14 sm:px-6">

      {/* Hero */}
      <div className="mb-12 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/8 px-3 py-1 text-xs font-semibold text-amber-400">
          About us
        </span>
        <h1 className="mt-4 text-4xl font-black tracking-tight text-zinc-100 sm:text-5xl">
          We believe shopping should be <span className="text-amber-400">effortless</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400">
          Ecorm WebApp was founded with one goal: bring premium products to customers at fair prices,
          with checkout and delivery that just works.
        </p>
      </div>

      {/* Mission */}
      <section className="mb-10 rounded-3xl border border-zinc-800 bg-zinc-900 p-8">
        <h2 className="text-xl font-bold text-zinc-100">Our Mission</h2>
        <p className="mt-4 text-sm leading-8 text-zinc-400">
          We curate every product on our platform with quality and value in mind. Whether you&apos;re
          shopping for yourself or someone you care about, you deserve a store that respects your
          time, protects your money, and delivers on its promises — every single time.
        </p>
      </section>

      {/* Values */}
      <section className="mb-10">
        <h2 className="mb-5 text-xl font-bold text-zinc-100">Our Values</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: "M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z", title: "Trust First", desc: "Secure payments via Stripe, no stored card details, HTTPS everywhere." },
            { icon: "M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z", title: "Speed Matters", desc: "Fast dispatch, real-time tracking, and WhatsApp updates so you're never in the dark." },
            { icon: "M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z", title: "People First", desc: "A real support team, easy returns, and honest communication — always." }
          ].map(({ icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/10">
                <svg className="h-5 w-5 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                </svg>
              </div>
              <h3 className="font-semibold text-zinc-100">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-500">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <div className="rounded-3xl border border-amber-400/20 bg-amber-400/5 p-8 text-center">
        <h2 className="text-xl font-bold text-zinc-100">Ready to shop?</h2>
        <p className="mt-2 text-sm text-zinc-400">Browse our collection and find something you love.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-full bg-amber-400 px-6 py-2.5 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-300">
            Browse Products
          </Link>
          <Link href="/contact" className="rounded-full border border-zinc-700 px-6 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100">
            Get in Touch
          </Link>
        </div>
      </div>
    </div>
  );
}
