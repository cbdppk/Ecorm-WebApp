import type { ReactNode } from "react";

type BadgeVariant = "default" | "amber" | "emerald" | "red" | "blue" | "purple" | "zinc";

const variantClasses: Record<BadgeVariant, string> = {
  default: "bg-zinc-800 text-zinc-300 border-zinc-700",
  amber: "bg-amber-400/10 text-amber-400 border-amber-400/20",
  emerald: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  red: "bg-red-500/10 text-red-400 border-red-500/20",
  blue: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  purple: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  zinc: "bg-zinc-800 text-zinc-400 border-zinc-700"
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant = "default", className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${variantClasses[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

const STATUS_MAP: Record<string, BadgeVariant> = {
  ACTIVE: "emerald",
  PAID: "emerald",
  DELIVERED: "emerald",
  SUCCEEDED: "emerald",
  DRAFT: "zinc",
  CREATED: "zinc",
  ARCHIVED: "red",
  CANCELED: "red",
  FAILED: "red",
  PAYMENT_PENDING: "amber",
  FULFILLING: "amber",
  PROCESSING: "amber",
  REQUIRES_ACTION: "amber",
  SHIPPED: "blue",
  REFUNDED: "purple"
};

export function getStatusVariant(status: string): BadgeVariant {
  return STATUS_MAP[status] ?? "default";
}
