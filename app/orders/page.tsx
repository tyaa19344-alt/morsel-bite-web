"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  KeyRound,
  Package,
  Star,
  Store,
  Truck,
} from "lucide-react";
import { CustomerNavbar } from "@/components/CustomerNavbar";
import { CustomerFooter } from "@/components/CustomerFooter";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/food-visuals";

interface OrderListItem {
  order_id: number;
  tracking_code: string;
  business_name: string;
  order_type: "pickup" | "delivery";
  status: string;
  total_price: number;
  payment_method: string;
  pickup_pin: string | null;
  driver_name: string | null;
  rejection_reason: string | null;
  created_at: string;
  items: Array<{
    item_id: number;
    item_name: string;
    quantity: number;
    review: { rating: number } | null;
  }>;
}

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauth, setUnauth] = useState(false);

  useEffect(() => {
    fetch("/api/orders", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          setUnauth(true);
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          orders?: OrderListItem[];
        };
        if (data.ok) setOrders(data.orders ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <CustomerNavbar showPromoBar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-forest sm:text-3xl">
              Delivery Status &amp; Order History
            </h1>
            <p className="mt-1 text-xs text-ink-muted">
              Lacak status pesanan real-time, lihat 4-digit PIN Pickup, dan
              kirim ulasan setelah pesanan selesai.
            </p>
          </div>
          <Link
            href="/menu"
            className="rounded-full bg-forest px-5 py-2.5 text-xs font-semibold text-cream hover:bg-forest-hover transition"
          >
            Pesan Makanan Surplus
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 text-center text-sm text-ink-muted">
            Memuat riwayat pesanan dari PostgreSQL...
          </div>
        ) : unauth ? (
          <div className="mt-8 rounded-3xl border border-cream-border bg-surface p-10 text-center">
            <p className="font-heading text-lg font-bold text-forest">
              Silakan Login untuk Melihat Pesanan
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Gunakan Quick Demo Switcher → <strong>@budi</strong> untuk melihat
              pesanan <code>#MB-0001</code> &amp; <code>#MB-0002</code>.
            </p>
            <Link
              href="/login?next=/orders"
              className="mt-4 inline-flex rounded-full bg-forest px-6 py-2.5 text-xs font-semibold text-cream"
            >
              Masuk Sekarang
            </Link>
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-cream-border bg-surface p-10 text-center">
            <Package className="mx-auto h-10 w-10 text-forest/40" />
            <p className="mt-3 font-heading text-lg font-bold text-ink">
              Belum ada pesanan
            </p>
            <Link
              href="/menu"
              className="mt-4 inline-flex rounded-full bg-forest px-5 py-2 text-xs font-semibold text-cream"
            >
              Mulai Jelajahi Menu
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {orders.map((order) => {
              const statusMeta =
                ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.ordered;
              const isCompleted =
                order.status === "picked_up" || order.status === "arrived";
              const unreviewedCount = order.items.filter(
                (it) => !it.review
              ).length;

              return (
                <article
                  key={order.order_id}
                  className="rounded-3xl border border-cream-border bg-surface p-5 shadow-sm hover:border-forest/40 transition"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-forest bg-forest-soft px-2.5 py-0.5 rounded-full">
                          #{order.tracking_code}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted uppercase">
                          {order.order_type === "pickup" ? (
                            <KeyRound className="h-3 w-3 text-forest" />
                          ) : (
                            <Truck className="h-3 w-3 text-terracotta" />
                          )}
                          {order.order_type} · {order.payment_method}
                        </span>
                      </div>

                      <h2 className="flex items-center gap-1.5 font-heading text-lg font-bold text-ink">
                        <Store className="h-4 w-4 text-forest" />
                        {order.business_name}
                      </h2>

                      <p className="text-xs text-ink-muted">
                        {order.items
                          .map((i) => `${i.quantity}x ${i.item_name}`)
                          .join(", ")}{" "}
                        · {formatDateTime(order.created_at)}
                      </p>

                      {order.order_type === "pickup" &&
                        order.pickup_pin &&
                        order.status !== "declined" &&
                        order.status !== "cancelled" && (
                          <p className="inline-flex items-center gap-1.5 rounded-xl bg-forest-soft px-3 py-1 text-xs font-semibold text-forest">
                            <KeyRound className="h-3.5 w-3.5" />
                            Pickup PIN:{" "}
                            <span className="font-mono text-sm font-extrabold tracking-widest">
                              {order.pickup_pin}
                            </span>
                          </p>
                        )}

                      {order.rejection_reason && (
                        <p className="text-xs font-medium text-danger-ink">
                          Alasan ditolak: {order.rejection_reason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-row items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] text-ink-muted">Total Bayar</p>
                        <p className="font-heading text-xl font-extrabold text-forest">
                          {formatRupiah(order.total_price)}
                        </p>
                      </div>

                      <Link
                        href={`/orders/${order.tracking_code}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest-hover transition"
                      >
                        {isCompleted && unreviewedCount > 0 ? (
                          <>
                            <Star className="h-3.5 w-3.5" />
                            Beri Ulasan
                          </>
                        ) : (
                          <>
                            Lacak Detail
                            <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <CustomerFooter />
    </div>
  );
}
