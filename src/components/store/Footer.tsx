import Link from "next/link";

const columns = [
  {
    heading: "Shop",
    links: [
      { label: "All Products", href: "/" },
      { label: "Shopping Cart", href: "/cart" },
      { label: "Checkout", href: "/checkout" },
      { label: "Track Order", href: "/track-order" }
    ]
  },
  {
    heading: "Account",
    links: [
      { label: "My Account", href: "/account" },
      { label: "My Orders", href: "/orders" },
      { label: "Sign In", href: "/sign-in" },
      { label: "Create Account", href: "/sign-up" }
    ]
  },
  {
    heading: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Contact Us", href: "/contact" },
      { label: "FAQ", href: "/faq" }
    ]
  },
  {
    heading: "Legal",
    links: [
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" }
    ]
  }
];

export function Footer({ authEnabled = false }: { authEnabled?: boolean }) {
  void authEnabled; // prop kept for API compatibility; columns are always shown now
  return (
    <footer className="border-t border-zinc-800 bg-zinc-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">

          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" className="text-xl font-black tracking-tight">
              <span className="text-amber-400">ECOM</span>
              <span className="text-zinc-100">BEAST</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-zinc-500">
              Premium products handpicked for quality. Secure Stripe checkout, real-time tracking, and friendly support.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {["Stripe", "SSL Secured", "GHS"].map((label) => (
                <span
                  key={label}
                  className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[10px] font-semibold text-zinc-500"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {columns.map((col) => (
            <div key={col.heading}>
              <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                {col.heading}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map(({ label, href }) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="text-sm text-zinc-500 transition-colors hover:text-zinc-100"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-zinc-800 pt-6 sm:flex-row">
          <p className="text-xs text-zinc-600">
            &copy; {new Date().getFullYear()} Ecorm WebApp. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-xs text-zinc-600">
            <Link href="/terms" className="transition-colors hover:text-zinc-400">Terms</Link>
            <Link href="/privacy" className="transition-colors hover:text-zinc-400">Privacy</Link>
            <Link href="/contact" className="transition-colors hover:text-zinc-400">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
