"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const PENDING_ATTR = "data-ui-pending";
const MANAGED_BUSY_ATTR = "data-ui-managed-busy";

function isDisabled(element: HTMLElement) {
  return (
    element.hasAttribute("disabled") ||
    element.getAttribute("aria-disabled") === "true"
  );
}

function getInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;

  const candidate = target.closest<HTMLElement>(
    "a[href], button, input[type='submit'], [role='button']"
  );

  if (!candidate || isDisabled(candidate)) return null;
  return candidate;
}

function isInternalLink(element: HTMLElement) {
  if (!(element instanceof HTMLAnchorElement)) return false;
  if (element.target && element.target !== "_self") return false;
  if (element.hasAttribute("download")) return false;

  const href = element.getAttribute("href");
  if (!href || href.startsWith("#")) return false;
  if (
    href.startsWith("mailto:") ||
    href.startsWith("tel:") ||
    href.startsWith("sms:") ||
    href.startsWith("javascript:")
  ) {
    return false;
  }

  try {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    return url.pathname !== window.location.pathname || url.search !== window.location.search;
  } catch {
    return false;
  }
}

export function InteractionFeedback() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, setIsPending] = useState(false);
  const activeElementRef = useRef<HTMLElement | null>(null);
  const lastActivatorRef = useRef<{ element: HTMLElement | null; at: number }>({
    element: null,
    at: 0
  });
  const inflightRequestsRef = useRef(0);
  const navigationPendingRef = useRef(false);
  const fallbackTimeoutRef = useRef<number | null>(null);
  const routeKey = `${pathname}?${searchParams.toString()}`;

  useEffect(() => {
    function clearFallback() {
      if (fallbackTimeoutRef.current !== null) {
        window.clearTimeout(fallbackTimeoutRef.current);
        fallbackTimeoutRef.current = null;
      }
    }

    function clearPending({ resetCounters = true }: { resetCounters?: boolean } = {}) {
      const active = activeElementRef.current;
      if (active) {
        active.removeAttribute(PENDING_ATTR);
        if (active.getAttribute(MANAGED_BUSY_ATTR) === "true") {
          active.removeAttribute("aria-busy");
          active.removeAttribute(MANAGED_BUSY_ATTR);
        }
      }

      activeElementRef.current = null;
      clearFallback();

      if (resetCounters) {
        inflightRequestsRef.current = 0;
        navigationPendingRef.current = false;
      }

      setIsPending(false);
    }

    function scheduleFallbackClear() {
      clearFallback();
      fallbackTimeoutRef.current = window.setTimeout(() => {
        clearPending();
      }, 15000);
    }

    function markPending(element: HTMLElement, { navigation = false }: { navigation?: boolean } = {}) {
      if (activeElementRef.current !== element) {
        clearPending({ resetCounters: false });
      }

      activeElementRef.current = element;
      element.setAttribute(PENDING_ATTR, "true");
      if (!element.hasAttribute("aria-busy")) {
        element.setAttribute("aria-busy", "true");
        element.setAttribute(MANAGED_BUSY_ATTR, "true");
      }

      if (navigation) {
        navigationPendingRef.current = true;
      }

      setIsPending(true);
      scheduleFallbackClear();
    }

    function getRecentActivator() {
      if (!lastActivatorRef.current.element) return null;
      if (performance.now() - lastActivatorRef.current.at > 1500) return null;
      return lastActivatorRef.current.element;
    }

    function handleClick(event: MouseEvent) {
      const element = getInteractiveTarget(event.target);
      if (!element) return;

      lastActivatorRef.current = {
        element,
        at: performance.now()
      };

      window.setTimeout(() => {
        if (event.defaultPrevented || !element.isConnected) return;
        if (isInternalLink(element)) {
          markPending(element, { navigation: true });
        }
      }, 0);
    }

    function handleSubmit(event: SubmitEvent) {
      const submitter =
        event.submitter instanceof HTMLElement ? event.submitter : null;
      if (!submitter || isDisabled(submitter)) return;

      lastActivatorRef.current = {
        element: submitter,
        at: performance.now()
      };
      markPending(submitter);
    }

    const originalFetch: typeof window.fetch = window.fetch.bind(window);
    window.fetch = (async (
      ...args: Parameters<typeof window.fetch>
    ): Promise<Response> => {
      const activator = getRecentActivator() ?? activeElementRef.current;

      if (activator) {
        if (!activeElementRef.current) {
          markPending(activator);
        }
        inflightRequestsRef.current += 1;
      }

      try {
        return await originalFetch(...args);
      } finally {
        if (activator) {
          inflightRequestsRef.current = Math.max(0, inflightRequestsRef.current - 1);

          if (inflightRequestsRef.current === 0 && !navigationPendingRef.current) {
            window.setTimeout(() => {
              if (inflightRequestsRef.current === 0 && !navigationPendingRef.current) {
                clearPending();
              }
            }, 180);
          }
        }
      }
    }) as typeof window.fetch;

    document.addEventListener("click", handleClick, true);
    document.addEventListener("submit", handleSubmit, true);

    return () => {
      window.fetch = originalFetch;
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("submit", handleSubmit, true);
      clearPending();
    };
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      const active = document.querySelectorAll<HTMLElement>(`[${PENDING_ATTR}="true"]`);
      for (const element of active) {
        element.removeAttribute(PENDING_ATTR);
        if (element.getAttribute(MANAGED_BUSY_ATTR) === "true") {
          element.removeAttribute("aria-busy");
          element.removeAttribute(MANAGED_BUSY_ATTR);
        }
      }
      activeElementRef.current = null;
      inflightRequestsRef.current = 0;
      navigationPendingRef.current = false;
      lastActivatorRef.current = { element: null, at: 0 };
      if (fallbackTimeoutRef.current !== null) {
        window.clearTimeout(fallbackTimeoutRef.current);
        fallbackTimeoutRef.current = null;
      }
      setIsPending(false);
    }, 180);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [routeKey]);

  return (
    <div
      aria-hidden={!isPending}
      className={`pointer-events-none fixed inset-x-0 top-0 z-[90] transition-opacity duration-150 ${
        isPending ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="h-1 w-full overflow-hidden bg-transparent">
        <div className="interaction-progress-bar h-full w-1/3 rounded-full bg-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.55)]" />
      </div>
    </div>
  );
}
