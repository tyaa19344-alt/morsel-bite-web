"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { MitraFoodFormModal } from "@/components/MitraFoodFormModal";
import { formatRupiah, formatTimeRange } from "@/lib/format";
import { resolveMenuImage } from "@/lib/food-visuals";

interface CategoryOpt {
  category_id: number;
  category_name: string;
}

interface MitraListing {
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
  rejection_reason: string | null;
  rating: number;
}

export default function MitraListingsPage() {
  const [items, setItems] = useState<MitraListing[]>([]);
  const [categories, setCategories] = useState<CategoryOpt[]>([]);
  const [filter, setFilter] = useState<
    "all" | "approved" | "pending" | "rejected"
  >("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MitraListing | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/mitra/listings", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        items?: MitraListing[];
        categories?: CategoryOpt[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal memuat menu mitra.");
        return;
      }
      setItems(data.items ?? []);
      setCategories(data.categories ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  function openCreateModal() {
    setEditingItem(null);
    setModalOpen(true);
  }

  function openEditModal(item: MitraListing) {
    setEditingItem(item);
    setModalOpen(true);
  }

  async function quickUpdate(
    itemId: number,
    patch: { stock_quantity?: number; is_available?: boolean }
  ) {
    const res = await fetch(`/api/mitra/listings/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) await loadData();
  }

  async function handleDelete(item: MitraListing) {
    if (!confirm(`Hapus atau nonaktifkan menu "${item.item_name}"?`)) return;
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
    setNotice(data.message ?? "Menu berhasil dihapus.");
    await loadData();
  }

  const filtered = items.filter((it) => {
    if (filter !== "all" && it.approval_status !== filter) return false;
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      if (
        !`${it.item_name} ${it.category_name} ${it.description ?? ""}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Back Pill + Breadcrumb */}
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
          <span className="font-semibold text-ink">My Listings</span>
        </nav>
      </div>

      {/* Header + CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-forest">
            My Active Listings
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            Managing your surplus deliciousness — upload new food, update stock,
            and adjust pickup windows.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#24441F] px-5 text-xs font-bold text-white shadow-xs hover:bg-forest-hover transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Upload New Food
        </button>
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

      {/* Warm Cream Filter Bar */}
      <div className="flex flex-col gap-3 rounded-[24px] bg-[#F2EFE5] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search menu name or category..."
            className="h-10 w-full rounded-full bg-white pl-10 pr-4 text-xs text-ink placeholder:text-neutral-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-forest/20"
          />
        </div>

        <div className="inline-flex flex-wrap items-center rounded-2xl bg-white p-1 shadow-2xs">
          {(
            [
              { key: "all", label: `All (${items.length})` },
              {
                key: "approved",
                label: `Approved (${items.filter((i) => i.approval_status === "approved").length})`,
              },
              {
                key: "pending",
                label: `Pending (${items.filter((i) => i.approval_status === "pending").length})`,
              },
              {
                key: "rejected",
                label: `Rejected (${items.filter((i) => i.approval_status === "rejected").length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                filter === tab.key
                  ? "bg-[#24441F] text-white"
                  : "text-ink-muted hover:text-forest"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Figma Listing Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-[20px] bg-white"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[22px] border border-neutral-100 bg-white p-12 text-center shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
          <p className="font-heading text-base font-bold text-ink">
            Belum ada menu di filter ini
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 rounded-full bg-[#24441F] px-5 py-2 text-xs font-bold text-white cursor-pointer"
          >
            + Upload New Food
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const imgSrc = resolveMenuImage(item.image_url);
            const isSoldOut = item.stock_quantity === 0;
            const statusPill =
              item.approval_status === "pending"
                ? { label: "Pending Admin", cls: "bg-[#FEF3C7] text-[#9A6700]" }
                : item.approval_status === "rejected"
                  ? { label: "Rejected", cls: "bg-[#FEE2E2] text-[#B91C1C]" }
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
                <div>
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
                        <h2 className="truncate font-heading text-sm font-bold text-ink">
                          {item.item_name}
                        </h2>
                        <span className="shrink-0 rounded-full bg-[#F7DE6F] px-2 py-0.5 text-[9.5px] font-extrabold text-[#5B4812]">
                          {item.discount_percent}% OFF
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {item.category_name} ·{" "}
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

                  {item.rejection_reason && (
                    <div className="mt-3 rounded-xl bg-[#FEE2E2] p-2.5 text-[11px] text-[#B91C1C]">
                      <strong>Alasan ditolak Admin:</strong>{" "}
                      {item.rejection_reason}
                    </div>
                  )}

                  {/* Quick Stock Bar */}
                  <div className="mt-3.5 flex items-center justify-between rounded-xl bg-[#FAFAF7] px-3 py-2 text-xs">
                    <span className="font-medium text-ink-muted">
                      Remaining stock
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          quickUpdate(item.item_id, {
                            stock_quantity: Math.max(0, item.stock_quantity - 1),
                          })
                        }
                        className="rounded-full border border-neutral-300 bg-white p-1 hover:border-forest cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-bold text-ink">
                        {item.stock_quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          quickUpdate(item.item_id, {
                            stock_quantity: item.stock_quantity + 1,
                          })
                        }
                        className="rounded-full border border-neutral-300 bg-white p-1 hover:border-forest cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bottom Controls */}
                <div className="mt-3.5 flex items-center justify-between border-t border-neutral-100 pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      quickUpdate(item.item_id, {
                        is_available: !item.is_available,
                      })
                    }
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold transition cursor-pointer ${statusPill.cls}`}
                  >
                    {item.is_available ? (
                      <Eye className="h-3 w-3" />
                    ) : (
                      <EyeOff className="h-3 w-3" />
                    )}
                    {statusPill.label}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label={`Edit ${item.item_name}`}
                      className="rounded-lg p-1.5 text-ink-muted hover:bg-forest-soft hover:text-forest transition cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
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

      {/* Upload / Edit Modal (with Drag & Drop Photo Upload + Real-Time Preview) */}
      <MitraFoodFormModal
        open={modalOpen}
        editingItem={editingItem}
        categories={categories}
        onClose={() => setModalOpen(false)}
        onSuccess={async (msg) => {
          setError(null);
          setNotice(msg);
          await loadData();
        }}
      />
    </div>
  );
}
