import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerNavbar } from "@/components/CustomerNavbar";
import { CustomerFooter } from "@/components/CustomerFooter";
import { LoginClient } from "./LoginClient";

export const metadata: Metadata = {
  title: "Sign In",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <CustomerNavbar showPromoBar />
      <Suspense
        fallback={
          <div className="mx-auto flex max-w-6xl flex-1 items-center justify-center px-4 py-16 text-sm text-ink-muted">
            Memuat halaman login...
          </div>
        }
      >
        <LoginClient />
      </Suspense>
      <CustomerFooter />
    </div>
  );
}
