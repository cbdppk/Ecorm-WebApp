import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import { storefrontClerkAppearance } from "@/components/auth/clerk-appearance";

export const metadata: Metadata = { title: "Create Account" };

export default function SignUpPage() {
  return (
    <div className="animate-fade-in flex min-h-[calc(100dvh-8rem)] items-center justify-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-md">
        {/* Heading above the card */}
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-black tracking-tight text-zinc-100">
            Join <span className="text-amber-400">Ecorm WebApp</span>
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Create your free account for order history, faster checkout, and exclusive offers.
          </p>
        </div>

        <SignUp
          appearance={storefrontClerkAppearance}
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
          fallbackRedirectUrl="/"
        />
      </div>
    </div>
  );
}
