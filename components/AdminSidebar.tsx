"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CheckCircle2,
  Headphones,
  LayoutDashboard,
  LogOut,
  Settings,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { MorselLogo } from "./MorselLogo";

interface AdminSidebarProps {
  pendingRestaurants?: number;
  pendingFood?: number;
  openTickets?: number;
  adminName?: string;
}

export function AdminSidebar({
  pendingRestaurants = 0,
  pendingFood = 0,
  openTickets = 0,
  adminName = "Admin Morsel Bite",
}: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    {
      href: "/admin",
      label: "Dashboard Overview",
      icon: LayoutDashboard,
      badge: 0,
      badgeStyle: "",
    },
    {
      href: "/admin/verifications/restaurants",
      label: "Restaurant Verification",
      icon: Store,
      badge: pendingRestaurants,
      badgeStyle: "bg-amber-soft text-amber-ink",
    },
    {
      href: "/admin/verifications/food",
      label: "Food Listing Verification",
      icon: UtensilsCrossed,
      badge: pendingFood,
      badgeStyle: "bg-cream-muted text-ink",
    },
    {
      href: "/admin/mediation",
      label: "Support & Mediation Center",
      icon: Headphones,
      badge: openTickets,
      badgeStyle: "bg-danger-soft text-danger-ink",
    },
    {
      href: "/admin/partners",
      label: "Active Partners",
      icon: CheckCircle2,
      badge: 0,
      badgeStyle: "",
    },
    {
      href: "/admin/users",
      label: "Users",
      icon: Users,
      badge: 0,
      badgeStyle: "",
    },
    {
      href: "/admin/settings",
      label: "Settings",
      icon: Settings,
      badge: 0,
      badgeStyle: "",
    },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.dispatchEvent(new Event("mb-auth-changed"));
    router.push("/login?role=admin");
    router.refresh();
  }

  return (
    <aside className="flex w-full flex-col justify-between border-b border-cream-border bg-surface lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r lg:min-h-screen">
      <div>
        <div className="px-6 py-6 border-b border-cream-border/70">
          <MorselLogo
            variant="forest"
            size="sm"
            href="/admin"
            subtitle="Admin Portal"
          />
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-forest-soft text-forest font-semibold"
                    : "text-ink-muted hover:bg-cream hover:text-forest"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${item.badgeStyle}`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Admin User Card */}
      <div className="border-t border-cream-border p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-cream">
              MB
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-ink">{adminName}</p>
              <p className="truncate text-[11px] text-ink-muted">
                Operations Lead
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-danger-soft hover:text-danger-ink transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
