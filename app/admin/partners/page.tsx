"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  MoreVertical,
  Search,
  Star,
  Store,
  X,
} from "lucide-react";
import {
  PartnerInspectionModal,
  type InspectablePartner,
} from "@/components/PartnerInspectionModal";
import { formatRupiah, formatTimeRange } from "@/lib/format";

interface PartnerRow extends InspectablePartner {
  user_id: number;
  free_delivery: boolean;
  user_status: "active" | "suspended";
  active_menus: number;
  portions_saved: number;
  avg_rating: number;
  jumlah_transaksi: number;
  gross_sales: number;
  komisi_platform: number;
  net_payout_restoran: number;
}

const PAGE_SIZE = 6;

export default function AdminPartnersPage() {
  const router = useRouter();
  const [partners, setPartners] = useState<PartnerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cityFilter, setCityFilter] = useState("Malang");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [freeDeliveryOnly, setFreeDeliveryOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [viewTarget, setViewTarget] = useState<PartnerRow | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPartners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/partners", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        partners?: PartnerRow[];
        error?: string;
      };
      if (data.ok) {
        setPartners(data.partners ?? []);
      } else {
        setError(data.error ?? "Gagal memuat mitra aktif.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadPartners();
    });
    return () => {
      active = false;
    };
  }, [loadPartners]);

  const cities = useMemo(() => {
    const s = new Set<string>(["Malang"]);
    partners.forEach((p) => {
      if (p.city) s.add(p.city);
    });
    return Array.from(s);
  }, [partners]);

  const filtered = useMemo(() => {
    return partners.filter((p) => {
      if (cityFilter !== "all" && (p.city ?? "Malang") !== cityFilter) {
        return false;
      }
      if (statusFilter !== "all" && p.user_status !== statusFilter) {
        return false;
      }
      if (freeDeliveryOnly && !p.free_delivery) return false;
      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        if (
          !`${p.business_name} ${p.address ?? ""} ${p.primary_category ?? ""}`
            .toLowerCase()
            .includes(needle)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [partners, cityFilter, statusFilter, freeDeliveryOnly, q]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const totalCommission = partners.reduce(
    (acc, p) => acc + p.komisi_platform,
    0
  );
  const avgPartnerRating =
    partners.length > 0
      ? partners.reduce((acc, p) => acc + p.avg_rating, 0) / partners.length
      : 4.7;

  async function togglePartnerAccount(p: PartnerRow) {
    setMenuOpenId(null);
    setError(null);
    setNotice(null);
    const nextStatus = p.user_status === "active" ? "suspended" : "active";
    const res = await fetch(`/api/admin/users/${p.user_id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        suspensionReason:
          nextStatus === "suspended"
            ? "Ditangguhkan sementara oleh Admin Portal"
            : undefined,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setError(data.error ?? "Gagal mengubah status mitra.");
      return;
    }
    setNotice(
      nextStatus === "active"
        ? `${p.business_name} diaktifkan kembali.`
        : `${p.business_name} ditangguhkan.`
    );
    await loadPartners();
    router.refresh();
  }

  return (
    <div className="space-y-5">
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

      {/* 1. THREE KPI CARDS matching Figma Active Partners */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[#E2E8E2] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-ink-muted">
              Total Active Restaurants
            </p>
            <div className="mt-2.5 flex items-center gap-2.5">
              <span className="font-heading text-3xl font-extrabold text-ink leading-none">
                {partners.length}
              </span>
              <span className="rounded-full bg-[#E3F6E8] px-2.5 py-0.5 text-[11px] font-bold text-[#1E5631]">
                +{Math.min(3, partners.length)} this month
              </span>
            </div>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE3DB] bg-[#F4F7F3] text-[#2C6B3F]">
            <Store className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#E2E8E2] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-ink-muted">
              Avg. Partner Rating
            </p>
            <div className="mt-2.5 flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1 font-heading text-3xl font-extrabold text-ink leading-none">
                {avgPartnerRating.toFixed(1)}
                <Star className="h-6 w-6 fill-ink text-ink" />
              </span>
              <span className="rounded-full bg-[#FDEFD9] px-2.5 py-0.5 text-[11px] font-bold text-[#9A5B13]">
                96% positive
              </span>
            </div>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EFE2CA] bg-[#FBF6EC] text-[#9A5B13]">
            <Star className="h-5 w-5 fill-[#9A5B13]" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#E2E8E2] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-ink-muted">
              Total Commission Earned This Month
            </p>
            <p className="mt-2.5 font-heading text-2xl sm:text-3xl font-extrabold text-ink leading-none">
              {formatRupiah(totalCommission)}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE3DB] bg-[#F4F7F3] text-[#2C6B3F]">
            <Banknote className="h-5 w-5" />
          </span>
        </div>
      </section>

      {/* 2. FILTER BAR matching Figma Active Partners */}
      <section className="flex flex-col gap-3 rounded-2xl border border-[#E2E8E2] bg-white p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search by restaurant name..."
              className="h-9 w-full rounded-lg border border-[#DCE3DB] bg-white pl-9 pr-3 text-xs text-ink placeholder:text-neutral-400 focus:border-[#2C6B3F] focus:outline-none"
            />
          </div>

          <select
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter kota"
            className="h-9 rounded-lg border border-[#DCE3DB] bg-white px-3 text-xs font-semibold text-ink focus:border-[#2C6B3F] focus:outline-none"
          >
            <option value="all">City: All</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                City: {c}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center rounded-lg border border-[#DCE3DB] bg-[#F4F6F3] p-0.5 text-xs">
            {(
              [
                { key: "all", label: "All Status" },
                { key: "active", label: "Active" },
                { key: "suspended", label: "Suspended" },
              ] as const
            ).map((st) => (
              <button
                key={st.key}
                type="button"
                onClick={() => {
                  setStatusFilter(st.key);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1 font-semibold transition cursor-pointer ${
                  statusFilter === st.key
                    ? "bg-white text-ink shadow-2xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Free Delivery Toggle Switch */}
        <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-ink cursor-pointer select-none">
          <span>Free Delivery</span>
          <button
            type="button"
            role="switch"
            aria-checked={freeDeliveryOnly}
            onClick={() => {
              setFreeDeliveryOnly((v) => !v);
              setPage(1);
            }}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition cursor-pointer ${
              freeDeliveryOnly ? "bg-[#2C6B3F]" : "bg-neutral-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                freeDeliveryOnly ? "translate-x-4" : "translate-x-0.5"
              }`}
            />
          </button>
        </label>
      </section>

      {/* 3. ACTIVE PARTNERS TABLE */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E8E2] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5EAE4] bg-[#F9FAF8] text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-5 py-3.5">Restaurant Name &amp; Address</th>
                <th className="px-4 py-3.5">Category &amp; Operating Hours</th>
                <th className="px-4 py-3.5">Portions Saved</th>
                <th className="px-4 py-3.5">Total Revenue &amp; Admin Fee</th>
                <th className="px-4 py-3.5">Rating</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE]">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-ink-muted"
                  >
                    Memuat data mitra aktif dari PostgreSQL...
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-ink-muted"
                  >
                    Tidak ada restoran mitra yang sesuai filter.
                  </td>
                </tr>
              ) : (
                paginated.map((p) => (
                  <tr key={p.mitra_id} className="hover:bg-[#FAFBFA]">
                    <td className="px-5 py-4">
                      <p className="font-bold text-ink">{p.business_name}</p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {p.address ?? "-"}
                        {p.city ? `, ${p.city}` : ""}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="font-medium text-ink">
                        {p.primary_category ?? "Surplus Kitchen"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {formatTimeRange(p.open_time, p.close_time)}
                      </p>
                    </td>

                    <td className="px-4 py-4 font-semibold text-ink whitespace-nowrap">
                      {p.portions_saved} portions
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      <p className="font-bold text-ink">
                        {formatRupiah(p.gross_sales)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        (Fee: {formatRupiah(p.komisi_platform)})
                      </p>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-bold text-ink">
                        <Star className="h-3.5 w-3.5 fill-[#B7791F] text-[#B7791F]" />
                        {p.avg_rating.toFixed(1)}
                      </span>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                          p.user_status === "active"
                            ? "bg-[#E3F6E8] text-[#1E5631]"
                            : "bg-[#FDE8E8] text-[#C81E1E]"
                        }`}
                      >
                        {p.user_status}
                      </span>
                    </td>

                    <td className="relative px-5 py-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setViewTarget(p)}
                          className="rounded-lg border border-[#DCE3DB] bg-white px-3 py-1.5 text-[11px] font-semibold text-ink hover:border-[#2C6B3F] hover:text-[#2C6B3F] transition cursor-pointer"
                        >
                          View Profile
                        </button>
                        <Link
                          href="/admin/mediation"
                          className="rounded-lg border border-[#DCE3DB] bg-white px-3 py-1.5 text-[11px] font-semibold text-ink hover:border-[#2C6B3F] hover:text-[#2C6B3F] transition"
                        >
                          Message
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            setMenuOpenId((curr) =>
                              curr === p.mitra_id ? null : p.mitra_id
                            )
                          }
                          aria-label="Opsi lainnya"
                          className="rounded-lg p-1 text-ink-muted hover:bg-neutral-100 hover:text-ink cursor-pointer"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                      </div>

                      {menuOpenId === p.mitra_id && (
                        <div className="absolute right-6 top-12 z-20 w-40 rounded-xl border border-[#DCE3DB] bg-white p-1.5 shadow-lg">
                          <button
                            type="button"
                            onClick={() => togglePartnerAccount(p)}
                            className={`w-full rounded-lg px-3 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                              p.user_status === "active"
                                ? "text-[#C81E1E] hover:bg-[#FEF2F2]"
                                : "text-[#1E5631] hover:bg-[#E3F6E8]"
                            }`}
                          >
                            {p.user_status === "active"
                              ? "Suspend Partner"
                              : "Reactivate Partner"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE4] px-5 py-3.5 text-xs">
          <span className="text-ink-muted">
            Showing {paginated.length} of {filtered.length} active partners
            {cityFilter !== "all" ? ` in ${cityFilter}` : ""}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#DCE3DB] bg-white px-3 py-1 font-semibold text-ink disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => {
              const num = idx + 1;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  className={`h-7 w-7 rounded-lg text-xs font-bold transition cursor-pointer ${
                    safePage === num
                      ? "bg-[#2C6B3F] text-white"
                      : "border border-[#DCE3DB] bg-white text-ink hover:border-[#2C6B3F]"
                  }`}
                >
                  {num}
                </button>
              );
            })}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-[#DCE3DB] bg-white px-3 py-1 font-semibold text-ink disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {viewTarget && (
        <PartnerInspectionModal
          partner={viewTarget}
          readOnly
          onClose={() => setViewTarget(null)}
        />
      )}
    </div>
  );
}
