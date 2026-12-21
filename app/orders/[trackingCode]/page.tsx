"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Headphones,
  KeyRound,
  Leaf,
  MapPin,
  Star,
  Store,
  Truck,
  X,
} from "lucide-react";
import { CustomerNavbar } from "@/components/CustomerNavbar";
import { CustomerFooter } from "@/components/CustomerFooter";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/food-visuals";

interface OrderDetail {
  order_id: number;
  tracking_code: string;
  business_name: string;
  mitra_address: string | null;
  mitra_city: string | null;
  order_type: "pickup" | "delivery";
  status: string;
  delivery_address: string | null;
  delivery_fee: number;
  total_price: number;
  total_savings: number;
  total_portions: number;
  payment_method: string;
  pickup_pin: string | null;
  customer_note: string | null;
  rejection_reason: string | null;
  driver_name: string | null;
  driver_vehicle: string | null;
  created_at: string;
  items: Array<{
    order_item_id: number;
    item_id: number;
    item_name: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
    review: {
      review_id: number;
      rating: number;
      comment: string | null;
    } | null;
  }>;
  history: Array<{
    history_id: number;
    status: string;
    changed_at: string;
  }>;
}

function OrderTrackingDetailContent() {
  const params = useParams<{ trackingCode: string }>();
  const trackingCode = params.trackingCode;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Review state per item_id
  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [comments, setComments] = useState<Record<number, string>>({});
  const [submittingReviewId, setSubmittingReviewId] = useState<number | null>(
    null
  );

  // Help / Ticket modal
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketDesc, setTicketDesc] = useState("");
  const [ticketPriority, setTicketPriority] = useState<"normal" | "urgent">(
    "urgent"
  );
  const [ticketSubmitting, setTicketSubmitting] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${trackingCode}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        order?: OrderDetail;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.order) {
        setError(data.error ?? "Pesanan tidak ditemukan.");
        return;
      }
      setOrder(data.order);
      const initRatings: Record<number, number> = {};
      const initComments: Record<number, string> = {};
      for (const it of data.order.items) {
        initRatings[it.item_id] = it.review?.rating ?? 5;
        initComments[it.item_id] = it.review?.comment ?? "";
      }
      setRatings(initRatings);
      setComments(initComments);
    } finally {
      setLoading(false);
    }
  }, [trackingCode]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadOrder();
    });
    return () => {
      active = false;
    };
  }, [loadOrder]);

  async function handleCancel() {
    if (!order) return;
    const res = await fetch(`/api/orders/${order.tracking_code}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setError(data.error ?? "Gagal membatalkan pesanan.");
      return;
    }
    setNotice("Pesanan dibatalkan dan stok makanan dikembalikan.");
    await loadOrder();
  }

  async function submitReview(itemId: number) {
    if (!order) return;
    setSubmittingReviewId(itemId);
    setError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.order_id,
          itemId,
          rating: ratings[itemId] ?? 5,
          comment: comments[itemId] ?? "",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal menyimpan ulasan.");
        return;
      }
      setNotice("Terima kasih! Ulasan Anda sudah tersimpan ke database.");
      await loadOrder();
    } finally {
      setSubmittingReviewId(null);
    }
  }

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    setTicketSubmitting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.order_id,
          category: "order_issue",
          subject: ticketSubject,
          description: ticketDesc,
          priority: ticketPriority,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        ticket?: { ticket_code: string };
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal mengirim tiket.");
        return;
      }
      setTicketOpen(false);
      setTicketSubject("");
      setTicketDesc("");
      setNotice(
        `Tiket bantuan #${data.ticket?.ticket_code} terkirim ke Admin Mediation Center.`
      );
    } finally {
      setTicketSubmitting(false);
    }
  }

  const steps =
    order?.order_type === "pickup"
      ? [
          { key: "ordered", label: "Order Placed" },
          { key: "prepared", label: "Siap Diambil" },
          { key: "picked_up", label: "Picked Up" },
        ]
      : [
          { key: "ordered", label: "Order Placed" },
          { key: "prepared", label: "Preparing" },
          { key: "on_delivery", label: "On The Way" },
          { key: "arrived", label: "Delivered" },
        ];

  const statusMeta = order
    ? ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.ordered
    : null;
  const isCompleted =
    order?.status === "picked_up" || order?.status === "arrived";

  return (
    <div className="min-h-screen flex flex-col bg-cream">
      <CustomerNavbar showPromoBar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-forest transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Daftar Pesanan
        </Link>

        {notice && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-forest text-cream px-4 py-3 text-xs font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-danger-soft px-4 py-3 text-xs font-semibold text-danger-ink">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading || !order ? (
          <div className="mt-8 rounded-3xl border border-cream-border bg-surface p-10 text-center text-sm text-ink-muted">
            {loading ? "Memuat detail pelacakan pesanan..." : "Data tidak tersedia."}
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            {/* Hero Status Banner matching Figma 744:3892 */}
            <section className="rounded-3xl border border-forest/20 bg-forest-soft p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/10 px-3 py-1 text-[11px] font-bold uppercase text-forest">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Payment Confirmed · {order.payment_method}
                  </span>
                  <h1 className="mt-2 font-heading text-2xl font-extrabold text-forest sm:text-3xl">
                    {statusMeta?.label}
                  </h1>
                  <p className="mt-1 text-xs text-ink-muted">
                    Dipesan pada {formatDateTime(order.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-cream-border bg-surface px-4 py-2 font-mono text-xs font-bold text-ink">
                    #{order.tracking_code}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTicketOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-forest/30 bg-surface px-4 py-2 text-xs font-semibold text-forest hover:bg-forest hover:text-cream transition cursor-pointer"
                  >
                    <Headphones className="h-3.5 w-3.5" />
                    Need Help? Contact Admin
                  </button>
                  {order.status === "ordered" && (
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="rounded-full bg-danger-soft px-4 py-2 text-xs font-semibold text-danger-ink hover:bg-danger-ink hover:text-cream transition cursor-pointer"
                    >
                      Batalkan
                    </button>
                  )}
                </div>
              </div>

              {/* Stepper */}
              {order.status !== "declined" && order.status !== "cancelled" ? (
                <div className="mt-6 grid grid-cols-1 gap-3 border-t border-forest/15 pt-5 sm:grid-cols-3 md:grid-cols-4">
                  {steps.map((st, idx) => {
                    const historyMatch = order.history.find(
                      (h) => h.status === st.key
                    );
                    const done = Boolean(historyMatch);
                    return (
                      <div
                        key={st.key}
                        className={`flex items-center gap-3 rounded-2xl p-3 ${
                          done ? "bg-surface shadow-xs" : "bg-surface/40 opacity-65"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                            done
                              ? "bg-forest text-cream"
                              : "border border-forest/30 text-forest"
                          }`}
                        >
                          {done ? "✓" : idx + 1}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-ink">
                            {st.label}
                          </p>
                          <p className="text-[11px] text-ink-muted">
                            {historyMatch
                              ? formatDateTime(historyMatch.changed_at)
                              : "Menunggu"}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-danger-ink/25 bg-danger-soft p-4 text-xs text-danger-ink">
                  <p className="font-bold uppercase">
                    Pesanan {order.status === "declined" ? "Ditolak Mitra" : "Dibatalkan"}
                  </p>
                  {order.rejection_reason && (
                    <p className="mt-1">Alasan: {order.rejection_reason}</p>
                  )}
                </div>
              )}
            </section>

            {/* 2-Column Details */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left: Pickup PIN or Delivery Driver + Order Timeline */}
              <div className="space-y-5 lg:col-span-6">
                {order.order_type === "pickup" ? (
                  <div className="rounded-3xl border border-forest/25 bg-surface p-6 shadow-sm">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
                      <KeyRound className="h-4 w-4" />
                      Pickup Verification PIN
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      Tunjukkan 4 digit PIN ini kepada kasir{" "}
                      <strong>{order.business_name}</strong> saat mengambil
                      makanan surplus Anda.
                    </p>
                    <div className="mt-4 flex items-center justify-center rounded-2xl border-2 border-dashed border-forest/40 bg-cream py-6">
                      <span className="font-mono text-4xl font-extrabold tracking-[0.4em] text-forest">
                        {order.pickup_pin ?? "----"}
                      </span>
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
                      <MapPin className="h-3.5 w-3.5 text-terracotta" />
                      Lokasi ambil: {order.mitra_address}, {order.mitra_city}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-3xl border border-cream-border bg-surface p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-forest">
                        <Truck className="h-4 w-4" />
                        Live Delivery Info
                      </span>
                      <span className="rounded-full bg-terracotta-soft px-2.5 py-0.5 text-[11px] font-bold text-terracotta">
                        Malang Delivery
                      </span>
                    </div>

                    <div className="rounded-2xl bg-cream p-4">
                      <p className="text-[11px] font-bold uppercase text-ink-muted">
                        Alamat Tujuan
                      </p>
                      <p className="mt-1 text-sm font-semibold text-ink">
                        {order.delivery_address}
                      </p>
                      {order.customer_note && (
                        <p className="mt-1 text-xs text-terracotta">
                          Catatan: &ldquo;{order.customer_note}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl border border-cream-border p-4">
                      <p className="text-[11px] font-bold uppercase text-ink-muted">
                        Kurir Pengantar
                      </p>
                      {order.driver_name ? (
                        <div className="mt-1.5">
                          <p className="font-heading text-base font-bold text-ink">
                            {order.driver_name}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {order.driver_vehicle}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-ink-muted">
                          Menunggu restoran menugaskan kurir pengantar.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Status History Log */}
                <div className="rounded-3xl border border-cream-border bg-surface p-6 shadow-sm">
                  <h2 className="flex items-center gap-2 font-heading text-sm font-bold text-ink">
                    <Clock className="h-4 w-4 text-forest" />
                    Riwayat Status (order_status_history)
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {order.history.map((h) => (
                      <li
                        key={h.history_id}
                        className="flex items-center justify-between text-xs border-b border-cream-border/60 pb-2 last:border-0"
                      >
                        <span className="font-semibold text-ink capitalize">
                          {ORDER_STATUS_META[h.status]?.label ?? h.status}
                        </span>
                        <span className="text-ink-muted">
                          {formatDateTime(h.changed_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right: Restaurant, Items, Totals & Review Form */}
              <div className="space-y-5 lg:col-span-6">
                <div className="rounded-3xl border border-cream-border bg-surface p-6 shadow-sm">
                  <div className="flex items-center gap-3 border-b border-cream-border pb-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-soft text-forest">
                      <Store className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="font-heading text-base font-bold text-ink">
                        {order.business_name}
                      </h2>
                      <p className="text-xs text-ink-muted">
                        Surplus Rescue Partner · {order.mitra_city}
                      </p>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="mt-4 space-y-2.5">
                    {order.items.map((it) => (
                      <div
                        key={it.order_item_id}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="font-medium text-ink">
                          <strong className="text-forest">{it.quantity}x</strong>{" "}
                          {it.item_name}
                        </span>
                        <span className="font-semibold text-ink">
                          {formatRupiah(it.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Impact banner matching Figma 744:3892 */}
                  <div className="mt-4 flex items-center gap-2 rounded-2xl bg-forest-soft px-4 py-2.5 text-xs font-semibold text-forest">
                    <Leaf className="h-4 w-4 shrink-0" />
                    <span>
                      You rescued {order.total_portions} surplus meal(s) &amp;
                      saved {formatRupiah(order.total_savings)}!
                    </span>
                  </div>

                  {/* Totals */}
                  <div className="mt-4 space-y-1.5 border-t border-cream-border pt-4 text-xs">
                    <div className="flex justify-between text-ink-muted">
                      <span>Subtotal Makanan</span>
                      <span>
                        {formatRupiah(order.total_price - order.delivery_fee)}
                      </span>
                    </div>
                    <div className="flex justify-between text-ink-muted">
                      <span>Delivery Fee</span>
                      <span>{formatRupiah(order.delivery_fee)}</span>
                    </div>
                    <div className="flex justify-between pt-2 font-heading text-base font-extrabold text-forest">
                      <span>Total Paid ({order.payment_method.toUpperCase()})</span>
                      <span>{formatRupiah(order.total_price)}</span>
                    </div>
                  </div>
                </div>

                {/* Review Section (enabled once picked_up or arrived) */}
                {isCompleted && (
                  <div className="rounded-3xl border border-cream-border bg-surface p-6 shadow-sm">
                    <h2 className="flex items-center gap-2 font-heading text-base font-bold text-forest">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                      Beri Rating &amp; Ulasan Makanan
                    </h2>
                    <p className="mt-1 text-xs text-ink-muted">
                      Ulasan Anda membantu pelanggan lain dan meningkatkan
                      rating menu surplus mitra.
                    </p>

                    <div className="mt-4 space-y-4">
                      {order.items.map((it) => {
                        const currentRating = ratings[it.item_id] ?? 5;
                        return (
                          <div
                            key={it.item_id}
                            className="rounded-2xl border border-cream-border bg-cream-elevated p-4"
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-bold text-ink">
                                {it.item_name}
                              </p>
                              {it.review && (
                                <span className="rounded-full bg-forest-soft px-2 py-0.5 text-[10px] font-bold text-forest">
                                  Sudah Diulas
                                </span>
                              )}
                            </div>

                            <div className="mt-2 flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() =>
                                    setRatings((prev) => ({
                                      ...prev,
                                      [it.item_id]: star,
                                    }))
                                  }
                                  className="p-0.5 cursor-pointer"
                                >
                                  <Star
                                    className={`h-5 w-5 ${
                                      star <= currentRating
                                        ? "fill-amber-400 text-amber-500"
                                        : "text-cream-border"
                                    }`}
                                  />
                                </button>
                              ))}
                              <span className="ml-2 text-xs font-bold text-amber-ink">
                                {currentRating}.0 / 5
                              </span>
                            </div>

                            <textarea
                              rows={2}
                              value={comments[it.item_id] ?? ""}
                              onChange={(e) =>
                                setComments((prev) => ({
                                  ...prev,
                                  [it.item_id]: e.target.value,
                                }))
                              }
                              placeholder="Tulis ulasan rasa, porsi, atau kesegaran makanan..."
                              className="mt-2.5 w-full rounded-xl border border-cream-border bg-surface px-3 py-2 text-xs text-ink focus:border-forest focus:outline-none"
                            />

                            <button
                              type="button"
                              disabled={submittingReviewId === it.item_id}
                              onClick={() => submitReview(it.item_id)}
                              className="mt-2.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest-hover disabled:opacity-60 cursor-pointer"
                            >
                              {submittingReviewId === it.item_id
                                ? "Menyimpan..."
                                : it.review
                                  ? "Perbarui Ulasan"
                                  : "Kirim Ulasan"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Contact Admin Ticket Modal */}
      {ticketOpen && order && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={submitTicket}
            className="w-full max-w-md rounded-3xl border border-cream-border bg-surface p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-forest">
                Hubungi Admin Mediation Center
              </h3>
              <button
                type="button"
                onClick={() => setTicketOpen(false)}
                className="rounded-full p-1 text-ink-muted hover:bg-cream cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              Laporan terkait pesanan <strong>#{order.tracking_code}</strong>{" "}
              akan langsung muncul di Admin Support &amp; Mediation Center.
            </p>
            <div>
              <label className="block text-[11px] font-bold uppercase text-ink">
                Subjek Kendala *
              </label>
              <input
                type="text"
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Contoh: Pesanan belum diterima / item kurang"
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-elevated px-3 py-2 text-xs text-ink focus:border-forest focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-ink">
                Prioritas
              </label>
              <select
                value={ticketPriority}
                onChange={(e) =>
                  setTicketPriority(e.target.value as "normal" | "urgent")
                }
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-elevated px-3 py-2 text-xs text-ink focus:border-forest focus:outline-none"
              >
                <option value="urgent">Urgent (Butuh Penanganan Cepat)</option>
                <option value="normal">Normal</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-ink">
                Detail Masalah *
              </label>
              <textarea
                rows={3}
                required
                value={ticketDesc}
                onChange={(e) => setTicketDesc(e.target.value)}
                placeholder="Jelaskan kronologi kendala Anda..."
                className="mt-1 w-full rounded-xl border border-cream-border bg-cream-elevated px-3 py-2 text-xs text-ink focus:border-forest focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTicketOpen(false)}
                className="rounded-xl border border-cream-border px-4 py-2 text-xs font-semibold text-ink-muted cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={ticketSubmitting}
                className="rounded-xl bg-forest px-5 py-2 text-xs font-semibold text-cream hover:bg-forest-hover cursor-pointer"
              >
                {ticketSubmitting ? "Mengirim..." : "Kirim Tiket"}
              </button>
            </div>
          </form>
        </div>
      )}

      <CustomerFooter />
    </div>
  );
}

export default function OrderTrackingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-cream text-sm text-ink-muted">
          Memuat detail pelacakan pesanan...
        </div>
      }
    >
      <OrderTrackingDetailContent />
    </Suspense>
  );
}
