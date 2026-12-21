import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerNavbar } from "@/components/CustomerNavbar";
import { CustomerFooter } from "@/components/CustomerFooter";
import { MenuClient } from "./MenuClient";

export const metadata: Metadata = {
  title: "Surplus Menu",
};

export default function MenuPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <CustomerNavbar showPromoBar />
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-7xl flex-1 bg-white px-4 py-12 text-center text-sm text-ink-muted">
            Memuat katalog makanan surplus...
          </div>
        }
      >
        <MenuClient />
      </Suspense>
      <CustomerFooter />
    </div>
  );
}
