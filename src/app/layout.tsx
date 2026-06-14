import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ThemeProvider, themeInitScript } from "@/components/theme/ThemeProvider";
import { storefrontClerkAppearance } from "@/components/auth/clerk-appearance";
import { InteractionFeedback } from "@/components/ui/interaction-feedback";
import { getConfiguredClerkPublishableKey } from "@/server/auth/config";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "Ecorm WebApp",
    template: "%s | Ecorm WebApp"
  },
  description: "Premium products. Secure checkout. Fast delivery."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const publishableKey = getConfiguredClerkPublishableKey();
  const inner = (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <ThemeProvider>
          <Suspense fallback={null}>
            <InteractionFeedback />
          </Suspense>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );

  if (!publishableKey) return inner;

  return (
    <ClerkProvider publishableKey={publishableKey} appearance={storefrontClerkAppearance}>
      {inner}
    </ClerkProvider>
  );
}
