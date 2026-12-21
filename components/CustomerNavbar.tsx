"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Heart,
  LogOut,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
} from "lucide-react";
import { MorselLogo } from "./MorselLogo";
import type { SessionUser } from "@/lib/types";

interface CustomerNavbarProps {
  showPromoBar?: boolean;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/cart", label: "Cart" },
  { href: "/orders", label: "Delivery Status" },
  { href: "/favorites", label: "Favorites" },
];

export function CustomerNavbar({ showPromoBar = true }: CustomerNavbarProps) {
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
        // ignore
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
    router.push("/login");
    router.refresh();
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/menu?q=${encodeURIComponent(q)}` : "/menu");
  }

  return (
    <>
      {/* Promo bar scrolls away cleanly so the sticky header stays slim (~64px) */}
      {showPromoBar && (
        <div className="w-full bg-sage/85 px-4 py-1.5 text-center text-[11px] font-semibold tracking-wider text-forest uppercase">
          GET 5% OFF ON YOUR FIRST PURCHASE. USE: &ldquo;MORS3LBITE&rdquo; AT CHECKOUT
        </div>
      )}

      <header className="sticky top-0 z-30 w-full border-b border-cream-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Logo */}
          <div className="flex shrink-0 items-center">
            <MorselLogo variant="terracotta" size="sm" href="/" />
          </div>

          {/* Center: Navigation Links */}
          <nav className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm font-medium transition py-1 ${
                    active
                      ? "text-forest font-semibold border-b-2 border-forest"
                      : "text-ink-muted hover:text-forest"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Compact Search, Utility Icons & Account Pill */}
          <div className="flex items-center gap-2.5">
            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden lg:block"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search food..."
                className="w-44 rounded-full border border-cream-border bg-cream-elevated py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
              />
            </form>

            <Link
              href="/cart"
              aria-label="Shopping Cart"
              className="relative rounded-full p-2 text-ink hover:bg-cream hover:text-forest transition"
            >
              <ShoppingCart className="h-[18px] w-[18px]" />
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-cream">
                  {cartCount}
                </span>
              )}
            </Link>

            <Link
              href="/favorites"
              aria-label="Favorites"
              className="rounded-full p-2 text-ink hover:bg-cream hover:text-terracotta transition"
            >
              <Heart className="h-[18px] w-[18px]" />
            </Link>

            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href={
                    user.role === "admin"
                      ? "/admin"
                      : user.role === "mitra"
                        ? "/mitra"
                        : "/orders"
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-forest px-3.5 py-1.5 text-xs font-semibold text-forest hover:bg-forest hover:text-cream transition"
                >
                  {user.role === "admin" ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : user.role === "mitra" ? (
                    <Store className="h-3.5 w-3.5" />
                  ) : (
                    <User className="h-3.5 w-3.5" />
                  )}
                  <span className="max-w-[90px] truncate">
                    {user.role === "admin"
                      ? "Admin"
                      : user.role === "mitra"
                        ? "My Store"
                        : user.full_name?.split(" ")[0] ?? user.username}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Keluar"
                  className="rounded-full p-1.5 text-ink-muted hover:bg-cream hover:text-danger-ink transition cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="rounded-full bg-forest px-4 py-1.5 text-xs font-semibold text-cream hover:bg-forest-hover transition"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
