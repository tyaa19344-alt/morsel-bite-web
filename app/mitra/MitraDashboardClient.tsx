"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Download,
  Edit3,
  KeyRound,
  MapPin,
  Pencil,
  Plus,
  Receipt,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Truck,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import {
  WeeklyRevenueChart,
  type WeeklyPoint,
} from "@/components/WeeklyRevenueChart";
import { MitraFoodFormModal } from "@/components/MitraFoodFormModal";
import { formatRupiah, formatTimeRange } from "@/lib/format";
import { resolveMenuImage } from "@/lib/food-visuals";

export interface DashboardMitraInfo {
  mitra_id: number;
  business_name: string;
  address: string | null;
  city: string | null;
  open_time: string | null;
  close_time: string | null;
  free_delivery: boolean;
  verification_status: "pending" | "approved" | "rejected";
  verification_note: string | null;
  nib_doc: string | null;
  ktp_doc: string | null;
}

export interface DashboardReservation {
  order_id: number;
  tracking_code: string;
  order_type: "pickup" | "delivery";
  status: string;
  customer_name: string;
  item_name: string;
  total_qty: number;
  image_url: string | null;
  pickup_window: string;
  total_price: number;
  net_mitra_payout: number;
  pickup_pin: string | null;
  payment_method: string;
  created_at: string;
}

export interface DashboardListing {
  item_id: number;
  category_id: number;
  category_name: string;
  item_name: string;
  description: string | null;
  original_price: number;
  discount_percent: number;
  discounted_price: number;
  stock_quantity: number;
  pickup_start: string | null;
  pickup_end: string | null;
  image_url: string | null;
  is_available: boolean;
  approval_status: "pending" | "approved" | "rejected";
}

export interface DashboardActivity {
  id: string;
  type: "reserved" | "listing" | "completed";
  title: string;
  highlight: string;
  timeAgo: string;
}

export interface MitraDashboardProps {
  mitra: DashboardMitraInfo;
  kpis: {
    active_listings: number;
    pending_reservations: number;
    completed_pickups: number;
    food_saved_kg: number;
  };
  finance: {
    gross_sales: number;
    platform_fee: number;
    net_payout: number;
    valid_orders: number;
    weeklyPoints: WeeklyPoint[];
  };
  reservations: DashboardReservation[];
  activities: DashboardActivity[];
  listings: DashboardListing[];
  categories: Array<{ category_id: number; category_name: string }>;
}

function shortCustomerName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return name;
  return `${parts[0]} ${parts[1][0]?.toUpperCase() ?? ""}.`;
}

export function MitraDashboardClient({
  mitra,
  kpis,
  finance,
  reservations,
  activities,
  listings,
  categories,
}: MitraDashboardProps) {
  const router = useRouter();
  const [period, setPeriod] = useState<"month" | "all">("month");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Modals
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<DashboardListing | null>(
    null
  );

  const [rejectTarget, setRejectTarget] = useState<DashboardReservation | null>(
    null
  );
  const [rejectReason, setRejectReason] = useState("");

  const [pinTarget, setPinTarget] = useState<DashboardReservation | null>(null);
  const [pinInput, setPinInput] = useState("");

  const [settingsOpen, setSettingsOpen] = useState(false);

  function openCreateFood() {
    setEditingListing(null);
    setUploadOpen(true);
  }

  function openEditFood(item: DashboardListing) {
    setEditingListing(item);
    setUploadOpen(true);
  }

  async function handleDeleteListing(item: DashboardListing) {
    if (!confirm(`Hapus atau nonaktifkan menu "${item.item_name}"?`)) return;
    setError(null);
    const res = await fetch(`/api/mitra/listings/${item.item_id}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as {
      ok?: boolean;
      message?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      setError(data.error ?? "Gagal menghapus menu.");
      return;
    }
    setNotice(data.message ?? "Menu dihapus.");
    router.refresh();
  }

  async function runOrderAction(
    orderId: number,
    payload: Record<string, unknown>,
    successMsg: string
  ) {
    setBusyId(orderId);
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
        setError(data.error ?? "Gagal memperbarui pesanan.");
        return false;
      }
      setNotice(successMsg);
      router.refresh();
      return true;
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-9">
      {/* 1. CENTERED GREETING HEADER */}
      <section className="text-center pt-1">
        <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-forest">
          Good evening, {mitra.business_name}!
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-ink-muted">
          Ready to save some delicious morsels today?
        </p>
      </section>

      {/* PENDING VERIFICATION BANNER (Shown cleanly for unverified partners like @warungsehat) */}
      {mitra.verification_status !== "approved" && (
        <section className="flex flex-col gap-3 rounded-[22px] border border-amber-ink/25 bg-[#FEF3C7] p-5 text-amber-ink shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-heading text-sm font-bold">
                Pending Verification — Akun Restoran Belum Aktif di Katalog
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-ink/90">
                {mitra.verification_status === "pending"
                  ? `Dokumen ${mitra.nib_doc ?? "NIB"} & ${mitra.ktp_doc ?? "KTP"} milik ${mitra.business_name} sedang ditinjau Admin Morsel Bite. Kamu tetap bisa menyiapkan daftar menu dari sekarang.`
                  : mitra.verification_note ??
                    "Pendaftaran restoran ditolak. Silakan periksa catatan admin."}
              </p>
            </div>
          </div>
          <span className="w-fit shrink-0 rounded-full bg-white/80 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-ink">
            Status: {mitra.verification_status}
          </span>
        </section>
      )}

      {/* Feedback Alerts */}
      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-forest px-4 py-3 text-xs font-semibold text-cream shadow-sm">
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
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-danger-soft px-4 py-3 text-xs font-semibold text-danger-ink">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded-full p-1 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 2. FOUR ELEVATED WHITE KPI CARDS */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        <div className="rounded-[22px] border border-neutral-100 bg-white px-5 py-6 text-center shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF2EB] text-forest">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <p className="mt-3.5 font-heading text-3xl font-extrabold text-ink">
            {kpis.active_listings}
          </p>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            ACTIVE LISTINGS
          </p>
        </div>

        <div className="rounded-[22px] border border-neutral-100 bg-white px-5 py-6 text-center shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF2EB] text-forest">
            <Clock className="h-5 w-5" />
          </span>
          <p className="mt-3.5 font-heading text-3xl font-extrabold text-ink">
            {kpis.pending_reservations}
          </p>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            PENDING RESERVATIONS
          </p>
        </div>

        <div className="rounded-[22px] border border-neutral-100 bg-white px-5 py-6 text-center shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF2EB] text-forest">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <p className="mt-3.5 font-heading text-3xl font-extrabold text-ink">
            {kpis.completed_pickups}
          </p>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            COMPLETED PICKUPS
          </p>
        </div>

        <div className="rounded-[22px] border border-neutral-100 bg-white px-5 py-6 text-center shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF2EB] text-forest">
            <Sparkles className="h-5 w-5" />
          </span>
          <p className="mt-3.5 font-heading text-3xl font-extrabold text-ink">
            {kpis.food_saved_kg.toFixed(1)} kg
          </p>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
            FOOD SAVED TODAY
          </p>
        </div>
      </section>

      {/* 3. FOREST GREEN CTA BANNER */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-[20px] bg-[#24441F] px-6 py-5 text-white shadow-sm sm:flex-row sm:items-center sm:px-7">
        <div className="flex items-center gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-cream">
            <UtensilsCrossed className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-heading text-base sm:text-lg font-bold text-white">
              Got food to rescue tonight?
            </h2>
            <p className="mt-0.5 text-xs text-white/75">
              List your surplus meals now and let customers reserve before
              closing time.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateFood}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-5 font-heading text-xs font-bold text-forest shadow-xs transition hover:bg-cream cursor-pointer"
        >
          Upload New Food +
        </button>
      </section>

      {/* 4. INCOMING RESERVATIONS (LEFT) + RECENT ACTIVITY (RIGHT) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Incoming Reservations */}
        <div className="lg:col-span-8">
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="font-heading text-lg sm:text-xl font-extrabold text-forest">
              Incoming Reservations
            </h2>
            <Link
              href="/mitra/reservations"
              className="text-xs font-bold text-forest hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="overflow-hidden rounded-[22px] border border-neutral-100 bg-white shadow-[0_6px_24px_rgba(0,0,0,0.04)] divide-y divide-neutral-100">
            {reservations.length === 0 ? (
              <div className="p-10 text-center text-xs text-ink-muted">
                Belum ada reservasi masuk untuk restoran ini.
              </div>
            ) : (
              reservations.map((resv) => {
                const imgSrc = resolveMenuImage(resv.image_url);
                const isPending = resv.status === "ordered";
                const isPrepared = resv.status === "prepared";
                const isOnDelivery = resv.status === "on_delivery";
                const isDone =
                  resv.status === "picked_up" || resv.status === "arrived";
                const isRejected =
                  resv.status === "declined" || resv.status === "cancelled";
                const busy = busyId === resv.order_id;

                const statusBadge = isPending
                  ? { label: "Pending", cls: "bg-[#FEF3C7] text-[#9A6700]" }
                  : isPrepared
                    ? { label: "Confirmed", cls: "bg-[#DCFCE7] text-[#1E6B3A]" }
                    : isOnDelivery
                      ? {
                          label: "On Delivery",
                          cls: "bg-terracotta-soft text-terracotta",
                        }
                      : isDone
                        ? {
                            label: "Completed",
                            cls: "bg-neutral-100 text-neutral-700",
                          }
                        : {
                            label: "Rejected",
                            cls: "bg-danger-soft text-danger-ink",
                          };

                return (
                  <div
                    key={resv.order_id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FCFBF8] transition"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cream-muted text-forest/60">
                        {imgSrc ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imgSrc}
                            alt={resv.item_name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <UtensilsCrossed className="h-4 w-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">
                          {shortCustomerName(resv.customer_name)}{" "}
                          <span className="mx-1 text-neutral-300">•</span>{" "}
                          <span className="font-semibold text-ink">
                            {resv.item_name}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          Qty: {resv.total_qty}{" "}
                          <span className="mx-1.5 text-neutral-300">|</span>
                          {resv.pickup_window}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>

                      {isPending && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runOrderAction(
                                resv.order_id,
                                { action: "confirm" },
                                `Pesanan #${resv.tracking_code} dikonfirmasi (Prepared).`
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
                              setRejectTarget(resv);
                              setRejectReason("");
                            }}
                            className="rounded-full border border-neutral-300 bg-white px-4 py-1.5 text-xs font-semibold text-ink hover:border-danger-ink hover:text-danger-ink transition cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {isPrepared && resv.order_type === "pickup" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setPinTarget(resv);
                            setPinInput("");
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#24441F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-forest-hover transition cursor-pointer"
                        >
                          <KeyRound className="h-3 w-3" />
                          PIN
                        </button>
                      )}

                      {(!isPending || isRejected) && (
                        <Link
                          href="/mitra/reservations"
                          className="rounded-full bg-[#24441F] px-4 py-1.5 text-xs font-bold text-white hover:bg-forest-hover transition"
                        >
                          Details
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Recent Activity Warm Cream Card */}
        <div className="lg:col-span-4">
          <h2 className="mb-3.5 font-heading text-lg sm:text-xl font-extrabold text-forest">
            Recent Activity
          </h2>
          <div className="rounded-[22px] bg-[#F2EFE5] p-5 space-y-4">
            {activities.length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">
                Belum ada aktivitas terbaru.
              </p>
            ) : (
              activities.map((act) => (
                <div key={act.id} className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${
                      act.type === "reserved"
                        ? "bg-[#24441F]"
                        : act.type === "listing"
                          ? "bg-[#A86E4E]"
                          : "bg-[#97B48B]"
                    }`}
                  >
                    {act.type === "reserved" ? (
                      <ShoppingBag className="h-3.5 w-3.5" />
                    ) : act.type === "listing" ? (
                      <Plus className="h-3.5 w-3.5" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs leading-snug text-ink">
                      {act.title}{" "}
                      <strong className="font-bold">{act.highlight}</strong>
                    </p>
                    <p className="mt-0.5 text-[10px] text-ink-muted">
                      {act.timeAgo}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 5. FINANCIAL OVERVIEW + WEEKLY REVENUE TREND */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-extrabold text-forest">
              Financial Overview
            </h2>
            <p className="text-xs text-ink-muted">
              Track your surplus food earnings and payouts
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as "month" | "all")}
              aria-label="Filter periode laporan"
              className="h-9 rounded-full border border-neutral-300 bg-white px-4 text-xs font-semibold text-ink focus:border-forest focus:outline-none"
            >
              <option value="month">This Month</option>
              <option value="all">All Time</option>
            </select>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-4 text-xs font-semibold text-ink hover:border-forest hover:text-forest transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </button>

            <Link
              href="/mitra/finance"
              className="inline-flex h-9 items-center rounded-full bg-[#24441F] px-5 text-xs font-bold text-white hover:bg-forest-hover transition"
            >
              View Full Report
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
          {/* Left 3 Stacked Finance Cards */}
          <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
            {/* Gross Sales */}
            <div className="flex items-center justify-between gap-3 rounded-[20px] border border-neutral-100 bg-white p-5 shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF2EB] text-forest">
                  <Coins className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-ink-muted">
                    Gross Sales ({period === "month" ? "This Month" : "All Time"})
                  </p>
                  <p className="mt-0.5 font-heading text-xl sm:text-2xl font-extrabold text-ink">
                    {formatRupiah(finance.gross_sales)}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[#DCFCE7] px-3 py-1 text-[10px] font-bold text-[#1E6B3A]">
                {finance.valid_orders} valid orders
              </span>
            </div>

            {/* Platform Commission (10%) */}
            <div className="flex items-center gap-3.5 rounded-[20px] border border-neutral-100 bg-white p-5 shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-terracotta-soft text-terracotta">
                <Receipt className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-ink-muted">
                  Platform Commission (10%)
                </p>
                <p className="mt-0.5 font-heading text-xl font-extrabold text-terracotta">
                  – {formatRupiah(finance.platform_fee)}
                </p>
              </div>
            </div>

            {/* Net Payout (90%) Warm Cream Card */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#E5DEC9] bg-[#F2EFE5] p-5">
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#24441F] text-white">
                  <Wallet className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-forest">
                    Net Payout (Pendapatan Bersih)
                  </p>
                  <p className="mt-0.5 font-heading text-xl sm:text-2xl font-extrabold text-ink">
                    {formatRupiah(finance.net_payout)}
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-[10px] font-bold text-ink">
                Next payout: Friday
              </span>
            </div>
          </div>

          {/* Right Weekly Revenue Trend Chart */}
          <div className="lg:col-span-7">
            <WeeklyRevenueChart points={finance.weeklyPoints} />
          </div>
        </div>
      </section>

      {/* 6. MY ACTIVE LISTINGS (3x2 CARD GRID) */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-heading text-lg sm:text-xl font-extrabold text-forest">
              My Active Listings
            </h2>
            <p className="text-xs text-ink-muted">
              Managing your surplus deliciousness
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateFood}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#24441F] px-5 text-xs font-bold text-white hover:bg-forest-hover transition cursor-pointer"
            >
              + Upload New Food
            </button>
            <Link
              href="/mitra/listings"
              className="inline-flex h-9 items-center rounded-full border border-neutral-300 bg-white px-4 text-xs font-semibold text-ink hover:border-forest hover:text-forest transition"
            >
              View All Listings
            </Link>
          </div>
        </div>

        {listings.length === 0 ? (
          <div className="rounded-[22px] border border-neutral-100 bg-white p-10 text-center shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
            <p className="font-heading text-base font-bold text-ink">
              Belum ada listing menu surplus
            </p>
            <button
              type="button"
              onClick={openCreateFood}
              className="mt-3 rounded-full bg-[#24441F] px-5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              + Upload Menu Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {listings.slice(0, 6).map((item) => {
              const imgSrc = resolveMenuImage(item.image_url);
              const isSoldOut = item.stock_quantity === 0;
              const statusPill =
                item.approval_status === "pending"
                  ? { label: "Pending Admin", cls: "bg-[#FEF3C7] text-[#9A6700]" }
                  : item.approval_status === "rejected"
                    ? { label: "Rejected", cls: "bg-danger-soft text-danger-ink" }
                    : isSoldOut
                      ? {
                          label: "Fully Reserved",
                          cls: "bg-[#FEF3C7] text-[#9A6700]",
                        }
                      : item.is_available
                        ? {
                            label: "Available",
                            cls: "bg-[#DCFCE7] text-[#1E6B3A]",
                          }
                        : {
                            label: "Hidden",
                            cls: "bg-neutral-100 text-ink-muted",
                          };

              return (
                <article
                  key={item.item_id}
                  className="flex flex-col justify-between rounded-[20px] border border-neutral-100 bg-white p-4 shadow-[0_6px_20px_rgba(0,0,0,0.04)] transition hover:shadow-md"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cream-muted text-forest/60">
                      {imgSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imgSrc}
                          alt={item.item_name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UtensilsCrossed className="h-5 w-5" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate font-heading text-sm font-bold text-ink">
                          {item.item_name}
                        </h3>
                        <span className="shrink-0 rounded-full bg-[#F7DE6F] px-2 py-0.5 text-[9.5px] font-extrabold text-[#5B4812]">
                          {item.discount_percent}% OFF
                        </span>
                      </div>

                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {item.stock_quantity} remaining
                      </p>
                      <p className="text-[10.5px] text-ink-muted">
                        Pickup:{" "}
                        {formatTimeRange(item.pickup_start, item.pickup_end)}
                      </p>

                      <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span className="text-[10.5px] text-neutral-400 line-through">
                          {formatRupiah(item.original_price)}
                        </span>
                        <span className="font-heading text-xs font-extrabold text-[#7B3F22]">
                          {formatRupiah(item.discounted_price)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between border-t border-neutral-100 pt-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusPill.cls}`}
                    >
                      {statusPill.label}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditFood(item)}
                        aria-label={`Edit ${item.item_name}`}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-forest-soft hover:text-forest transition cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item)}
                        aria-label={`Hapus ${item.item_name}`}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-danger-soft hover:text-danger-ink transition cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 7. BOTTOM QUICK ACTIONS BAR */}
      <section className="flex flex-wrap items-center justify-center gap-3 pt-4 pb-2">
        <span className="text-xs font-bold text-ink">
          Need something else?
        </span>
        <button
          type="button"
          onClick={openCreateFood}
          className="rounded-full bg-[#24441F] px-5 py-2 text-xs font-bold text-white hover:bg-forest-hover transition cursor-pointer"
        >
          Upload New Food
        </button>
        <Link
          href="/mitra/reservations"
          className="rounded-full border border-forest/60 bg-white px-5 py-2 text-xs font-semibold text-forest hover:bg-forest-soft transition"
        >
          View All Reservations
        </Link>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="rounded-full border border-forest/60 bg-white px-5 py-2 text-xs font-semibold text-forest hover:bg-forest-soft transition cursor-pointer"
        >
          Business Settings
        </button>
      </section>

      {/* UPLOAD / EDIT NEW FOOD MODAL (with Drag & Drop Photo Upload + Real-Time Preview) */}
      <MitraFoodFormModal
        open={uploadOpen}
        editingItem={editingListing}
        categories={categories}
        onClose={() => setUploadOpen(false)}
        onSuccess={(msg) => {
          setError(null);
          setNotice(msg);
          router.refresh();
        }}
      />

      {/* REJECT RESERVATION MODAL */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await runOrderAction(
                rejectTarget.order_id,
                { action: "reject", rejectionReason: rejectReason },
                `Pesanan #${rejectTarget.tracking_code} ditolak & stok dikembalikan.`
              );
              if (ok) setRejectTarget(null);
            }}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-danger-ink">
                Reject Order #{rejectTarget.tracking_code}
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
              Stok menu akan dikembalikan otomatis dan komisi/payout di-nolkan.
            </p>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Alasan penolakan (mis. stok habis di toko)..."
              className="w-full rounded-xl border border-neutral-300 bg-[#FAFAF7] p-3 text-xs text-ink focus:border-danger-ink focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-semibold text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-danger-ink px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Confirm Reject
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
              const ok = await runOrderAction(
                pinTarget.order_id,
                { action: "complete_pickup", pickupPin: pinInput },
                `PIN valid! Pesanan #${pinTarget.tracking_code} selesai diambil.`
              );
              if (ok) setPinTarget(null);
            }}
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-forest">
                Verify Pickup PIN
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
              Masukkan 4-digit PIN pelanggan{" "}
              <strong>{pinTarget.customer_name}</strong> (#
              {pinTarget.tracking_code}).
            </p>
            <input
              type="text"
              maxLength={6}
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="0000"
              className="w-full rounded-2xl border-2 border-forest/30 bg-[#FAFAF7] py-3.5 text-center font-mono text-2xl font-extrabold tracking-[0.4em] text-forest focus:border-forest focus:outline-none"
            />
            {pinTarget.pickup_pin && (
              <p className="text-center text-[11px] text-ink-muted">
                Demo PIN di DB:{" "}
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
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#24441F] px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Complete Pickup
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BUSINESS SETTINGS INFO MODAL */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF2EB] text-forest">
                  <Store className="h-4 w-4" />
                </span>
                <h3 className="font-heading text-lg font-bold text-forest">
                  Business Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-full p-1 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between rounded-xl bg-[#FAFAF7] p-3">
                <dt className="text-ink-muted">Restaurant Name</dt>
                <dd className="font-bold text-ink">{mitra.business_name}</dd>
              </div>
              <div className="flex justify-between rounded-xl bg-[#FAFAF7] p-3">
                <dt className="inline-flex items-center gap-1 text-ink-muted">
                  <MapPin className="h-3.5 w-3.5" /> Address
                </dt>
                <dd className="text-right font-semibold text-ink">
                  {mitra.address ?? "-"}, {mitra.city ?? "Malang"}
                </dd>
              </div>
              <div className="flex justify-between rounded-xl bg-[#FAFAF7] p-3">
                <dt className="inline-flex items-center gap-1 text-ink-muted">
                  <Clock className="h-3.5 w-3.5" /> Operating Hours
                </dt>
                <dd className="font-semibold text-ink">
                  {formatTimeRange(mitra.open_time, mitra.close_time)}
                </dd>
              </div>
              <div className="flex justify-between rounded-xl bg-[#FAFAF7] p-3">
                <dt className="inline-flex items-center gap-1 text-ink-muted">
                  <Truck className="h-3.5 w-3.5" /> Free Delivery
                </dt>
                <dd className="font-bold text-forest">
                  {mitra.free_delivery ? "Active" : "Standard"}
                </dd>
              </div>
              <div className="flex justify-between rounded-xl bg-[#FAFAF7] p-3">
                <dt className="text-ink-muted">Verification Status</dt>
                <dd className="font-bold uppercase text-forest">
                  {mitra.verification_status}
                </dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2 pt-2">
              <Link
                href="/mitra/listings"
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 px-4 py-2 text-xs font-semibold text-ink hover:border-forest"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Manage Menu
              </Link>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded-full bg-[#24441F] px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
