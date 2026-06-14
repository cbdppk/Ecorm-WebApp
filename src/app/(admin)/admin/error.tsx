"use client";

import { useEffect } from "react";

export default function AdminError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[admin error]", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center rounded-2xl border border-red-900/30 bg-red-500/5 px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10">
        <svg
          className="h-6 w-6 text-red-400"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
      </div>
      <h2 className="mt-4 text-base font-semibold text-zinc-100">Admin page error</h2>
      <p className="mt-1 text-sm text-zinc-500">{error.message || "An unexpected error occurred."}</p>
      {error.digest && (
        <p className="mt-1 font-mono text-xs text-zinc-700">ref: {error.digest}</p>
      )}
      <button
        onClick={reset}
        className="mt-5 rounded-xl bg-amber-400 px-5 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
      >
        Retry
      </button>
    </div>
  );
}
