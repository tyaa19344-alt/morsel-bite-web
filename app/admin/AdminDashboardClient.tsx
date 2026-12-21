"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileText,
  Headphones,
  Leaf,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import {
  PartnerInspectionModal,
  type InspectablePartner,
} from "@/components/PartnerInspectionModal";
import { formatDateTime, formatRupiah } from "@/lib/format";

export interface OverviewRestaurantRow extends InspectablePartner {
  submitted_at: string;
}

export interface OverviewFoodRow {
  item_id: number;
  item_name: string;
  business_name: string;
  category_name: string;
  original_price: number;
  discount_percent: number;
  discounted_price: number;
  stock_quantity: number;
  created_at: string;
  approval_status: string;
}

export interface OverviewTicketRow {
  ticket_id: number;
  ticket_code: string;
  category: string;
  subject: string;
  description: string;
  priority: "normal" | "urgent";
  status: string;
  created_at: string;
  sender_name: string;
  sender_role: string;
}

export interface AdminOverviewProps {
  kpis: {
    pendingRestaurants: number;
    pendingFood: number;
    openTickets: number;
    urgentTickets: number;
    totalPortionsRescued: number;
    totalPlatformRevenue: number;
  };
  revenueSeries: Array<{ label: string; amount: number }>;
  restaurantQueue: OverviewRestaurantRow[];
  foodQueue: OverviewFoodRow[];
  recentTickets: OverviewTicketRow[];
}

function formatAxisM(val: number): string {
  if (val >= 1_000_000) {
    return `Rp ${(val / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (val >= 1_000) {
    return `Rp ${Math.round(val / 1_000)}K`;
  }
  return `Rp ${Math.round(val)}`;
}

function categoryBadge(cat: string): { label: string; cls: string } {
  if (cat === "order_issue")
    return { label: "Order Issue", cls: "bg-[#FDE8E8] text-[#C81E1E]" };
  if (cat === "partner_inquiry")
    return { label: "Partner Inquiry", cls: "bg-[#E3F6E8] text-[#1E5631]" };
  if (cat === "refund_request")
    return { label: "Refund Request", cls: "bg-[#FDEFD9] text-[#9A5B13]" };
  return { label: "Verification", cls: "bg-neutral-100 text-ink-muted" };
}

export function AdminDashboardClient({
  kpis,
  revenueSeries,
  restaurantQueue,
  foodQueue,
  recentTickets,
}: AdminOverviewProps) {
  const router = useRouter();
  const [queueTab, setQueueTab] = useState<"restaurants" | "food">("restaurants");
  const [range, setRange] = useState<"6m" | "12m">("6m");
  const [inspectTarget, setInspectTarget] =
    useState<OverviewRestaurantRow | null>(null);
  const [rejectFoodTarget, setRejectFoodTarget] =
    useState<OverviewFoodRow | null>(null);
  const [rejectFoodReason, setRejectFoodReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decideRestaurant(
    mitraId: number,
    decision: "approved" | "rejected",
    note: string
  ) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/verifications/restaurants/${mitraId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal memproses verifikasi mitra.");
        return;
      }
      setInspectTarget(null);
      setNotice(
        decision === "approved"
          ? "Restoran mitra berhasil disetujui."
          : "Pendaftaran restoran ditolak."
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function decideFood(
    itemId: number,
    decision: "approved" | "rejected",
    rejectionReason?: string
  ) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/verifications/food/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, rejectionReason }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal memproses moderasi menu.");
        return;
      }
      setRejectFoodTarget(null);
      setRejectFoodReason("");
      setNotice(
        decision === "approved"
          ? "Menu surplus disetujui & tayang di katalog."
          : "Menu surplus ditolak."
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  // Build 6-month Platform Revenue smooth SVG line/area chart
  const chartW = 860;
  const chartH = 215;
  const padL = 72;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const maxVal = Math.max(...revenueSeries.map((p) => p.amount), 10000);
  const niceMax = Math.ceil((maxVal * 1.15) / 5000) * 5000;

  const pts = revenueSeries.map((p, idx) => {
    const x = padL + (idx / Math.max(1, revenueSeries.length - 1)) * plotW;
    const y = padT + plotH * (1 - p.amount / niceMax);
    return { ...p, x, y };
  });

  let lineD = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const cx = (pts[i].x + pts[i + 1].x) / 2;
    lineD += ` C ${cx} ${pts[i].y}, ${cx} ${pts[i + 1].y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
  }
  const areaD = `${lineD} L ${pts[pts.length - 1].x} ${padT + plotH} L ${pts[0].x} ${padT + plotH} Z`;
  const yTicks = [0.25, 0.5, 0.75, 1].map((r) => ({
    val: niceMax * r,
    y: padT + plotH * (1 - r),
  }));

  return (
    <div className="space-y-6">
      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#2C6B3F] px-4 py-3 text-xs font-semibold text-white">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-1 hover:bg-white/15 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#FDE8E8] px-4 py-3 text-xs font-semibold text-[#C81E1E]">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="rounded p-1 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 1. FOUR TOP KPI CARDS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          href="/admin/restaurants"
          className="rounded-2xl border border-[#E2E8E2] bg-white p-5 transition hover:border-[#2C6B3F]/40"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-medium text-ink-muted leading-snug">
              Pending Restaurant Verifications
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDEFD9] text-[#9A5B13]">
              <Store className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between gap-2">
            <span className="font-heading text-3xl font-extrabold text-ink leading-none">
              {kpis.pendingRestaurants}
            </span>
            <span className="rounded-full bg-[#FDEFD9] px-2.5 py-0.5 text-[11px] font-bold text-[#9A5B13]">
              Needs Review
            </span>
          </div>
        </Link>

        <Link
          href="/admin/listings"
          className="rounded-2xl border border-[#E2E8E2] bg-white p-5 transition hover:border-[#2C6B3F]/40"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-medium text-ink-muted leading-snug">
              Pending Food Verifications
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDEFD9] text-[#9A5B13]">
              <UtensilsCrossed className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between gap-2">
            <span className="font-heading text-3xl font-extrabold text-ink leading-none">
              {kpis.pendingFood}
            </span>
            <span className="rounded-full bg-[#FDEFD9] px-2.5 py-0.5 text-[11px] font-bold text-[#9A5B13]">
              Needs Review
            </span>
          </div>
        </Link>

        <Link
          href="/admin/mediation"
          className="rounded-2xl border border-[#E2E8E2] bg-white p-5 transition hover:border-[#2C6B3F]/40"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-medium text-ink-muted leading-snug">
              Open Support &amp; Disputes
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDE8E8] text-[#C81E1E]">
              <Headphones className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between gap-2">
            <span className="font-heading text-3xl font-extrabold text-ink leading-none">
              {kpis.openTickets}
            </span>
            <span className="rounded-full bg-[#FDE8E8] px-2.5 py-0.5 text-[11px] font-bold text-[#C81E1E]">
              {kpis.urgentTickets} Urgent
            </span>
          </div>
        </Link>

        <Link
          href="/admin/partners"
          className="rounded-2xl border border-[#E2E8E2] bg-white p-5 transition hover:border-[#2C6B3F]/40"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-medium text-ink-muted leading-snug">
              Total Portions Rescued
            </p>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DDF5E3] text-[#1E5631]">
              <Leaf className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-4 flex items-end justify-between gap-2">
            <span className="font-heading text-3xl font-extrabold text-ink leading-none">
              {kpis.totalPortionsRescued.toLocaleString("id-ID")}
            </span>
            <span className="rounded-full bg-[#DDF5E3] px-2.5 py-0.5 text-[10.5px] font-bold text-[#1E5631]">
              +14% this week
            </span>
          </div>
        </Link>
      </section>

      {/* 2. PLATFORM REVENUE & COMMISSION OVERVIEW CHART CARD */}
      <section className="rounded-2xl border border-[#E2E8E2] bg-white p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="font-heading text-base sm:text-lg font-bold text-ink">
              Platform Revenue &amp; Commission Overview
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Monthly admin revenue from platform service fees &amp; restaurant
              commissions
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 md:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-ink-muted">
                Total Platform Revenue:
              </span>
              <span className="font-heading text-xl font-extrabold text-ink">
                {formatRupiah(kpis.totalPlatformRevenue)}
              </span>
              <span className="rounded-full bg-[#DDF5E3] px-2.5 py-0.5 text-[11px] font-bold text-[#1E5631]">
                +22% vs last month
              </span>
            </div>

            <select
              value={range}
              onChange={(e) => setRange(e.target.value as "6m" | "12m")}
              aria-label="Pilih rentang waktu grafik"
              className="h-8 rounded-lg border border-[#DCE3DB] bg-white px-3 text-xs font-semibold text-ink focus:border-[#2C6B3F] focus:outline-none"
            >
              <option value="6m">Last 6 Months</option>
              <option value="12m">Year to Date</option>
            </select>
          </div>
        </div>

        <div className="mt-4 w-full">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="h-auto w-full"
            role="img"
            aria-label="Platform Revenue Chart"
          >
            <defs>
              <linearGradient id="adminRevGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2C6B3F" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#2C6B3F" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {yTicks.map((tk, i) => (
              <g key={i}>
                <line
                  x1={padL}
                  y1={tk.y}
                  x2={chartW - padR}
                  y2={tk.y}
                  stroke="#EDF1EC"
                  strokeWidth="1"
                />
                <text
                  x={padL - 10}
                  y={tk.y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#8B968A"
                >
                  {formatAxisM(tk.val)}
                </text>
              </g>
            ))}

            <path d={areaD} fill="url(#adminRevGrad)" />
            <path
              d={lineD}
              fill="none"
              stroke="#2C6B3F"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {pts.map((pt, i) => {
              const isLast = i === pts.length - 1;
              return (
                <g key={pt.label}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isLast ? 5 : 4.5}
                    fill={isLast ? "#2C6B3F" : "#FFFFFF"}
                    stroke="#2C6B3F"
                    strokeWidth="2.4"
                  />
                  <text
                    x={pt.x}
                    y={chartH - 10}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={isLast ? "700" : "500"}
                    fill={isLast ? "#191C1B" : "#6D786C"}
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* 3. BOTTOM TWO-COLUMN SECTION: VERIFICATION QUEUE (LEFT) + INQUIRIES & DISPUTES (RIGHT) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Left (~65%): Tabbed Verification Queue */}
        <div className="overflow-hidden rounded-2xl border border-[#E2E8E2] bg-white lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAE4] px-5 pt-4">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setQueueTab("restaurants")}
                className={`border-b-2 pb-3 text-xs sm:text-sm font-bold transition cursor-pointer ${
                  queueTab === "restaurants"
                    ? "border-[#2C6B3F] text-[#1E5631]"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                Restaurant Applications ({kpis.pendingRestaurants})
              </button>
              <button
                type="button"
                onClick={() => setQueueTab("food")}
                className={`border-b-2 pb-3 text-xs sm:text-sm font-bold transition cursor-pointer ${
                  queueTab === "food"
                    ? "border-[#2C6B3F] text-[#1E5631]"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                Food Listing Approvals ({kpis.pendingFood})
              </button>
            </div>

            <Link
              href={
                queueTab === "restaurants"
                  ? "/admin/restaurants"
                  : "/admin/listings"
              }
              className="pb-3 text-xs font-bold text-[#2C6B3F] hover:underline"
            >
              View All Queue
            </Link>
          </div>

          <div className="overflow-x-auto">
            {queueTab === "restaurants" ? (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5EAE4] bg-[#F9FAF8] text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-5 py-3">Restaurant Name &amp; Location</th>
                    <th className="px-4 py-3">Business Docs</th>
                    <th className="px-4 py-3">Submitted Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EE]">
                  {restaurantQueue.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-10 text-center text-ink-muted"
                      >
                        Semua pendaftaran restoran telah diverifikasi.
                      </td>
                    </tr>
                  ) : (
                    restaurantQueue.map((r) => (
                      <tr key={r.mitra_id} className="hover:bg-[#FAFBFA]">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-ink">
                            {r.business_name}
                            {r.city ? ` - ${r.city}` : ""}
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {r.address ?? "-"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setInspectTarget(r)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DB] bg-[#F6F8F5] px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-[#2C6B3F] hover:text-[#2C6B3F] transition cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5 text-[#2C6B3F]" />
                            View Doc
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-ink-muted whitespace-nowrap">
                          {formatDateTime(r.submitted_at)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                              r.verification_status === "approved"
                                ? "bg-[#E3F6E8] text-[#1E5631]"
                                : r.verification_status === "rejected"
                                  ? "bg-[#FDE8E8] text-[#C81E1E]"
                                  : "bg-[#FDEFD9] text-[#9A5B13]"
                            }`}
                          >
                            {r.verification_status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {r.verification_status !== "approved" && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  decideRestaurant(r.mitra_id, "approved", "")
                                }
                                className="rounded-lg bg-[#2C6B3F] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#225632] disabled:opacity-50 cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {r.verification_status !== "rejected" && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => setInspectTarget(r)}
                                className="rounded-lg border border-[#DC2626] bg-white px-3 py-1.5 text-[11px] font-bold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                Reject
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setInspectTarget(r)}
                              aria-label={`Inspeksi ${r.business_name}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#DCE3DB] bg-white text-ink-muted hover:border-[#2C6B3F] hover:text-[#2C6B3F] cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5EAE4] bg-[#F9FAF8] text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-5 py-3">Food Item &amp; Restaurant</th>
                    <th className="px-4 py-3">Discount Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EE]">
                  {foodQueue.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-10 text-center text-ink-muted"
                      >
                        Tidak ada antrean menu pending.
                      </td>
                    </tr>
                  ) : (
                    foodQueue.map((item) => (
                      <tr key={item.item_id} className="hover:bg-[#FAFBFA]">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-ink">{item.item_name}</p>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {item.business_name} · {item.category_name}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className="font-bold text-[#1E5631]">
                            {formatRupiah(item.discounted_price)}
                          </p>
                          <p className="text-[10.5px] text-ink-muted line-through">
                            {formatRupiah(item.original_price)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap font-semibold text-ink">
                          {item.stock_quantity} porsi
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="rounded-full bg-[#FDEFD9] px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#9A5B13]">
                            {item.approval_status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => decideFood(item.item_id, "approved")}
                              className="rounded-lg bg-[#2C6B3F] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#225632] cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setRejectFoodTarget(item);
                                setRejectFoodReason("");
                              }}
                              className="rounded-lg border border-[#DC2626] bg-white px-3 py-1.5 text-[11px] font-bold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right (~35%): Recent Inquiries & Disputes */}
        <div className="rounded-2xl border border-[#E2E8E2] bg-white p-5 lg:col-span-4">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-ink">
              Recent Inquiries &amp; Disputes
            </h2>
            <Link
              href="/admin/mediation"
              className="shrink-0 text-xs font-bold text-[#2C6B3F] hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#EEF2EE]">
            {recentTickets.length === 0 ? (
              <p className="py-8 text-center text-xs text-ink-muted">
                Tidak ada tiket bantuan terbuka.
              </p>
            ) : (
              recentTickets.map((tk) => {
                const badge = categoryBadge(tk.category);
                return (
                  <div key={tk.ticket_id} className="py-3.5 first:pt-1 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono font-extrabold text-ink">
                          #{tk.ticket_code}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <span className="shrink-0 text-[10.5px] text-ink-muted">
                        {formatDateTime(tk.created_at).split(",")[0]}
                      </span>
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink">
                      From: {tk.sender_name} (
                      {tk.sender_role === "mitra" ? "Restaurant" : "Customer"})
                      — &ldquo;{tk.subject}&rdquo;
                    </p>

                    <div className="mt-2.5 flex justify-end">
                      <Link
                        href="/admin/mediation"
                        className="rounded-lg border border-[#C6DEC9] bg-white px-3 py-1 text-[11px] font-bold text-[#2C6B3F] hover:bg-[#E3F6E8] transition"
                      >
                        Reply / Mediate
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Partner Inspection Modal */}
      {inspectTarget && (
        <PartnerInspectionModal
          partner={inspectTarget}
          busy={busy}
          onClose={() => setInspectTarget(null)}
          onDecision={decideRestaurant}
        />
      )}

      {/* Reject Food Modal */}
      {rejectFoodTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!rejectFoodReason.trim()) return;
              await decideFood(
                rejectFoodTarget.item_id,
                "rejected",
                rejectFoodReason.trim()
              );
            }}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-[#C81E1E]">
                Reject Food: {rejectFoodTarget.item_name}
              </h3>
              <button
                type="button"
                onClick={() => setRejectFoodTarget(null)}
                className="rounded-lg p-1 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={3}
              required
              value={rejectFoodReason}
              onChange={(e) => setRejectFoodReason(e.target.value)}
              placeholder="Contoh: Foto makanan kurang jelas / diskon di bawah standar surplus..."
              className="w-full rounded-xl border border-[#DCE3DB] p-3 text-xs text-ink focus:border-[#C81E1E] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectFoodTarget(null)}
                className="rounded-lg border border-[#DCE3DB] px-4 py-2 text-xs font-semibold text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
