import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerNavbar } from "@/components/CustomerNavbar";
import { CustomerFooter } from "@/components/CustomerFooter";
import { RegisterClient } from "./RegisterClient";

export const metadata: Metadata = {
  title: "Sign Up",
};

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <CustomerNavbar showPromoBar />
      <Suspense
        fallback={
          <div className="mx-auto flex max-w-6xl flex-1 items-center justify-center px-4 py-16 text-sm text-ink-muted">
            Memuat halaman pendaftaran...
          </div>
        }
      >
        <RegisterClient />
      </Suspense>
      <CustomerFooter />
    </div>
  );
}
