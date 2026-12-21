"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  KeyRound,
  Search,
  Star,
  Truck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { formatDateTime, formatRupiah, formatTimeRange } from "@/lib/format";
import { resolveMenuImage } from "@/lib/food-visuals";

interface ReservationItem {
  item_id: number;
  item_name: string;
  category_name: string;
  quantity: number;
  unit_price: number;
  image_url?: string | null;
  pickup_start?: string | null;
  pickup_end?: string | null;
  review: { rating: number; comment: string | null } | null;
}

interface ReservationRecord {
  order_id: number;
  tracking_code: string;
  order_type: "pickup" | "delivery";
  status: string;
  delivery_address: string | null;
  delivery_fee: number;
  platform_fee: number;
  net_mitra_payout: number;
  total_price: number;
  payment_method: string;
  pickup_pin: string | null;
  customer_note: string | null;
  rejection_reason: string | null;
  driver_name: string | null;
  driver_vehicle: string | null;
  created_at: string;
  customer_name: string | null;
  customer_username: string;
  customer_phone: string | null;
  items: ReservationItem[];
  history: Array<{ status: string; changed_at: string }>;
}

interface ReservationCounts {
  pending: number;
  confirmed: number;
  on_delivery: number;
  completed: number;
  rejected: number;
  total: number;
}

const PAGE_SIZE = 6;

function formatPaymentLabel(pm: string): string {
  const map: Record<string, string> = {
    qris: "Qris Paid",
    cash: "Cash Paid",
    ewallet: "E-Wallet Paid",
    transfer: "Transfer Paid",
  };
  return map[pm] ?? `${pm.toUpperCase()} Paid`;
}

export default function MitraReservationsPage() {
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [counts, setCounts] = useState<ReservationCounts>({
    pending: 0,
    confirmed: 0,
    on_delivery: 0,
    completed: 0,
    rejected: 0,
    total: 0,
  });
  const [tab, setTab] = useState<
    "all" | "pending" | "confirmed" | "on_delivery" | "completed" | "rejected"
  >("all");
  const [q, setQ] = useState("");
  const [timeScope, setTimeScope] = useState<"all" | "week">("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);
  const [nowMs, setNowMs] = useState(0);

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);

  // Action Modals
  const [rejectTarget, setRejectTarget] = useState<ReservationRecord | null>(
    null
  );
  const [rejectReason, setRejectReason] = useState("");

  const [pinTarget, setPinTarget] = useState<ReservationRecord | null>(null);
  const [pinInput, setPinInput] = useState("");

  const [dispatchTarget, setDispatchTarget] =
    useState<ReservationRecord | null>(null);
  const [driverName, setDriverName] = useState("Agus Setiawan");
  const [driverVehicle, setDriverVehicle] = useState("Honda Beat • N 4821 AB");

  const [detailTarget, setDetailTarget] = useState<ReservationRecord | null>(
    null
  );

  const loadReservations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/mitra/reservations", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        counts?: ReservationCounts;
        reservations?: ReservationRecord[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal memuat daftar reservasi.");
        return;
      }
      setReservations(data.reservations ?? []);
      if (data.counts) setCounts(data.counts);
      setNowMs(Date.now());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadReservations();
    });
    return () => {
      active = false;
    };
  }, [loadReservations]);

  async function runAction(
    orderId: number,
    payload: Record<string, unknown>,
    successMsg: string
  ) {
    setBusyOrderId(orderId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/mitra/reservations/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal memperbarui status pesanan.");
        return false;
      }
      setNotice(successMsg);
      await loadReservations();
      return true;
    } finally {
      setBusyOrderId(null);
    }
  }

  const filtered = useMemo(() => {
    const list = reservations.filter((r) => {
      if (tab === "pending" && r.status !== "ordered") return false;
      if (tab === "confirmed" && r.status !== "prepared") return false;
      if (tab === "on_delivery" && r.status !== "on_delivery") return false;
      if (
        tab === "completed" &&
        r.status !== "picked_up" &&
        r.status !== "arrived"
      )
        return false;
      if (
        tab === "rejected" &&
        r.status !== "declined" &&
        r.status !== "cancelled"
      )
        return false;

      if (timeScope === "week" && nowMs > 0) {
        const diffDays = (nowMs - new Date(r.created_at).getTime()) / 86400000;
        if (diffDays > 7) return false;
      }

      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        const hay =
          `${r.tracking_code} ${r.customer_name ?? ""} ${r.customer_username} ${r.items.map((i) => i.item_name).join(" ")}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const ta = new Date(a.created_at).getTime();
      const tb = new Date(b.created_at).getTime();
      return sortOrder === "newest" ? tb - ta : ta - tb;
    });
  }, [reservations, tab, timeScope, nowMs, q, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <div className="space-y-6">
      {/* Top Back Pill + Breadcrumb matching Figma View all reservations.png */}
      <div className="space-y-4">
        <Link
          href="/mitra"
          className="inline-flex h-10 items-center rounded-full border border-forest/65 bg-white px-6 text-xs font-bold text-forest transition hover:bg-forest hover:text-cream"
        >
          Back
        </Link>

        <nav className="text-[11px] font-medium text-ink-muted">
          <Link href="/mitra" className="hover:text-forest">
            Home
          </Link>
          <span className="mx-1.5">&gt;</span>
          <span className="font-semibold text-ink">Reservations</span>
        </nav>
      </div>

      {/* Title + 5 Colorful Summary Pills matching Figma */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-forest">
            All Reservations
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            Review and manage incoming customer orders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full border border-[#F5D77F] bg-[#FEF3C7] px-3.5 py-1.5 text-[#9A6700]">
            {counts.pending} Pending
          </span>
          <span className="rounded-full bg-[#DCFCE7] px-3.5 py-1.5 text-[#1E6B3A]">
            {counts.confirmed} Confirmed
          </span>
          <span className="rounded-full bg-[#F1F3F5] px-3.5 py-1.5 text-ink">
            {counts.completed} Completed
          </span>
          <span className="rounded-full bg-[#FEE2E2] px-3.5 py-1.5 text-[#B91C1C]">
            {counts.rejected} Rejected
          </span>
          <span className="rounded-full bg-[#24441F] px-3.5 py-1.5 text-white">
            {counts.total} Total
          </span>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#24441F] px-4 py-3 text-xs font-semibold text-white">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded-full p-1 hover:bg-white/15 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-2xl bg-danger-soft px-4 py-3 text-xs font-semibold text-danger-ink">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Warm Cream Filter Container matching Figma View all reservations.png */}
      <div className="rounded-[26px] bg-[#F2EFE5] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: White Pill Search Input */}
          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search by customer or food..."
              className="h-10 w-full rounded-full bg-white pl-10 pr-4 text-xs text-ink placeholder:text-neutral-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
          </div>

          {/* Right: Segmented White Status Pills + Time Scope + Sort */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex flex-wrap items-center rounded-2xl bg-white p-1 shadow-2xs">
              {(
                [
                  { key: "all", label: "All" },
                  { key: "pending", label: "Pending" },
                  { key: "confirmed", label: "Confirmed" },
                  { key: "on_delivery", label: "On Delivery" },
                  { key: "completed", label: "Completed" },
                  { key: "rejected", label: "Rejected" },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setTab(t.key);
                    setPage(1);
                  }}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    tab === t.key
                      ? "bg-[#24441F] text-white shadow-2xs"
                      : "text-ink-muted hover:text-forest"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setTimeScope((prev) => (prev === "all" ? "week" : "all"));
                setPage(1);
              }}
              className="h-9 rounded-full bg-white px-4 text-xs font-semibold text-ink shadow-2xs hover:text-forest transition cursor-pointer"
            >
              {timeScope === "week" ? "This Week" : "All Time"}
            </button>

            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) =>
                  prev === "newest" ? "oldest" : "newest"
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-ink shadow-2xs hover:text-forest transition cursor-pointer"
            >
              <ArrowDownUp className="h-3.5 w-3.5 text-forest" />
              {sortOrder === "newest" ? "Newest First" : "Oldest First"}
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Reservation Row Cards matching Figma View all reservations.png */}
      {loading ? (
        <div className="space-y-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-[22px] bg-white"
            />
          ))}
        </div>
      ) : paginated.length === 0 ? (
        <div className="rounded-[22px] border border-neutral-100 bg-white p-12 text-center shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
          <p className="font-heading text-base font-bold text-ink">
            Tidak ada pesanan yang cocok dengan filter ini
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {paginated.map((ord) => {
            const firstItem = ord.items[0];
            const imgSrc = resolveMenuImage(firstItem?.image_url);
            const totalPortions = ord.items.reduce(
              (acc, it) => acc + it.quantity,
              0
            );
            const customerDisplay = ord.customer_name ?? ord.customer_username;
            const customerInitial =
              customerDisplay.trim()[0]?.toUpperCase() ?? "C";
            const busy = busyOrderId === ord.order_id;

            const statusBadge =
              ord.status === "ordered"
                ? { label: "Pending", cls: "bg-[#FEF3C7] text-[#9A6700]" }
                : ord.status === "prepared"
                  ? { label: "Confirmed", cls: "bg-[#DCFCE7] text-[#1E6B3A]" }
                  : ord.status === "on_delivery"
                    ? {
                        label: "On Delivery",
                        cls: "bg-terracotta-soft text-terracotta",
                      }
                    : ord.status === "picked_up" || ord.status === "arrived"
                      ? {
                          label: "Completed",
                          cls: "bg-[#F1F3F5] text-neutral-700",
                        }
                      : {
                          label: "Rejected",
                          cls: "bg-[#FEE2E2] text-[#B91C1C]",
                        };

            return (
              <article
                key={ord.order_id}
                className="rounded-[22px] border border-neutral-100 bg-white px-5 py-4 shadow-[0_6px_22px_rgba(0,0,0,0.04)] transition hover:shadow-md"
              >
                <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
                  {/* Col 1: Circular Dish Photo + Dish Name + Category/Portions */}
                  <div className="flex items-center gap-3.5 lg:col-span-3 min-w-0">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cream-muted text-forest/60">
                      {imgSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imgSrc}
                          alt={firstItem?.item_name ?? "Menu"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UtensilsCrossed className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-heading text-sm font-bold text-ink">
                        {firstItem?.item_name ?? `#${ord.tracking_code}`}
                        {ord.items.length > 1 && (
                          <span className="ml-1 text-xs font-medium text-ink-muted">
                            +{ord.items.length - 1}
                          </span>
                        )}
                      </h2>
                      <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                        {firstItem?.category_name ?? "Surplus"} • {totalPortions}{" "}
                        {totalPortions > 1 ? "portions" : "portion"}
                      </p>
                    </div>
                  </div>

                  {/* Col 2: Customer Initial Avatar + Name + Timestamp */}
                  <div className="flex items-center gap-2.5 lg:col-span-2 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] font-heading text-xs font-extrabold text-[#9A6700]">
                      {customerInitial}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-ink">
                        {customerDisplay}
                      </p>
                      <p className="truncate text-[10.5px] text-ink-muted">
                        {formatDateTime(ord.created_at)}
                      </p>
                    </div>
                  </div>

                  {/* Col 3: Pickup Window or Delivery Mode */}
                  <div className="lg:col-span-2">
                    <p className="text-[10px] font-medium text-ink-muted">
                      {ord.order_type === "pickup"
                        ? "Pickup Window"
                        : "Delivery Order"}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-ink">
                      {ord.order_type === "pickup" ? (
                        <>
                          <Clock className="h-3.5 w-3.5 text-forest" />
                          {formatTimeRange(
                            firstItem?.pickup_start ?? "18:00",
                            firstItem?.pickup_end ?? "20:30"
                          )}
                        </>
                      ) : (
                        <>
                          <Truck className="h-3.5 w-3.5 text-terracotta" />
                          <span className="truncate max-w-[130px]">
                            {ord.driver_name ?? "Perlu Kurir"}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  {/* Col 4: Price + Payment Method */}
                  <div className="lg:col-span-2">
                    <p className="font-heading text-base font-extrabold text-ink">
                      {formatRupiah(ord.total_price)}
                    </p>
                    <p className="text-[10.5px] text-ink-muted">
                      {formatPaymentLabel(ord.payment_method)} · #
                      {ord.tracking_code}
                    </p>
                  </div>

                  {/* Col 5 & 6: Status Pill + Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 lg:col-span-3 lg:justify-end">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${statusBadge.cls}`}
                    >
                      {statusBadge.label}
                    </span>

                    {ord.status === "ordered" && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              ord.order_id,
                              { action: "confirm" },
                              `Pesanan #${ord.tracking_code} dikonfirmasi (Prepared).`
                            )
                          }
                          className="rounded-full bg-[#24441F] px-4 py-1.5 text-xs font-bold text-white hover:bg-forest-hover disabled:opacity-50 transition cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setRejectTarget(ord);
                            setRejectReason("");
                          }}
                          className="rounded-full border border-[#B91C1C]/60 bg-white px-4 py-1.5 text-xs font-bold text-[#B91C1C] hover:bg-danger-soft transition cursor-pointer"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {ord.status === "prepared" &&
                      ord.order_type === "pickup" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setPinTarget(ord);
                            setPinInput("");
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#24441F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-forest-hover transition cursor-pointer"
                        >
                          <KeyRound className="h-3 w-3" />
                          Verify PIN
                        </button>
                      )}

                    {ord.status === "prepared" &&
                      ord.order_type === "delivery" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setDispatchTarget(ord)}
                          className="inline-flex items-center gap-1 rounded-full bg-terracotta px-3.5 py-1.5 text-xs font-bold text-white hover:bg-terracotta-hover transition cursor-pointer"
                        >
                          <Truck className="h-3 w-3" />
                          Dispatch
                        </button>
                      )}

                    {ord.status === "on_delivery" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            ord.order_id,
                            { action: "complete_delivery" },
                            `Pesanan #${ord.tracking_code} selesai diantar (Arrived).`
                          )
                        }
                        className="rounded-full bg-[#24441F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-forest-hover transition cursor-pointer"
                      >
                        Arrived
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDetailTarget(ord)}
                      className="rounded-full border border-neutral-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-forest hover:text-forest transition cursor-pointer"
                    >
                      Details
                    </button>
                  </div>
                </div>

                {(ord.customer_note || ord.rejection_reason) && (
                  <div className="mt-3 flex flex-wrap gap-3 border-t border-neutral-100 pt-2.5 text-[11px]">
                    {ord.customer_note && (
                      <span className="text-terracotta">
                        Note: &ldquo;{ord.customer_note}&rdquo;
                      </span>
                    )}
                    {ord.rejection_reason && (
                      <span className="font-semibold text-[#B91C1C]">
                        Alasan penolakan: {ord.rejection_reason}
                      </span>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Bar matching Figma View all reservations.png */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between border-t border-neutral-200 pt-5 text-xs">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1.5 font-semibold text-ink disabled:opacity-40 hover:text-forest cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous
          </button>

          <div className="flex items-center gap-2">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const pNum = idx + 1;
              return (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => setPage(pNum)}
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition cursor-pointer ${
                    safePage === pNum
                      ? "bg-[#24441F] text-white"
                      : "text-ink-muted hover:bg-neutral-100 hover:text-ink"
                  }`}
                >
                  {pNum}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1.5 font-semibold text-ink disabled:opacity-40 hover:text-forest cursor-pointer"
          >
            Next
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* REJECT MODAL */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await runAction(
                rejectTarget.order_id,
                { action: "reject", rejectionReason: rejectReason },
                `Pesanan #${rejectTarget.tracking_code} ditolak & stok dikembalikan.`
              );
              if (ok) setRejectTarget(null);
            }}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-[#B91C1C]">
                Tolak Pesanan #{rejectTarget.tracking_code}
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-full p-1 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              Stok menu akan dikembalikan otomatis dan komisi/payout order ini
              di-nolkan.
            </p>
            <div>
              <label className="block text-[11px] font-bold uppercase text-ink">
                Alasan Penolakan *
              </label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Stok habis terjual di toko sebelum pickup"
                className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] p-3 text-xs text-ink focus:border-[#B91C1C] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-semibold text-ink cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#B91C1C] px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Tolak Pesanan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VERIFY 4-DIGIT PICKUP PIN MODAL */}
      {pinTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await runAction(
                pinTarget.order_id,
                { action: "complete_pickup", pickupPin: pinInput },
                `PIN valid! Pesanan #${pinTarget.tracking_code} selesai diambil (Picked Up).`
              );
              if (ok) setPinTarget(null);
            }}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-forest">
                Verifikasi PIN Pickup
              </h3>
              <button
                type="button"
                onClick={() => setPinTarget(null)}
                className="rounded-full p-1 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              Masukkan 4-digit PIN dari pelanggan{" "}
              <strong>{pinTarget.customer_name}</strong> untuk pesanan{" "}
              <strong>#{pinTarget.tracking_code}</strong>.
            </p>
            <input
              type="text"
              maxLength={6}
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Contoh: 7194"
              className="w-full rounded-2xl border-2 border-forest/30 bg-[#FAFAF7] py-3.5 text-center font-mono text-2xl font-extrabold tracking-[0.4em] text-forest focus:border-forest focus:outline-none"
            />
            {pinTarget.pickup_pin && (
              <p className="text-center text-[11px] text-ink-muted">
                Demo hint PIN di DB:{" "}
                <code className="font-mono font-bold text-forest">
                  {pinTarget.pickup_pin}
                </code>
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPinTarget(null)}
                className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-semibold text-ink cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#24441F] px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Konfirmasi Pickup
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DISPATCH DELIVERY DRIVER MODAL */}
      {dispatchTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await runAction(
                dispatchTarget.order_id,
                { action: "dispatch", driverName, driverVehicle },
                `Kurir ${driverName} ditugaskan untuk #${dispatchTarget.tracking_code}.`
              );
              if (ok) setDispatchTarget(null);
            }}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-forest">
                Tugaskan Kurir Delivery
              </h3>
              <button
                type="button"
                onClick={() => setDispatchTarget(null)}
                className="rounded-full p-1 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-ink">
                Nama Kurir *
              </label>
              <input
                type="text"
                required
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-ink">
                Kendaraan &amp; Plat Nomor
              </label>
              <input
                type="text"
                value={driverVehicle}
                onChange={(e) => setDriverVehicle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] px-3.5 py-2.5 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDispatchTarget(null)}
                className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-semibold text-ink cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-full bg-terracotta px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Kirim Sekarang
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DETAIL / RECEIPT MODAL */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-forest">
                  Order #{detailTarget.tracking_code}
                </span>
                <h3 className="font-heading text-lg font-extrabold text-ink">
                  Reservation Details &amp; Receipt
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="rounded-full p-1 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F2EFE5] p-4 text-xs">
              <div>
                <p className="text-ink-muted">Customer</p>
                <p className="font-bold text-ink">
                  {detailTarget.customer_name ?? detailTarget.customer_username}
                </p>
                <p className="text-ink-muted">{detailTarget.customer_phone}</p>
              </div>
              <div>
                <p className="text-ink-muted">Mode &amp; Pembayaran</p>
                <p className="font-bold uppercase text-ink">
                  {detailTarget.order_type} · {detailTarget.payment_method}
                </p>
                {detailTarget.pickup_pin && (
                  <p className="mt-0.5 font-mono font-bold text-forest">
                    PIN: {detailTarget.pickup_pin}
                  </p>
                )}
              </div>
              {detailTarget.delivery_address && (
                <div className="col-span-2">
                  <p className="text-ink-muted">Alamat Pengantaran</p>
                  <p className="font-semibold text-ink">
                    {detailTarget.delivery_address}
                  </p>
                </div>
              )}
              {detailTarget.customer_note && (
                <div className="col-span-2">
                  <p className="text-ink-muted">Customer Note</p>
                  <p className="font-semibold text-terracotta">
                    &ldquo;{detailTarget.customer_note}&rdquo;
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              {detailTarget.items.map((it) => (
                <div
                  key={it.item_id}
                  className="rounded-xl border border-neutral-200 p-3 text-xs"
                >
                  <div className="flex justify-between font-semibold text-ink">
                    <span>
                      {it.quantity}x {it.item_name}
                    </span>
                    <span>{formatRupiah(it.unit_price * it.quantity)}</span>
                  </div>
                  {it.review && (
                    <div className="mt-2 flex items-start gap-2 rounded-lg bg-[#FEF3C7]/60 p-2 text-[11px]">
                      <Star className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" />
                      <div>
                        <span className="font-bold text-amber-ink">
                          {it.review.rating}.0
                        </span>{" "}
                        {it.review.comment && (
                          <span className="text-ink-muted">
                            &ldquo;{it.review.comment}&rdquo;
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-[#EEF2EB] p-4 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-ink-muted">Gross Makanan</span>
                <span className="font-semibold">
                  {formatRupiah(
                    detailTarget.total_price - detailTarget.delivery_fee
                  )}
                </span>
              </div>
              <div className="flex justify-between text-terracotta">
                <span>Platform Fee (10%)</span>
                <span>– {formatRupiah(detailTarget.platform_fee)}</span>
              </div>
              <div className="flex justify-between border-t border-forest/15 pt-1 font-heading text-sm font-extrabold text-forest">
                <span>Net Mitra Payout (90%)</span>
                <span>{formatRupiah(detailTarget.net_mitra_payout)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
