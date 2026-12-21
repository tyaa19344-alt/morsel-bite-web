"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { formatRupiah, formatTimeRange } from "@/lib/format";
import { resolveMenuImage } from "@/lib/food-visuals";

interface FoodItemRow {
  item_id: number;
  item_name: string;
  description: string | null;
  original_price: number;
  discount_percent: number;
  discounted_price: number;
  stock_quantity: number;
  pickup_start: string | null;
  pickup_end: string | null;
  image_url: string | null;
  approval_status: "pending" | "approved" | "rejected";
  rejection_reason: string | null;
  category_name: string;
  business_name: string;
  city: string | null;
}

interface Counts {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

export default function AdminFoodListingsVerificationPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<FoodItemRow[]>([]);
  const [counts, setCounts] = useState<Counts>({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<FoodItemRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/verifications/food?status=${tab}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        counts?: Counts;
        items?: FoodItemRow[];
        error?: string;
      };
      if (data.ok) {
        setItems(data.items ?? []);
        if (data.counts) setCounts(data.counts);
      } else {
        setError(data.error ?? "Gagal memuat daftar menu.");
      }
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((it) => set.add(it.category_name));
    return Array.from(set).sort();
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (categoryFilter !== "all" && it.category_name !== categoryFilter) {
        return false;
      }
      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        if (
          !`${it.item_name} ${it.business_name} ${it.category_name}`
            .toLowerCase()
            .includes(needle)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [items, categoryFilter, q]);

  async function moderate(
    itemId: number,
    decision: "approved" | "rejected",
    rejectionReason?: string
  ) {
    setBusyId(itemId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/verifications/food/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, rejectionReason }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        detail?: string;
      };
      if (!res.ok || !data.ok) {
        const msg = data.detail
          ? `${data.error ?? "Gagal memproses moderasi menu."} (${data.detail})`
          : data.error ?? "Gagal memproses moderasi menu.";
        setError(msg);
        return;
      }
      setRejectTarget(null);
      setRejectReason("");
      setNotice(
        decision === "approved"
          ? "Menu surplus disetujui dan langsung tayang ke pelanggan."
          : "Menu surplus ditolak beserta alasan."
      );
      await loadData();
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-2xl font-extrabold text-ink">
          Food Listing Verification Queue
        </h2>
        <p className="mt-0.5 text-xs sm:text-sm text-ink-muted">
          Review surplus food listings, pricing discounts, and freshness photos
          before publishing
        </p>
      </div>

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

      {/* Filter Bar matching Figma Food Listing Verification */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E2E8E2] bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "pending", label: `Pending (${counts.pending})` },
              { key: "approved", label: `Approved (${counts.approved})` },
              { key: "rejected", label: `Rejected (${counts.rejected})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`h-9 rounded-lg px-4 text-xs font-bold transition cursor-pointer ${
                tab === t.key
                  ? "bg-[#2C6B3F] text-white"
                  : "text-ink-muted hover:bg-[#F3F6F2] hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter kategori menu"
            className="h-9 rounded-lg border border-[#DCE3DB] bg-white px-3 text-xs font-semibold text-ink focus:border-[#2C6B3F] focus:outline-none"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search food or restaurant..."
              className="h-9 w-full rounded-lg border border-[#DCE3DB] bg-white pl-8 pr-3 text-xs text-ink placeholder:text-neutral-400 focus:border-[#2C6B3F] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 3-Column Figma Food Verification Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-96 animate-pulse rounded-2xl bg-white border border-[#E2E8E2]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8E2] bg-white p-12 text-center">
          <UtensilsCrossed className="mx-auto h-9 w-9 text-[#2C6B3F]/40" />
          <p className="mt-3 font-heading text-base font-bold text-ink">
            Tidak ada menu surplus dengan status {tab}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const imgSrc = resolveMenuImage(item.image_url);
            const busy = busyId === item.item_id;
            const validDiscount = item.discount_percent >= 20;

            return (
              <article
                key={item.item_id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8E2] bg-white transition hover:shadow-md"
              >
                {/* Top Full Photo + Green Discount Badge */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F2F5F1]">
                  {imgSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgSrc}
                      alt={item.item_name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-[#2C6B3F]/50">
                      <UtensilsCrossed className="h-8 w-8" />
                      <span className="mt-1.5 text-xs font-semibold">
                        {item.item_name}
                      </span>
                    </div>
                  )}

                  <span className="absolute top-3 left-3 rounded-full bg-[#2C6B3F] px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                    -{item.discount_percent}% OFF
                  </span>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-heading text-base font-bold text-ink leading-snug line-clamp-2">
                        {item.item_name}
                      </h3>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {item.business_name}
                        {item.city ? ` - ${item.city}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#F1F3F1] px-2.5 py-1 text-[10.5px] font-semibold text-ink-muted">
                      {item.category_name}
                    </span>
                  </div>

                  {/* Price Row */}
                  <div className="mt-3.5 flex items-baseline gap-2">
                    <span className="text-xs text-neutral-400 line-through">
                      {formatRupiah(item.original_price)}
                    </span>
                    <span className="font-heading text-lg font-extrabold text-[#1E5631]">
                      {formatRupiah(item.discounted_price)}
                    </span>
                  </div>

                  {/* Portions + Pickup Window */}
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {item.stock_quantity} portions • Pickup{" "}
                      {formatTimeRange(item.pickup_start, item.pickup_end)}
                    </span>
                  </p>

                  {/* 2 Green Verification Pills matching Figma */}
                  <div className="mt-3.5 flex flex-col items-start gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F6E8] px-3 py-0.5 text-[11px] font-semibold text-[#1E5631]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {imgSrc ? "Freshness Photo OK" : "Pending Photo Check"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-semibold ${
                        validDiscount
                          ? "bg-[#E3F6E8] text-[#1E5631]"
                          : "bg-[#FDEFD9] text-[#9A5B13]"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {validDiscount ? "Valid Discount" : "Low Discount (<20%)"}
                    </span>
                  </div>

                  {item.rejection_reason && (
                    <div className="mt-3 rounded-lg bg-[#FDE8E8] p-2.5 text-[11px] text-[#C81E1E]">
                      <strong>Reason:</strong> {item.rejection_reason}
                    </div>
                  )}

                  {/* Full-width Approve & Reject Buttons */}
                  <div className="mt-auto grid grid-cols-2 gap-2.5 pt-5">
                    <button
                      type="button"
                      disabled={busy || item.approval_status === "approved"}
                      onClick={() => moderate(item.item_id, "approved")}
                      className="h-9 rounded-lg bg-[#2C6B3F] text-xs font-bold text-white transition hover:bg-[#225632] disabled:opacity-45 cursor-pointer"
                    >
                      {item.approval_status === "approved"
                        ? "Approved"
                        : "Approve"}
                    </button>
                    <button
                      type="button"
                      disabled={busy || item.approval_status === "rejected"}
                      onClick={() => {
                        setRejectTarget(item);
                        setRejectReason(item.rejection_reason ?? "");
                      }}
                      className="h-9 rounded-lg border border-[#DC2626] bg-white text-xs font-bold text-[#DC2626] transition hover:bg-[#FEF2F2] disabled:opacity-45 cursor-pointer"
                    >
                      {item.approval_status === "rejected"
                        ? "Rejected"
                        : "Reject"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!rejectReason.trim()) return;
              await moderate(
                rejectTarget.item_id,
                "rejected",
                rejectReason.trim()
              );
            }}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-[#C81E1E]">
                Reject Listing: {rejectTarget.item_name}
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg p-1 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              Alasan ini akan tampil di dashboard Mitra{" "}
              <strong>{rejectTarget.business_name}</strong> agar bisa diperbaiki.
            </p>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: Foto produk buram atau persentase diskon belum memenuhi syarat surplus."
              className="w-full rounded-xl border border-[#DCE3DB] p-3 text-xs text-ink focus:border-[#C81E1E] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg border border-[#DCE3DB] px-4 py-2 text-xs font-semibold text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === rejectTarget.item_id}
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
