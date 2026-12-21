"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShoppingCart,
} from "lucide-react";
import { HomeNavbar } from "@/components/HomeNavbar";
import { CustomerFooter } from "@/components/CustomerFooter";
import {
  FigmaCartItemCard,
  formatRpDot,
  type CartItemCardData,
} from "@/components/FigmaCartItemCard";

interface CartGroup {
  mitra_id: number;
  business_name: string;
  mitra_address: string | null;
  mitra_city: string | null;
  free_delivery: boolean;
  originalSubtotal: number;
  subtotal: number;
  totalSavings: number;
  itemCount: number;
  items: CartItemCardData[];
}

export default function CartPage() {
  const [groups, setGroups] = useState<CartGroup[]>([]);
  const [selectedMitraId, setSelectedMitraId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      const data = (await res.json()) as { ok?: boolean; groups?: CartGroup[] };
      if (data.ok) {
        const nextGroups = data.groups ?? [];
        setGroups(nextGroups);
        setSelectedMitraId((prev) =>
          prev && nextGroups.some((g) => g.mitra_id === prev)
            ? prev
            : nextGroups[0]?.mitra_id ?? null
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadCart();
    });
    const handler = () => {
      void loadCart();
    };
    window.addEventListener("mb-auth-changed", handler);
    return () => {
      active = false;
      window.removeEventListener("mb-auth-changed", handler);
    };
  }, [loadCart]);

  const activeGroup =
    groups.find((g) => g.mitra_id === selectedMitraId) ?? groups[0] ?? null;

  async function handleUpdateQty(cartItemId: number, nextQty: number) {
    setBusyId(cartItemId);
    setError(null);
    try {
      if (nextQty <= 0) {
        await fetch(`/api/cart/${cartItemId}`, { method: "DELETE" });
      } else {
        const res = await fetch(`/api/cart/${cartItemId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity: nextQty }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error ?? "Gagal mengubah jumlah item.");
          return;
        }
      }
      window.dispatchEvent(new Event("mb-cart-changed"));
      await loadCart();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(cartItemId: number) {
    setBusyId(cartItemId);
    setError(null);
    try {
      await fetch(`/api/cart/${cartItemId}`, { method: "DELETE" });
      window.dispatchEvent(new Event("mb-cart-changed"));
      await loadCart();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <HomeNavbar showDeliveryStatus />

      <main className="mx-auto w-full max-w-6xl flex-1 bg-white px-4 pt-9 pb-20 sm:px-6 lg:px-8">
        {/* Page Header: Terracotta/Brown Cart Icon + "My Cart" (Exact Figma Cart customer.png) */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-[#6E5341]">
            <ShoppingCart className="h-8 w-8 sm:h-9 sm:w-9 stroke-[2.1]" />
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight">
              My Cart
            </h1>
          </div>

          <Link
            href="/menu"
            className="rounded-full border border-neutral-300 bg-white px-4 py-1.5 text-xs font-semibold text-ink hover:border-forest hover:text-forest transition"
          >
            + Add more food
          </Link>
        </div>

        {error && (
          <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-danger-ink/25 bg-danger-soft px-4 py-3 text-xs font-semibold text-danger-ink">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="h-72 animate-pulse rounded-[28px] bg-neutral-100" />
            </div>
            <div className="lg:col-span-5">
              <div className="h-64 animate-pulse rounded-[28px] bg-neutral-100" />
            </div>
          </div>
        ) : groups.length === 0 ? (
          <div className="mt-10 rounded-[28px] border border-neutral-200 bg-white p-12 text-center shadow-[0_10px_32px_rgba(0,0,0,0.06)]">
            <ShoppingCart className="mx-auto h-12 w-12 text-[#A86E4E]/45" />
            <h2 className="mt-4 font-heading text-xl font-bold text-ink">
              Keranjang Kamu Masih Kosong
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted">
              Jelajahi makanan surplus segar dari restoran lokal favorit di
              Malang, atau coba akun demo <code>@sari</code> lewat Quick Demo
              Switcher di kanan bawah.
            </p>
            <Link
              href="/menu"
              className="mt-6 inline-flex items-center gap-2 rounded-full border-[1.5px] border-forest bg-white px-7 py-2.5 text-xs font-bold text-ink hover:bg-forest hover:text-cream transition"
            >
              Browse Surplus Menu
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* LEFT COLUMN: Per-Restaurant Rounded White Cards */}
            <div className="space-y-7 lg:col-span-7">
              {groups.map((group) => {
                const isSelected = activeGroup?.mitra_id === group.mitra_id;
                return (
                  <section
                    key={group.mitra_id}
                    onClick={() => setSelectedMitraId(group.mitra_id)}
                    className={`rounded-[28px] bg-white p-5 sm:p-7 shadow-[0_10px_32px_rgba(0,0,0,0.08)] transition cursor-pointer border ${
                      isSelected
                        ? groups.length > 1
                          ? "border-forest/60 ring-2 ring-forest/15"
                          : "border-neutral-100"
                        : "border-neutral-100 hover:border-neutral-300"
                    }`}
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-heading text-xl sm:text-2xl font-semibold text-[#6E5341]">
                        {group.business_name}
                      </h2>

                      {groups.length > 1 && (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                            isSelected
                              ? "bg-forest-soft text-forest"
                              : "bg-neutral-100 text-ink-muted"
                          }`}
                        >
                          {isSelected && (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          {isSelected
                            ? "Selected for Checkout"
                            : "Select Store"}
                        </span>
                      )}
                    </div>

                    <div className="space-y-4">
                      {group.items.map((item) => (
                        <FigmaCartItemCard
                          key={item.cart_item_id}
                          item={item}
                          busy={busyId === item.cart_item_id}
                          onUpdateQty={handleUpdateQty}
                          onRemove={handleRemove}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>

            {/* RIGHT COLUMN: Sticky "Order Summary" Card */}
            {activeGroup && (
              <aside className="lg:col-span-5 lg:sticky lg:top-32">
                <div className="rounded-[28px] border border-neutral-100 bg-white p-6 sm:p-7 shadow-[0_10px_32px_rgba(0,0,0,0.08)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-heading text-base sm:text-lg font-semibold text-[#6E5341]">
                      Order Summary
                    </h2>
                    {groups.length > 1 && (
                      <span className="rounded-full bg-forest-soft px-2.5 py-0.5 text-[11px] font-semibold text-forest">
                        {activeGroup.business_name}
                      </span>
                    )}
                  </div>

                  <hr className="my-4 border-neutral-200" />

                  <dl className="space-y-2.5 text-xs sm:text-[13px]">
                    <div className="flex items-center justify-between">
                      <dt className="text-neutral-400">Items</dt>
                      <dd className="font-bold text-ink">
                        {activeGroup.itemCount}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-neutral-400">Sub Total</dt>
                      <dd className="font-bold text-ink">
                        {formatRpDot(activeGroup.originalSubtotal)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-neutral-400">Taxes</dt>
                      <dd className="font-bold text-ink">Rp.0</dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-neutral-400">Discount</dt>
                      <dd className="font-bold text-terracotta">
                        -{formatRpDot(activeGroup.totalSavings)}
                      </dd>
                    </div>
                  </dl>

                  <hr className="my-4 border-neutral-200" />

                  <div className="flex items-center justify-between text-sm sm:text-[15px]">
                    <span className="font-semibold text-[#6E5341]">Total</span>
                    <span className="font-heading font-extrabold text-ink">
                      {formatRpDot(activeGroup.subtotal)}
                    </span>
                  </div>

                  <div className="mt-6 flex justify-center">
                    <Link
                      href={`/checkout?mitraId=${activeGroup.mitra_id}`}
                      className="inline-flex h-11 w-full max-w-[230px] items-center justify-center rounded-full border-[1.5px] border-forest bg-white px-8 font-heading text-sm font-bold text-ink shadow-2xs transition hover:bg-forest hover:text-cream"
                    >
                      Check Out
                    </Link>
                  </div>
                </div>
              </aside>
            )}
          </div>
        )}
      </main>

      <CustomerFooter />
    </div>
  );
}
