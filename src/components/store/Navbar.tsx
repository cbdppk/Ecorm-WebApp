"use client";

import {
  SignedIn,
  SignedOut,
  UserButton
} from "@clerk/nextjs";
import Link from "next/link";
import { useState, useTransition, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter, usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Spinner } from "@/components/ui/loading-indicator";

interface NavbarProps {
  cartCount?: number;
  authEnabled?: boolean;
}

export function Navbar({ cartCount = 0, authEnabled = false }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const primaryLinks = [
    { href: "/", label: "Shop" },
    { href: "/track-order", label: "Track Order" },
    { href: "/orders", label: "Orders" },
    { href: "/cart", label: `Cart${cartCount > 0 ? ` (${cartCount})` : ""}` }
  ];

  // When already on the homepage, scroll to the products section instead of
  // triggering a full server re-render. On any other page, navigate normally.
  const handleShopClick = useCallback(
    (e: React.MouseEvent) => {
      setMenuOpen(false);
      if (pathname === "/") {
        e.preventDefault();
        document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
      }
    },
    [pathname]
  );

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  // Hydrate portal target
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  // Close menu on route change
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setMenuOpen(false));
    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  useEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    if (menuOpen) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    }

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [menuOpen]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q) {
      setMenuOpen(false);
      startTransition(() => {
        router.push(`/?q=${encodeURIComponent(q)}`);
      });
    }
  }

  return (
    <>
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur-md">
      {/* ── Main row ───────────────────────────────────────────── */}
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        {/* Logo */}
        <Link
          href="/"
          onClick={closeMenu}
          className="shrink-0 text-xl font-black tracking-tight"
        >
          <span className="text-amber-400">ECOM</span>
          <span className="text-zinc-100">BEAST</span>
        </Link>

        {/* Search bar — desktop */}
        <form onSubmit={handleSearch} className="hidden flex-1 md:flex">
          <div className="relative w-full max-w-2xl">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products…"
              disabled={isPending}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2.5 pl-4 pr-12 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:border-amber-400/60 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
            />
            <button
              type="submit"
              disabled={isPending}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition-colors hover:text-amber-400"
              aria-label="Search"
            >
              {isPending ? (
                <Spinner className="h-4 w-4 text-amber-400" />
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                  <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          </div>
        </form>

        {/* Right controls */}
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          {/* Desktop nav links */}
          <nav className="hidden items-center gap-1 md:flex">
            {primaryLinks.slice(0, 3).map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={href === "/" ? handleShopClick : undefined}
                className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100"
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:block">
            <ThemeToggle />
          </div>

          {/* Cart button */}
          <Link
            href="/cart"
            aria-label={`Cart${cartCount > 0 ? `, ${cartCount} items` : ""}`}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 text-zinc-400 transition-all hover:border-amber-400/50 hover:text-amber-400"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
            </svg>
            {cartCount > 0 && (
              <span className="animate-scale-in absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-black text-zinc-950">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
          </Link>

          {authEnabled && (
            <div className="hidden md:flex md:items-center md:gap-2">
              <SignedOut>
                <Link
                  href="/sign-in"
                  className="rounded-full border border-zinc-800 px-3 py-2 text-sm font-medium text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-100"
                >
                  Sign In
                </Link>
                <Link
                  href="/sign-up"
                  className="rounded-full bg-amber-400 px-3 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
                >
                  Join
                </Link>
              </SignedOut>
              <SignedIn>
                <div className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-2 py-1">
                  <Link
                    href="/account"
                    className="rounded-full px-3 py-1 text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-100"
                  >
                    Account
                  </Link>
                  <UserButton afterSignOutUrl="/" />
                </div>
              </SignedIn>
            </div>
          )}

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-100 md:hidden"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            )}
          </button>
        </div>
      </div>

    </header>

      {/* ── Mobile drawer — portaled to <body> to escape backdrop-filter stacking context ── */}
      {mounted && menuOpen && createPortal(
        <div className="fixed inset-0 z-[200] md:hidden">
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close menu"
            onClick={closeMenu}
            className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
          />

          {/* Drawer panel */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="absolute inset-y-0 right-0 flex w-[min(100vw,22rem)] flex-col overflow-y-auto border-l border-zinc-800 bg-zinc-950 px-5 shadow-2xl"
            style={{
              paddingTop: "max(env(safe-area-inset-top), 1.25rem)",
              paddingBottom: "max(env(safe-area-inset-bottom), 1.25rem)",
            }}
          >
            {/* Header row */}
            <div className="flex items-center justify-between gap-3">
              <Link href="/" onClick={closeMenu} className="text-lg font-black tracking-tight">
                <span className="text-amber-400">ECOM</span>
                <span className="text-zinc-100">BEAST</span>
              </Link>
              <button
                type="button"
                onClick={closeMenu}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-600 hover:text-zinc-100"
                aria-label="Close menu"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Search */}
            <form onSubmit={handleSearch} className="mt-5">
              <div className="relative">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search products…"
                  disabled={isPending}
                  autoComplete="off"
                  className="w-full rounded-2xl border border-zinc-700 bg-zinc-900 py-3 pl-4 pr-12 text-sm text-zinc-100 placeholder-zinc-500 transition-colors focus:border-amber-400/60 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
                />
                <button
                  type="submit"
                  disabled={isPending}
                  aria-label="Search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition-colors hover:text-amber-400"
                >
                  {isPending ? (
                    <Spinner className="h-4 w-4 text-amber-400" />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                      <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
                    </svg>
                  )}
                </button>
              </div>
            </form>

            {/* Nav links */}
            <nav className="mt-4 grid gap-2">
              {primaryLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={href === "/" ? handleShopClick : closeMenu}
                  className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/65 px-4 py-3.5 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 active:scale-[0.98]"
                >
                  <span>{label}</span>
                  <svg className="h-4 w-4 text-zinc-600" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                  </svg>
                </Link>
              ))}
            </nav>

            {/* Theme toggle */}
            <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900/55 p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-zinc-600">Display</p>
              <ThemeToggle />
            </div>

            {/* Auth section */}
            {authEnabled && (
              <div className="mt-auto pt-5 border-t border-zinc-800">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-zinc-600">Account</p>
                <SignedOut>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/sign-in"
                      onClick={closeMenu}
                      className="inline-flex items-center justify-center rounded-2xl border border-zinc-800 px-4 py-3 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/sign-up"
                      onClick={closeMenu}
                      className="inline-flex items-center justify-center rounded-2xl bg-amber-400 px-4 py-3 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-300"
                    >
                      Join
                    </Link>
                  </div>
                </SignedOut>
                <SignedIn>
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 py-3">
                    <Link
                      href="/account"
                      onClick={closeMenu}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-200 transition-colors hover:text-zinc-100"
                    >
                      My account
                    </Link>
                    <UserButton afterSignOutUrl="/" />
                  </div>
                </SignedIn>
              </div>
            )}

            {!authEnabled && (
              <div className="mt-auto rounded-2xl border border-zinc-800 bg-zinc-900/55 px-4 py-3 text-xs leading-6 text-zinc-500">
                Store browsing is public in this environment.
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
