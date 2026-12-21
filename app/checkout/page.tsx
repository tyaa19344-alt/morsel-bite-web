import { Suspense } from "react";
import type { Metadata } from "next";
import { CheckoutClient } from "./CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout",
};

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-white text-ink">
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-ink-muted">
            Memuat halaman checkout...
          </div>
        }
      >
        <CheckoutClient />
      </Suspense>
    </div>
  );
}
