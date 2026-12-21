"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Eye, X } from "lucide-react";
import {
  PartnerInspectionModal,
  type InspectablePartner,
} from "@/components/PartnerInspectionModal";
import { formatDateTime } from "@/lib/format";

interface RestaurantRow extends InspectablePartner {
  user_id: number;
  username: string;
  user_status: string;
  submitted_at: string;
}

interface Counts {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

export default function AdminRestaurantsVerificationPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");
  const [restaurants, setRestaurants] = useState<RestaurantRow[]>([]);
  const [counts, setCounts] = useState<Counts>({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [inspectTarget, setInspectTarget] = useState<RestaurantRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/verifications/restaurants?status=${tab}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        counts?: Counts;
        restaurants?: RestaurantRow[];
        error?: string;
      };
      if (data.ok) {
        setRestaurants(data.restaurants ?? []);
        if (data.counts) setCounts(data.counts);
      } else {
        setError(data.error ?? "Gagal memuat antrean restoran.");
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

  async function handleDecision(
    mitraId: number,
    decision: "approved" | "rejected",
    note: string
  ) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/admin/verifications/restaurants/${mitraId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, note }),
        }
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal memproses keputusan verifikasi.");
        return;
      }
      setInspectTarget(null);
      setNotice(
        decision === "approved"
          ? "Restoran berhasil disetujui dan kini aktif di katalog."
          : "Pendaftaran restoran ditolak."
      );
      await loadData();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading text-2xl font-extrabold text-ink">
          Restaurant Verification Queue
        </h2>
        <p className="mt-0.5 text-xs sm:text-sm text-ink-muted">
          Review business documents and approve new restaurant partners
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

      {/* Filter Tabs matching Figma: Pending (N), Approved (N), Rejected (N) */}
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
                ? "bg-[#2C6B3F] text-white shadow-2xs"
                : "border border-[#DCE3DB] bg-white text-ink hover:border-[#2C6B3F] hover:text-[#2C6B3F]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Verification Table matching Figma */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8E2] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5EAE4] bg-[#F9FAF8] text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-5 py-3.5">Restaurant &amp; Address</th>
                <th className="px-4 py-3.5">Owner Contact</th>
                <th className="px-4 py-3.5">Documents</th>
                <th className="px-4 py-3.5">Submitted</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE]">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-ink-muted"
                  >
                    Memuat data restoran dari PostgreSQL...
                  </td>
                </tr>
              ) : restaurants.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-10 text-center text-ink-muted"
                  >
                    Tidak ada restoran dengan status <strong>{tab}</strong>.
                  </td>
                </tr>
              ) : (
                restaurants.map((r) => {
                  const statusStyle =
                    r.verification_status === "approved"
                      ? "bg-[#E3F6E8] text-[#1E5631]"
                      : r.verification_status === "rejected"
                        ? "bg-[#FDE8E8] text-[#C81E1E]"
                        : "bg-[#FDEFD9] text-[#9A5B13]";

                  return (
                    <tr key={r.mitra_id} className="hover:bg-[#FAFBFA]">
                      <td className="px-5 py-4">
                        <p className="font-bold text-ink">
                          {r.business_name}
                          {r.city ? ` - ${r.city}` : ""}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {r.address ?? "-"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-semibold text-ink">
                          {r.owner_name ?? r.username}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {r.phone_number ?? r.email}
                        </p>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {(["NIB", "KTP", "Photo"] as const).map((docTag) => (
                            <button
                              key={docTag}
                              type="button"
                              onClick={() => setInspectTarget(r)}
                              className="rounded-full border border-[#DCE3DB] bg-[#F4F6F3] px-2.5 py-0.5 text-[11px] font-semibold text-ink hover:border-[#2C6B3F] hover:text-[#2C6B3F] transition cursor-pointer"
                            >
                              {docTag}
                            </button>
                          ))}
                        </div>
                      </td>

                      <td className="px-4 py-4 text-ink-muted whitespace-nowrap">
                        {formatDateTime(r.submitted_at)}
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <span
                          className={`rounded-full px-3 py-0.5 text-[11px] font-bold capitalize ${statusStyle}`}
                        >
                          {r.verification_status}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {r.verification_status !== "approved" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleDecision(r.mitra_id, "approved", "")
                              }
                              className="rounded-lg bg-[#2C6B3F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#225632] disabled:opacity-50 transition cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {r.verification_status !== "rejected" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setInspectTarget(r)}
                              className="rounded-lg border border-[#DC2626] bg-white px-3.5 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-[#FEF2F2] transition cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setInspectTarget(r)}
                            aria-label={`Inspect ${r.business_name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE3DB] bg-white text-ink hover:border-[#2C6B3F] hover:text-[#2C6B3F] transition cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Partner Inspection Modal */}
      {inspectTarget && (
        <PartnerInspectionModal
          partner={inspectTarget}
          busy={busy}
          onClose={() => setInspectTarget(null)}
          onDecision={handleDecision}
        />
      )}
    </div>
  );
}
