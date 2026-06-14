"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/ui/loading-indicator";

type SubmitButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const variantClasses: Record<SubmitButtonVariant, string> = {
  primary:
    "bg-amber-400 text-zinc-950 hover:bg-amber-300 disabled:bg-amber-400/80 disabled:text-zinc-950/70",
  secondary:
    "border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-soft)] hover:bg-[var(--surface-strong)] disabled:text-[var(--text-muted)]",
  ghost:
    "text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:text-[var(--text-faint)]",
  danger:
    "border border-red-500/30 bg-red-500/8 text-red-400 hover:bg-red-500/12 disabled:text-red-400/70"
};

interface SubmitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  pendingText?: ReactNode;
  variant?: SubmitButtonVariant;
  spinnerClassName?: string;
}

export function SubmitButton({
  children,
  pendingText = "Working...",
  variant = "primary",
  className = "",
  spinnerClassName = "",
  disabled,
  ...props
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const isDisabled = disabled || pending;

  return (
    <button
      {...props}
      disabled={isDisabled}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-80",
        variantClasses[variant],
        className
      ].join(" ")}
    >
      {pending ? (
        <>
          <Spinner className={`h-4 w-4 ${spinnerClassName}`} />
          <span>{pendingText}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
