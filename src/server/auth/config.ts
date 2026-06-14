export function getConfiguredClerkPublishableKey() {
  const publishableKey =
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? process.env.CLERK_PUBLISHABLE_KEY ?? null;

  return publishableKey && process.env.CLERK_SECRET_KEY ? publishableKey : null;
}

export function isClerkAuthConfigured() {
  return Boolean(getConfiguredClerkPublishableKey());
}
