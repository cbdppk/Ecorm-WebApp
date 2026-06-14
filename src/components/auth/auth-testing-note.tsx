"use client";

import { usePathname } from "next/navigation";

export function AuthTestingNote() {
  const pathname = usePathname();
  const isFactorTwo = pathname.includes("/factor-two");

  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="mt-4 rounded-2xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-left">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-400">
        Dev Auth Hint
      </p>
      <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
        Seeded Clerk test logins use the <span className="font-semibold text-[var(--text-primary)]">`+clerk_test`</span> email alias.
        Example: <span className="font-semibold text-[var(--text-primary)]">`admin+clerk_test@example.test`</span>.
      </p>
      {isFactorTwo && (
        <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
          If Clerk asks for an email verification code in development, use{" "}
          <span className="font-semibold text-[var(--text-primary)]">`424242`</span>.
        </p>
      )}
    </div>
  );
}
