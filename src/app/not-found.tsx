import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-zinc-950 px-4 text-center">
      <p className="text-7xl font-black text-zinc-800">404</p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-100">Page not found</h1>
      <p className="mt-2 text-sm text-zinc-500">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/"
          className="rounded-full bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
        >
          Go Home
        </Link>
        <Link
          href="/cart"
          className="rounded-full border border-zinc-700 px-6 py-2.5 text-sm font-semibold text-zinc-400 transition-colors hover:border-zinc-500 hover:text-zinc-100"
        >
          View Cart
        </Link>
      </div>
    </div>
  );
}
