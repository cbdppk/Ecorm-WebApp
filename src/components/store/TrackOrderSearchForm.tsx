"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/ui/loading-indicator";

export function TrackOrderSearchForm({
  initialOrder = "",
  initialContact = "",
  compact = false
}: {
  initialOrder?: string;
  initialContact?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [order, setOrder] = useState(initialOrder);
  const [contact, setContact] = useState(initialContact);
  const [isPending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextOrder = order.trim();
    const nextContact = contact.trim();
    if (!nextOrder || !nextContact) return;

    const params = new URLSearchParams({
      order: nextOrder,
      contact: nextContact
    });

    startTransition(() => {
      router.push(`/track-order?${params.toString()}`);
    });
  }

  return (
    <form onSubmit={onSubmit} className={compact ? "space-y-3" : "space-y-4"}>
      <div className={compact ? "grid gap-3" : "grid gap-4 sm:grid-cols-2"}>
        <label className={compact ? undefined : "sm:col-span-1"}>
          <span className="mb-1.5 block text-xs font-medium text-zinc-400">Order number</span>
          <input
            value={order}
            onChange={(event) => setOrder(event.target.value)}
            type="text"
            required
            placeholder="BST-20260311-ABC123"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
          />
        </label>
        <label className={compact ? undefined : "sm:col-span-1"}>
          <span className="mb-1.5 block text-xs font-medium text-zinc-400">
            Email or phone number
          </span>
          <input
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            type="text"
            required
            placeholder="you@example.com or +233..."
            className="w-full rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-amber-400/50 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
          />
        </label>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-zinc-950 transition-colors hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-80"
      >
        {isPending ? (
          <>
            <Spinner className="h-4 w-4 text-zinc-950" trackClassName="opacity-30" />
            Searching...
          </>
        ) : (
          "Track Order"
        )}
      </button>
    </form>
  );
}
