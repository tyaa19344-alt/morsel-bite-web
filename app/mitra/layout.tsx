import type { Metadata } from "next";
import Link from "next/link";
import { MitraNavbar } from "@/components/MitraNavbar";

export const metadata: Metadata = {
  title: "Restaurant Dashboard",
};

export default function MitraLayout({ children }: LayoutProps<"/mitra">) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF7] text-ink">
      <MitraNavbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
      <footer className="mt-10 border-t border-[#E6E0CE] bg-[#F2EFE5] py-7">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-heading text-sm font-extrabold text-forest">
              morsel bite
            </p>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              © 2026 Morsel Bite. Sustainable food for a better community.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[11px] font-medium text-ink-muted">
            <Link href="/about" className="hover:text-forest transition">
              About Us
            </Link>
            <Link
              href="/mitra/guidelines"
              className="hover:text-forest transition"
            >
              Partner Guidelines
            </Link>
            <Link href="/mitra/finance" className="hover:text-forest transition">
              Finance Report
            </Link>
            <Link href="/mitra/reservations" className="hover:text-forest transition">
              Contact Support
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
