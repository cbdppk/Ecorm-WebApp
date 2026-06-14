import type { ReactNode } from "react";

export function Spinner({
  className = "h-4 w-4",
  trackClassName = "opacity-20",
  fillClassName = "opacity-90"
}: {
  className?: string;
  trackClassName?: string;
  fillClassName?: string;
}) {
  return (
    <svg
      className={`animate-spin ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        className={trackClassName}
      />
      <path
        fill="currentColor"
        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
        className={fillClassName}
      />
    </svg>
  );
}

export function PageLoadingState({
  title,
  description,
  icon
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <div className="flex h-18 w-18 items-center justify-center rounded-[28px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] shadow-[0_24px_60px_-28px_rgba(15,23,42,0.35)]">
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[linear-gradient(135deg,rgba(251,191,36,0.18),rgba(249,115,22,0.12))] text-amber-500">
          {icon}
          <span className="absolute inset-0 rounded-full border border-amber-400/20" />
        </div>
      </div>
      <div className="mt-6 flex items-center gap-3 text-[var(--text-primary)]">
        <Spinner className="h-5 w-5 text-amber-500" />
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      {description && (
        <p className="mt-2 max-w-md text-sm leading-6 text-[var(--text-muted)]">{description}</p>
      )}
    </div>
  );
}
