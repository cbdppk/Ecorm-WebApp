"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const displayTheme = hydrated ? theme : "dark";
  const isDark = displayTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-soft)] hover:bg-[var(--surface-strong)]"
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--surface-strong)]">
        {isDark ? (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4 text-amber-400"
          >
            <path d="M10 2.5a.75.75 0 01.75.75v1.129a.75.75 0 01-1.5 0V3.25A.75.75 0 0110 2.5zm0 11.371a.75.75 0 01.75.75v1.129a.75.75 0 01-1.5 0v-1.129a.75.75 0 01.75-.75zm7.5-3.121a.75.75 0 01-.75.75h-1.129a.75.75 0 010-1.5h1.129a.75.75 0 01.75.75zM5.379 10a.75.75 0 01-.75.75H3.5a.75.75 0 010-1.5h1.129a.75.75 0 01.75.75zm9.348-4.598a.75.75 0 011.061 0l.798.798a.75.75 0 11-1.06 1.06l-.8-.797a.75.75 0 010-1.061zm-9.454 9.454a.75.75 0 011.06 0l.799.799a.75.75 0 11-1.06 1.06l-.799-.798a.75.75 0 010-1.061zm11.314.799a.75.75 0 01-1.06 0l-.8-.798a.75.75 0 111.061-1.06l.798.798a.75.75 0 010 1.06zm-9.454-9.454a.75.75 0 01-1.06 0l-.799-.798a.75.75 0 111.06-1.06l.8.797a.75.75 0 010 1.061zM10 6.25a3.75 3.75 0 100 7.5 3.75 3.75 0 000-7.5z" />
          </svg>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4 text-sky-500"
          >
            <path d="M10.75 2.013a.75.75 0 00-.824.696 7.5 7.5 0 008.109 8.108.75.75 0 00.695-.824 8.251 8.251 0 11-7.98-7.98z" />
          </svg>
        )}
      </span>
      <span>{isDark ? "Dark" : "Light"}</span>
    </button>
  );
}
