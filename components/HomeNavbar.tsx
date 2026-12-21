"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Heart,
  LogOut,
  Search,
  ShoppingCart,
  User,
} from "lucide-react";
import { MorselLogo } from "./MorselLogo";
import type { SessionUser } from "@/lib/types";

const BASE_NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/guidelines", label: "Guidelines" },
  { href: "/menu", label: "Menu" },
];

const CUSTOMER_NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/orders", label: "Delivery Status" },
  { href: "/about", label: "About" },
  { href: "/guidelines", label: "Guidelines" },
];

interface HomeNavbarProps {
  showDeliveryStatus?: boolean;
}

export function HomeNavbar({ showDeliveryStatus = false }: HomeNavbarProps) {
  const navLinks = showDeliveryStatus ? CUSTOMER_NAV_LINKS : BASE_NAV_LINKS;
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    let mounted = true;
    async function fetchState() {
      try {
        const [meRes, cartRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/cart", { cache: "no-store" }),
        ]);
        if (meRes.ok) {
          const data = (await meRes.json()) as { user: SessionUser | null };
          if (mounted) setUser(data.user ?? null);
        }
        if (cartRes.ok) {
          const cData = (await cartRes.json()) as { totalItems?: number };
          if (mounted) setCartCount(cData.totalItems ?? 0);
        }
      } catch {
        // ignore network errors during hydration
      }
    }
    fetchState();
    const handler = () => fetchState();
    window.addEventListener("mb-auth-changed", handler);
    window.addEventListener("mb-cart-changed", handler);
    return () => {
      mounted = false;
      window.removeEventListener("mb-auth-changed", handler);
      window.removeEventListener("mb-cart-changed", handler);
    };
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.dispatchEvent(new Event("mb-auth-changed"));
    router.refresh();
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/menu?q=${encodeURIComponent(q)}` : "/menu");
  }

  const accountHref = user
    ? user.role === "admin"
      ? "/admin"
      : user.role === "mitra"
        ? "/mitra"
        : "/orders"
    : "/login";

  return (
    <header className="sticky top-0 z-30 w-full border-b border-neutral-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Centered Brand Logo Row (Exact Figma 729:835) */}
        <div className="flex justify-center pt-4 pb-2.5 sm:pt-5 sm:pb-3">
          <MorselLogo variant="terracotta" size="md" href="/" />
        </div>

        {/* Bottom Utility & Navigation Bar */}
        <div className="flex items-center justify-between gap-3 pb-3.5 sm:pb-4">
          {/* Left: Create Account Pill (or Active Account Pill when signed in) */}
          <div className="flex shrink-0 items-center gap-1.5">
            {user ? (
              <>
                <Link
                  href={accountHref}
                  className="inline-flex h-9 items-center rounded-full border border-forest px-4 sm:px-5 text-xs font-semibold text-forest transition hover:bg-forest hover:text-cream"
                >
                  <span className="max-w-[115px] truncate">
                    {user.role === "admin"
                      ? "Admin Portal"
                      : user.role === "mitra"
                        ? "My Store"
                        : user.full_name?.split(" ")[0] ?? user.username}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  title="Keluar"
                  className="rounded-full p-1.5 text-ink-muted hover:bg-neutral-100 hover:text-danger-ink transition cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-full border border-ink/85 bg-white px-5 sm:px-6 text-xs font-medium text-ink transition hover:border-forest hover:bg-forest hover:text-cream"
              >
                Create Account
              </Link>
            )}
          </div>

          {/* Center: Navigation Links (Home, About, Guidelines, Menu) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 lg:gap-9"
          >
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-[13px] transition ${
                    active
                      ? "font-semibold text-forest"
                      : "font-normal text-ink/75 hover:text-forest"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Search food.. + Cart, Heart, User Icons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden sm:block"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search food.."
                className="h-8 w-36 lg:w-48 rounded-full border border-neutral-200 bg-white pl-8 pr-3 text-xs text-ink placeholder:text-neutral-400 focus:border-forest focus:outline-none"
              />
            </form>

            <div className="flex items-center gap-1 sm:gap-1.5">
              <Link
                href="/cart"
                aria-label="Shopping Cart"
                className="relative rounded-full p-1.5 text-ink hover:bg-neutral-100 hover:text-forest transition"
              >
                <ShoppingCart className="h-[18px] w-[18px] stroke-[2.2]" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </Link>

              <Link
                href="/favorites"
                aria-label="Favorites"
                className="rounded-full p-1.5 text-ink hover:bg-neutral-100 hover:text-terracotta transition"
              >
                <Heart className="h-[18px] w-[18px] fill-ink stroke-ink hover:fill-terracotta hover:stroke-terracotta transition" />
              </Link>

              <Link
                href={accountHref}
                aria-label={user ? "Account" : "Sign In"}
                className="rounded-full p-1.5 text-ink hover:bg-neutral-100 hover:text-forest transition"
              >
                <User className="h-[18px] w-[18px] fill-ink stroke-ink" />
              </Link>
            </div>
          </div>
        </div>

        {/* Compact Mobile Navigation Links */}
        <nav
          aria-label="Mobile Navigation"
          className="flex md:hidden items-center justify-center gap-6 border-t border-neutral-100 py-2.5 text-xs"
        >
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  active
                    ? "font-semibold text-forest"
                    : "font-medium text-ink-muted hover:text-forest"
                }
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
