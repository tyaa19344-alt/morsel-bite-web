"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Heart, LogOut, User } from "lucide-react";
import { MorselLogo } from "./MorselLogo";

const MITRA_NAV = [
  { href: "/mitra", label: "Home" },
  { href: "/mitra/listings", label: "My listings" },
  { href: "/mitra/reservations", label: "Reservations" },
  { href: "/mitra/finance", label: "Finance" },
  { href: "/mitra/guidelines", label: "Guidelines" },
];

export function MitraNavbar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.dispatchEvent(new Event("mb-auth-changed"));
    router.push("/login?role=mitra");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Centered Brand Logo Row (Exact Figma Restaurant Dashboard) */}
        <div className="flex justify-center pt-4 pb-2">
          <MorselLogo variant="terracotta" size="md" href="/mitra" />
        </div>

        {/* Bottom Utility & Navigation Bar */}
        <div className="flex items-center justify-between gap-3 pb-3.5">
          {/* Left: Outlined "My Store" Pill */}
          <Link
            href="/mitra"
            className="inline-flex h-9 shrink-0 items-center rounded-full border border-ink/80 bg-white px-5 text-xs font-semibold text-ink transition hover:border-forest hover:bg-forest hover:text-cream"
          >
            My Store
          </Link>

          {/* Center: Mitra Portal Links */}
          <nav
            aria-label="Restaurant Dashboard Navigation"
            className="hidden md:flex items-center gap-7 lg:gap-9"
          >
            {MITRA_NAV.map((item) => {
              const active =
                item.href === "/mitra"
                  ? pathname === "/mitra"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-[13px] transition ${
                    active
                      ? "font-bold text-forest"
                      : "font-medium text-ink/70 hover:text-forest"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Solid Figma Utility Icons + Logout */}
          <div className="flex items-center gap-1 sm:gap-2">
            <Link
              href="/mitra/reservations"
              aria-label="Incoming Reservations Notifications"
              title="Reservations"
              className="rounded-full p-2 text-ink hover:bg-neutral-100 hover:text-forest transition"
            >
              <Bell className="h-[17px] w-[17px] fill-ink stroke-ink" />
            </Link>
            <Link
              href="/mitra/listings"
              aria-label="My Surplus Listings"
              title="My Listings"
              className="rounded-full p-2 text-ink hover:bg-neutral-100 hover:text-terracotta transition"
            >
              <Heart className="h-[17px] w-[17px] fill-ink stroke-ink" />
            </Link>
            <Link
              href="/mitra/finance"
              aria-label="Finance & Store Profile"
              title="Finance"
              className="rounded-full p-2 text-ink hover:bg-neutral-100 hover:text-forest transition"
            >
              <User className="h-[17px] w-[17px] fill-ink stroke-ink" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Keluar"
              className="rounded-full p-2 text-ink-muted hover:bg-danger-soft hover:text-danger-ink transition cursor-pointer"
            >
              <LogOut className="h-[17px] w-[17px]" />
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row */}
        <nav
          aria-label="Mobile Restaurant Navigation"
          className="flex md:hidden items-center justify-center gap-5 overflow-x-auto border-t border-neutral-100 py-2.5 text-xs"
        >
          {MITRA_NAV.map((item) => {
            const active =
              item.href === "/mitra"
                ? pathname === "/mitra"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 ${
                  active
                    ? "font-bold text-forest"
                    : "font-medium text-ink-muted hover:text-forest"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
