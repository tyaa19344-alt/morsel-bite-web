"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  Handshake,
  Headphones,
  LayoutGrid,
  LogOut,
  Search,
  Settings,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react";

interface AdminShellProps {
  pendingRestaurants?: number;
  pendingFood?: number;
  openTickets?: number;
  adminName?: string;
  adminEmail?: string;
  children: ReactNode;
}

function getPageMeta(pathname: string): {
  title: string;
  badge?: string;
  searchPlaceholder: string;
} {
  if (pathname.startsWith("/admin/restaurants") || pathname.startsWith("/admin/verifications/restaurants")) {
    return {
      title: "Restaurant Verification",
      searchPlaceholder: "Search restaurant, owner, or NIB...",
    };
  }
  if (pathname.startsWith("/admin/listings") || pathname.startsWith("/admin/verifications/food")) {
    return {
      title: "Food Listing Verification",
      searchPlaceholder: "Search portal...",
    };
  }
  if (pathname.startsWith("/admin/mediation")) {
    return {
      title: "Support & Mediation Center",
      searchPlaceholder: "Search ticket ID, customer, or subject...",
    };
  }
  if (pathname.startsWith("/admin/partners")) {
    return {
      title: "Active Partners",
      badge: "Malang Region",
      searchPlaceholder: "Search partners, orders, IDs...",
    };
  }
  if (pathname.startsWith("/admin/users")) {
    return {
      title: "Users Management",
      searchPlaceholder: "Quick search portal...",
    };
  }
  if (pathname.startsWith("/admin/settings")) {
    return {
      title: "Admin Settings",
      searchPlaceholder: "Quick search portal...",
    };
  }
  return {
    title: "Admin Dashboard Overview",
    searchPlaceholder: "Search restaurants, food items, or ticket ID...",
  };
}

export function AdminShell({
  pendingRestaurants = 0,
  pendingFood = 0,
  openTickets = 0,
  adminName = "Admin Morsel Bite",
  adminEmail = "ops@morselbite.id",
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [quickQuery, setQuickQuery] = useState("");
  const [dateFilter, setDateFilter] = useState<"Today" | "This Week" | "This Month">("Today");

  const meta = getPageMeta(pathname);

  const navItems = [
    {
      href: "/admin",
      label: "Dashboard Overview",
      icon: LayoutGrid,
      badge: 0,
      badgeTone: "neutral" as const,
      softActive: true,
    },
    {
      href: "/admin/restaurants",
      label: "Restaurant Verification",
      icon: Store,
      badge: pendingRestaurants,
      badgeTone: "amber" as const,
      softActive: false,
    },
    {
      href: "/admin/listings",
      label: "Food Listing Verification",
      icon: UtensilsCrossed,
      badge: pendingFood,
      badgeTone: "amber" as const,
      softActive: false,
    },
    {
      href: "/admin/mediation",
      label: "Support & Mediation Center",
      icon: Headphones,
      badge: openTickets,
      badgeTone: "red" as const,
      softActive: false,
    },
    {
      href: "/admin/partners",
      label: "Active Partners",
      icon: Handshake,
      badge: 0,
      badgeTone: "neutral" as const,
      softActive: false,
    },
    {
      href: "/admin/users",
      label: "Users",
      icon: Users,
      badge: 0,
      badgeTone: "neutral" as const,
      softActive: false,
    },
    {
      href: "/admin/settings",
      label: "Settings",
      icon: Settings,
      badge: 0,
      badgeTone: "neutral" as const,
      softActive: true,
    },
  ];

  function isItemActive(href: string): boolean {
    if (href === "/admin") return pathname === "/admin";
    if (href === "/admin/restaurants") {
      return (
        pathname.startsWith("/admin/restaurants") ||
        pathname.startsWith("/admin/verifications/restaurants")
      );
    }
    if (href === "/admin/listings") {
      return (
        pathname.startsWith("/admin/listings") ||
        pathname.startsWith("/admin/verifications/food")
      );
    }
    return pathname.startsWith(href);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.dispatchEvent(new Event("mb-auth-changed"));
    router.push("/login?role=admin");
    router.refresh();
  }

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = quickQuery.trim();
    if (!q) return;
    if (q.toUpperCase().startsWith("MB-") || q.toUpperCase().startsWith("#MB-")) {
      router.push("/admin/mediation");
      return;
    }
    router.push(`/admin/users?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F9FAF8] text-ink">
      {/* LEFT WHITE SIDEBAR */}
      <aside className="flex w-full flex-col justify-between border-b border-[#E5EAE4] bg-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex flex-col overflow-y-auto">
          {/* Brand Logo + Admin Portal Sublabel */}
          <div className="px-6 pt-6 pb-5">
            <Link href="/admin" className="block">
              <span className="font-heading text-2xl font-extrabold tracking-tight text-forest">
                morsel bite
              </span>
              <span className="mt-0.5 block text-[11px] font-medium text-ink-muted">
                Admin Portal
              </span>
            </Link>
          </div>

          {/* 7 Navigation Items with Live DB Badges */}
          <nav
            aria-label="Admin Portal Navigation"
            className="flex flex-row gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:space-y-1 lg:overflow-visible"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item.href);

              const itemClasses = active
                ? item.softActive
                  ? "bg-[#DDF5E3] text-[#1E5631] font-semibold"
                  : "bg-[#2C6B3F] text-white font-semibold shadow-2xs"
                : "text-[#3B443B] hover:bg-[#F3F6F2] hover:text-forest font-medium";

              const badgeClasses = active
                ? item.softActive
                  ? "bg-white text-[#1E5631]"
                  : item.badgeTone === "red"
                    ? "bg-white text-[#C81E1E]"
                    : "bg-white text-[#2C6B3F]"
                : item.badgeTone === "red"
                  ? "bg-[#FDE8E8] text-[#C81E1E]"
                  : item.badgeTone === "amber"
                    ? "bg-[#FDEFD9] text-[#9A5B13]"
                    : "bg-neutral-100 text-ink-muted";

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] transition ${itemClasses}`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="h-[17px] w-[17px] shrink-0" />
                    <span className="leading-snug lg:whitespace-normal whitespace-nowrap">
                      {item.label}
                    </span>
                  </span>
                  {item.badge > 0 && (
                    <span
                      className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${badgeClasses}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Admin Profile Card + Logout */}
        <div className="hidden lg:block border-t border-[#E5EAE4] p-4">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F4F6F3] px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2C6B3F] font-heading text-xs font-bold text-white">
                {adminName
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase())
                  .join("")}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-ink">
                  {adminName}
                </p>
                <p className="truncate text-[10.5px] text-ink-muted">
                  {adminEmail}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar Admin"
              aria-label="Logout"
              className="rounded-lg p-1.5 text-ink-muted hover:bg-danger-soft hover:text-danger-ink transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* RIGHT CONTENT COLUMN (TOP BAR + #F9FAF8 CANVAS) */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* TOP BAR */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E5EAE4] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="truncate font-heading text-lg sm:text-xl font-extrabold text-ink">
              {meta.title}
            </h1>
            {meta.badge && (
              <span className="hidden sm:inline-flex shrink-0 rounded-full bg-[#BCECC7] px-3 py-0.5 text-[11px] font-bold text-[#1E5631]">
                {meta.badge}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <form
              onSubmit={handleQuickSearch}
              className="relative hidden md:block"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder={meta.searchPlaceholder}
                className="h-9 w-56 lg:w-64 rounded-lg border border-[#DCE3DB] bg-[#F6F8F5] pl-8 pr-3 text-xs text-ink placeholder:text-neutral-400 focus:border-[#2C6B3F] focus:bg-white focus:outline-none"
              />
            </form>

            <button
              type="button"
              onClick={() =>
                setDateFilter((prev) =>
                  prev === "Today"
                    ? "This Week"
                    : prev === "This Week"
                      ? "This Month"
                      : "Today"
                )
              }
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DCE3DB] bg-white px-3 text-xs font-semibold text-ink hover:border-[#2C6B3F] transition cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5 text-ink-muted" />
              <span>{dateFilter}</span>
            </button>

            <Link
              href="/admin/mediation"
              aria-label="Notifikasi & Tiket Mediasi"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE3DB] bg-white text-ink hover:border-[#2C6B3F] transition"
            >
              <Bell className="h-4 w-4" />
              {(openTickets > 0 || pendingRestaurants > 0 || pendingFood > 0) && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#DC2626]" />
              )}
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE3DB] bg-white text-ink-muted hover:text-danger-ink cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
