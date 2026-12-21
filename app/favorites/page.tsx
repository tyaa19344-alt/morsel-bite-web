"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingCart, Trash2, UtensilsCrossed } from "lucide-react";
import { CustomerNavbar } from "@/components/CustomerNavbar";
import { CustomerFooter } from "@/components/CustomerFooter";
import { formatRupiah, formatTimeRange } from "@/lib/format";
import { resolveMenuImage } from "@/lib/food-visuals";

interface FavoriteItem {
  item_id: number;
  item_name: string;
  description: string | null;
  category_name: string;
  business_name: string;
  original_price: number;
  discount_percent: number;
  discounted_price: number;
  stock_quantity: number;
  pickup_start: string | null;
  pickup_end: string | null;
  image_url: string | null;
}

export default function FavoritesPage() {
  const [items, setItems] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/favorites", { cache: "no-store" });
      const data = (await res.json()) as { ok?: boolean; favorites?: FavoriteItem[] };
      if (data.ok) setItems(data.favorites ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadFavorites();
    });
    return () => {
      active = false;
    };
  }, [loadFavorites]);

  async function removeFavorite(itemId: number) {
    await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId }),
    });
    setItems((prev) => prev.filter((i) => i.item_id !== itemId));
  }

  async function addToCart(itemId: number) {
    const res = await fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, quantity: 1 }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    setMessage(data.message ?? data.error ?? null);
    window.dispatchEvent(new Event("mb-cart-changed"));
  }

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <CustomerNavbar showPromoBar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-forest sm:text-3xl">
              Favorite Surplus Food
            </h1>
            <p className="mt-1 text-xs text-ink-muted">
              Menu favorit yang Anda simpan dari restoran mitra di Malang.
            </p>
          </div>
          <Link
            href="/menu"
            className="rounded-full bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest-hover transition"
          >
            Jelajahi Menu Lain
          </Link>
        </div>

        {message && (
          <div className="mt-4 rounded-2xl bg-forest-soft px-4 py-3 text-xs font-semibold text-forest">
            {message}{" "}
            <Link href="/cart" className="underline ml-2">
              Buka Keranjang
            </Link>
          </div>
        )}

        {loading ? (
          <div className="mt-8 text-center text-sm text-ink-muted">
            Memuat daftar favorit...
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-cream-border bg-surface p-12 text-center">
            <Heart className="mx-auto h-10 w-10 text-terracotta/50" />
            <p className="mt-3 font-heading text-lg font-bold text-ink">
              Belum ada menu favorit
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Login sebagai @budi atau klik ikon hati pada katalog menu.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div
                key={item.item_id}
                className="flex flex-col overflow-hidden rounded-3xl border border-cream-border bg-surface shadow-sm"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-cream-muted">
                  {resolveMenuImage(item.image_url) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolveMenuImage(item.image_url)!}
                      alt={item.item_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-forest/60">
                      <UtensilsCrossed className="h-8 w-8" />
                      <span className="mt-1 text-xs font-semibold">{item.item_name}</span>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-terracotta px-2.5 py-1 text-[11px] font-bold text-cream shadow-sm">
                    {item.discount_percent}% OFF
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFavorite(item.item_id)}
                    aria-label="Hapus favorit"
                    className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-surface/95 text-ink-muted shadow-md hover:text-danger-ink cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <span className="text-xs font-semibold text-forest">
                    {item.business_name}
                  </span>
                  <h2 className="mt-1 font-heading text-base font-bold text-ink line-clamp-1">
                    {item.item_name}
                  </h2>
                  <p className="mt-1 text-xs text-ink-muted">
                    Pickup {formatTimeRange(item.pickup_start, item.pickup_end)} ·
                    Sisa {item.stock_quantity} porsi
                  </p>
                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between border-t border-cream-border pt-3.5">
                      <div>
                        <p className="text-[11px] text-ink-muted line-through">
                          {formatRupiah(item.original_price)}
                        </p>
                        <p className="font-heading text-lg font-extrabold text-forest">
                          {formatRupiah(item.discounted_price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addToCart(item.item_id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-forest px-3.5 text-xs font-semibold text-cream hover:bg-forest-hover cursor-pointer"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Cart
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <CustomerFooter />
    </div>
  );
}
