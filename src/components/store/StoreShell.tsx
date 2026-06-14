import { Suspense } from "react";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { getCartForRequest } from "@/server/services/payments/cart";
import { isClerkAuthConfigured } from "@/server/auth/config";

async function StoreHeader({ authEnabled }: { authEnabled: boolean }) {
  let cartCount = 0;
  try {
    const cart = await getCartForRequest();
    cartCount = cart?.items.reduce((sum, item) => sum + item.qty, 0) ?? 0;
  } catch {
    // Cart fetch is non-critical on shared public pages
  }

  return <Navbar cartCount={cartCount} authEnabled={authEnabled} />;
}

export async function StoreShell({ children }: { children: React.ReactNode }) {
  const authEnabled = isClerkAuthConfigured();

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-950">
      <Suspense fallback={<Navbar cartCount={0} authEnabled={authEnabled} />}>
        <StoreHeader authEnabled={authEnabled} />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer authEnabled={authEnabled} />
    </div>
  );
}
