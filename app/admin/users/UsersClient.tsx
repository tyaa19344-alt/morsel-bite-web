"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface UserRow {
  user_id: number;
  role: "customer" | "mitra" | "admin";
  username: string;
  full_name: string | null;
  email: string;
  phone_number: string | null;
  status: "active" | "suspended";
  suspension_reason: string | null;
  created_at: string;
  business_name: string | null;
  verification_status: string | null;
  customer_orders: number;
  customer_saved: number;
  partner_portions_saved: number;
}

const PAGE_SIZE = 8;

function formatJoinedDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function UsersClient() {
  const searchParams = useSearchParams();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roleFilter, setRoleFilter] = useState<"all" | "customer" | "mitra">(
    "all"
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "suspended"
  >("all");
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [suspendTarget, setSuspendTarget] = useState<UserRow | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        users?: UserRow[];
        error?: string;
      };
      if (data.ok) {
        setUsers((data.users ?? []).filter((u) => u.role !== "admin"));
      } else {
        setError(data.error ?? "Gagal memuat data pengguna.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadUsers();
    });
    return () => {
      active = false;
    };
  }, [loadUsers]);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        const hay =
          `${u.full_name ?? ""} ${u.username} ${u.email} ${u.phone_number ?? ""} ${u.business_name ?? ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [users, roleFilter, statusFilter, q]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const totalCustomers = users.filter((u) => u.role === "customer").length;
  const activeCount = users.filter((u) => u.status === "active").length;
  const flaggedCount = users.filter((u) => u.status === "suspended").length;

  const isSuspendedView = statusFilter === "suspended";
  const isOwnerView = roleFilter === "mitra" && !isSuspendedView;

  async function updateUserStatus(
    userId: number,
    status: "active" | "suspended",
    reason?: string
  ) {
    setBusyId(userId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, suspensionReason: reason }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Gagal memperbarui status user.");
        return;
      }
      setSuspendTarget(null);
      setSuspendReason("");
      setNotice(
        status === "active"
          ? "Akun pengguna berhasil diaktifkan kembali."
          : "Akun pengguna telah ditangguhkan (Suspended)."
      );
      await loadUsers();
    } finally {
      setBusyId(null);
    }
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

      {/* 1. THREE KPI CARDS (3rd Card has Warm Orange Border matching Figma!) */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-[#E2E8E2] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-ink-muted">
              Total Registered Customers
            </p>
            <p className="mt-2 font-heading text-3xl font-extrabold text-ink leading-none">
              {totalCustomers.toLocaleString("id-ID")}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F6E8] text-[#1E5631]">
            <Users className="h-5 w-5" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-[#E2E8E2] bg-white p-5">
          <div>
            <p className="text-xs font-medium text-ink-muted">
              Active This Week
            </p>
            <p className="mt-2 font-heading text-3xl font-extrabold text-ink leading-none">
              {activeCount.toLocaleString("id-ID")}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F6E8] text-[#1E5631]">
            <TrendingUp className="h-5 w-5" />
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setStatusFilter((prev) =>
              prev === "suspended" ? "all" : "suspended"
            );
            setPage(1);
          }}
          className="flex items-center justify-between rounded-2xl border border-[#F5C07A] bg-white p-5 text-left transition hover:bg-[#FFFBF5] cursor-pointer"
        >
          <div>
            <p className="text-xs font-semibold text-[#9A5B13]">
              Flagged/Reported Accounts
            </p>
            <p className="mt-2 font-heading text-3xl font-extrabold text-[#9A5B13] leading-none">
              {flaggedCount}
            </p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDEFD9] text-[#9A5B13]">
            <AlertTriangle className="h-5 w-5" />
          </span>
        </button>
      </section>

      {/* 2. FILTER BAR matching Figma Users Management */}
      <section className="flex flex-col gap-3 rounded-2xl border border-[#E2E8E2] bg-white p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, or phone..."
            className="h-9 w-full rounded-lg border border-[#DCE3DB] bg-white pl-9 pr-3 text-xs text-ink placeholder:text-neutral-400 focus:border-[#2C6B3F] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Role Segmented Filter */}
          <div className="inline-flex items-center rounded-lg border border-[#DCE3DB] bg-[#F4F6F3] p-0.5 text-xs">
            {(
              [
                { key: "all", label: "All" },
                { key: "customer", label: "Customer" },
                { key: "mitra", label: "Restaurant Owner" },
              ] as const
            ).map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => {
                  setRoleFilter(r.key);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1 font-semibold transition cursor-pointer ${
                  roleFilter === r.key
                    ? "bg-[#2C6B3F] text-white shadow-2xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* Status Segmented Filter (Suspended tab turns SOLID RED when active!) */}
          <div className="inline-flex items-center rounded-lg border border-[#DCE3DB] bg-[#F4F6F3] p-0.5 text-xs">
            {(
              [
                { key: "all", label: "All Status" },
                { key: "active", label: "Active" },
                { key: "suspended", label: "Suspended" },
              ] as const
            ).map((st) => {
              const active = statusFilter === st.key;
              const cls = active
                ? st.key === "suspended"
                  ? "bg-[#DC2626] text-white shadow-2xs"
                  : st.key === "active"
                    ? "bg-[#2C6B3F] text-white shadow-2xs"
                    : "bg-white text-ink shadow-2xs"
                : "text-ink-muted hover:text-ink";
              return (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st.key);
                    setPage(1);
                  }}
                  className={`rounded-md px-3 py-1 font-semibold transition cursor-pointer ${cls}`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. DYNAMIC USERS TABLE */}
      <section className="overflow-hidden rounded-2xl border border-[#E2E8E2] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5EAE4] bg-[#F9FAF8] text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-4 py-3.5">Phone Number</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">
                  {isSuspendedView
                    ? "Reason"
                    : isOwnerView
                      ? "Restaurant & Portions"
                      : "Orders & Saved"}
                </th>
                <th className="px-4 py-3.5">Joined Date</th>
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
                    Memuat daftar pengguna dari PostgreSQL...
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-ink-muted"
                  >
                    Tidak ada pengguna yang cocok dengan filter ini.
                  </td>
                </tr>
              ) : (
                paginated.map((u) => {
                  const displayName = u.full_name ?? u.username;
                  const isPartner = u.role === "mitra";
                  const busy = busyId === u.user_id;

                  return (
                    <tr key={u.user_id} className="hover:bg-[#FAFBFA]">
                      {/* USER */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-heading text-xs font-bold ${
                              u.status === "suspended"
                                ? "bg-neutral-200 text-neutral-600"
                                : "bg-[#E3F6E8] text-[#1E5631]"
                            }`}
                          >
                            {getInitials(displayName)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-ink">
                              {displayName}
                            </p>
                            <p className="truncate text-[11px] text-ink-muted">
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* PHONE */}
                      <td className="px-4 py-3.5 text-ink whitespace-nowrap">
                        {u.phone_number ?? "-"}
                      </td>

                      {/* ROLE */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isPartner
                              ? "bg-[#E3F6E8] text-[#1E5631]"
                              : "bg-[#EFEFEF] text-ink-muted"
                          }`}
                        >
                          {isPartner ? "Partner" : "Customer"}
                        </span>
                      </td>

                      {/* DYNAMIC MIDDLE COLUMN */}
                      <td className="px-4 py-3.5 text-ink">
                        {isSuspendedView ? (
                          <span className="max-w-[220px] block text-xs text-ink">
                            {u.suspension_reason ?? "Account suspended by admin"}
                          </span>
                        ) : isOwnerView ? (
                          <span className="whitespace-nowrap">
                            <strong>{u.business_name ?? "Mitra"}</strong> •{" "}
                            {u.partner_portions_saved} portions saved
                          </span>
                        ) : isPartner ? (
                          <span className="whitespace-nowrap">
                            {u.business_name ?? "Partner"} •{" "}
                            {u.partner_portions_saved} portions saved
                          </span>
                        ) : (
                          <span className="whitespace-nowrap">
                            {u.customer_orders} orders •{" "}
                            {formatRupiah(u.customer_saved)} saved
                          </span>
                        )}
                      </td>

                      {/* JOINED DATE */}
                      <td className="px-4 py-3.5 text-ink-muted whitespace-nowrap">
                        {formatJoinedDate(u.created_at)}
                      </td>

                      {/* STATUS */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            u.status === "active"
                              ? "bg-[#E3F6E8] text-[#1E5631]"
                              : "bg-[#FDE8E8] text-[#C81E1E]"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              u.status === "active"
                                ? "bg-[#1E5631]"
                                : "bg-[#C81E1E]"
                            }`}
                          />
                          {u.status === "active" ? "Active" : "Suspended"}
                        </span>
                      </td>

                      {/* ACTIONS */}
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {u.status === "suspended" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => updateUserStatus(u.user_id, "active")}
                            className="rounded-lg border border-[#2C6B3F] bg-white px-3.5 py-1 text-xs font-bold text-[#2C6B3F] hover:bg-[#E3F6E8] disabled:opacity-50 transition cursor-pointer"
                          >
                            Reactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setSuspendTarget(u);
                              setSuspendReason("");
                            }}
                            className="rounded-lg border border-[#DCE3DB] bg-white px-3 py-1 text-[11px] font-semibold text-ink-muted hover:border-[#DC2626] hover:text-[#DC2626] transition cursor-pointer"
                          >
                            Suspend
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5EAE4] px-5 py-3.5 text-xs">
          <span className="text-ink-muted">
            Showing {paginated.length} of {filtered.length}{" "}
            {isSuspendedView
              ? "suspended accounts"
              : isOwnerView
                ? "restaurant owners"
                : roleFilter === "customer"
                  ? "customers"
                  : "users"}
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

      {/* Suspend User Modal */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!suspendReason.trim()) return;
              await updateUserStatus(
                suspendTarget.user_id,
                "suspended",
                suspendReason.trim()
              );
            }}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-[#C81E1E]">
                Suspend Akun: {suspendTarget.full_name ?? suspendTarget.username}
              </h3>
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="rounded-lg p-1 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              Akun yang ditangguhkan akan langsung terblokir saat mencoba login
              dengan alasan berikut.
            </p>
            <textarea
              rows={3}
              required
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="Contoh: Repeated no-show on pickup orders"
              className="w-full rounded-xl border border-[#DCE3DB] p-3 text-xs text-ink focus:border-[#C81E1E] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="rounded-lg border border-[#DCE3DB] px-4 py-2 text-xs font-semibold text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === suspendTarget.user_id}
                className="rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Confirm Suspend
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
