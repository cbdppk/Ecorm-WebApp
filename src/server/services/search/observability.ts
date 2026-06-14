export async function captureSearchException(error: unknown, context: Record<string, unknown>) {
  try {
    const sentry = await import("@sentry/nextjs");
    sentry.captureException(error, {
      tags: {
        domain: "search"
      },
      extra: context
    });
  } catch {
    // Sentry is optional in development.
  }
}
