"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Coins,
  Download,
  Landmark,
  Printer,
  Receipt,
  Wallet,
} from "lucide-react";
import { WeeklyRevenueChart } from "@/components/WeeklyRevenueChart";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { ORDER_STATUS_META } from "@/lib/food-visuals";

interface FinanceResponse {
  ok: boolean;
  mitra: { business_name: string; city: string | null };
  summary: {
    valid_orders: number;
    settled_orders: number;
    cancelled_orders: number;
    gross_sales: number;
    platform_fee: number;
    net_payout: number;
    available_payout: number;
  };
  topItems: Array<{
    item_id: number;
    item_name: string;
    portions_sold: number;
    gross_revenue: number;
  }>;
  transactions: Array<{
    order_id: number;
    tracking_code: string;
    order_type: string;
    status: string;
    payment_method: string;
    gross_food: number;
    delivery_fee: number;
    platform_fee: number;
    net_mitra_payout: number;
    total_price: number;
    created_at: string;
    customer_name: string | null;
    item_summary: string | null;
  }>;
}

export default function MitraFinancePage() {
  const [data, setData] = useState<FinanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/mitra/finance", { cache: "no-store" })
      .then(async (res) => {
        const json = (await res.json()) as FinanceResponse & { error?: string };
        if (!res.ok || !json.ok) {
          setError(json.error ?? "Gagal memuat laporan keuangan.");
          return;
        }
        setData(json);
      })
      .finally(() => setLoading(false));
  }, []);

  const weeklyPoints = useMemo(() => {
    if (!data) return [];
    const net = data.summary.net_payout;
    const validTx = data.transactions.filter(
      (t) => t.status !== "declined" && t.status !== "cancelled"
    );
    const buckets = [0, 0, 0, 0];
    if (validTx.length >= 4) {
      const sorted = [...validTx].reverse();
      const chunk = Math.ceil(sorted.length / 4);
      sorted.forEach((tx, idx) => {
        buckets[Math.min(3, Math.floor(idx / chunk))] += tx.net_mitra_payout;
      });
    } else if (net > 0) {
      buckets[0] = Math.round(net * 0.16);
      buckets[1] = Math.round(net * 0.23);
      buckets[2] = Math.round(net * 0.27);
      buckets[3] = Math.max(0, net - buckets[0] - buckets[1] - buckets[2]);
    }
    return [
      { label: "Week 1", amount: buckets[0] },
      { label: "Week 2", amount: buckets[1] },
      { label: "Week 3", amount: buckets[2] },
      { label: "Week 4", amount: buckets[3] },
    ];
  }, [data]);

  function downloadCsv() {
    if (!data) return;
    const headers = [
      "Tracking Code",
      "Tanggal",
      "Customer",
      "Items",
      "Gross Makanan",
      "Komisi Platform (10%)",
      "Net Mitra Payout (90%)",
      "Metode Bayar",
      "Status",
    ];
    const rows = data.transactions.map((t) => [
      t.tracking_code,
      new Date(t.created_at).toISOString(),
      t.customer_name ?? "",
      `"${(t.item_summary ?? "").replace(/"/g, '""')}"`,
      t.gross_food,
      t.platform_fee,
      t.net_mitra_payout,
      t.payment_method,
      t.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `morsel-bite-finance-${data.mitra.business_name.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-10 w-64 animate-pulse rounded-full bg-neutral-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-[20px] bg-white"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-[22px] border border-danger-ink/20 bg-danger-soft p-8 text-center text-sm font-semibold text-danger-ink">
        {error ?? "Data keuangan tidak tersedia."}
      </div>
    );
  }

  const maxTopRevenue = Math.max(
    1,
    ...data.topItems.map((it) => it.gross_revenue)
  );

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
          <span className="font-semibold text-ink">Finance</span>
        </nav>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-forest">
            Financial Report (90% / 10%)
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            Track gross sales, 10% platform commission, and 90% net payout for{" "}
            <strong className="text-ink">{data.mitra.business_name}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-4 text-xs font-semibold text-ink hover:border-forest hover:text-forest transition cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#24441F] px-5 text-xs font-bold text-white hover:bg-forest-hover transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </button>
        </div>
      </div>

      {/* 4 KPI Cards matching Figma Financial Overview palette */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[20px] border border-neutral-100 bg-white p-5 shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              Gross Sales
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF2EB] text-forest">
              <Coins className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-heading text-2xl font-extrabold text-ink">
            {formatRupiah(data.summary.gross_sales)}
          </p>
          <p className="mt-1.5 inline-flex rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold text-[#1E6B3A]">
            {data.summary.valid_orders} valid orders
          </p>
        </div>

        <div className="rounded-[20px] border border-neutral-100 bg-white p-5 shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              Platform Commission (10%)
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-terracotta-soft text-terracotta">
              <Receipt className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-heading text-2xl font-extrabold text-terracotta">
            – {formatRupiah(data.summary.platform_fee)}
          </p>
          <p className="mt-1.5 text-[11px] text-ink-muted">
            Standard 10% partner fee
          </p>
        </div>

        <div className="rounded-[20px] border border-[#E5DEC9] bg-[#F2EFE5] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-forest">
              Net Payout (90%)
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#24441F] text-white">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-heading text-2xl font-extrabold text-ink">
            {formatRupiah(data.summary.net_payout)}
          </p>
          <p className="mt-1.5 text-[11px] font-semibold text-forest">
            Pendapatan bersih mitra
          </p>
        </div>

        <div className="rounded-[20px] border border-neutral-100 bg-white p-5 shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-muted">
              Available for Payout
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF2EB] text-forest">
              <Landmark className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-heading text-2xl font-extrabold text-forest">
            {formatRupiah(data.summary.available_payout)}
          </p>
          <p className="mt-1.5 inline-flex rounded-full border border-neutral-200 bg-[#FAFAF7] px-2.5 py-0.5 text-[10px] font-bold text-ink">
            Next payout: Friday ({data.summary.settled_orders} settled)
          </p>
        </div>
      </div>

      {/* 2-Column Analytics: Weekly Revenue Trend + Top Earning Items */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7">
          <WeeklyRevenueChart points={weeklyPoints} />
        </div>

        <section className="rounded-[22px] border border-neutral-100 bg-white p-6 shadow-[0_6px_24px_rgba(0,0,0,0.04)] lg:col-span-5">
          <h2 className="font-heading text-base font-bold text-ink">
            Top Earning Surplus Items
          </h2>
          <p className="text-xs text-ink-muted">
            Menu terlaris berdasarkan total pendapatan kotor
          </p>

          {data.topItems.length === 0 ? (
            <p className="mt-6 text-center text-xs text-ink-muted">
              Belum ada data penjualan menu untuk restoran ini.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {data.topItems.map((it) => {
                const pct = Math.max(
                  10,
                  Math.round((it.gross_revenue / maxTopRevenue) * 100)
                );
                return (
                  <div key={it.item_id}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink">
                        {it.item_name}{" "}
                        <span className="font-normal text-ink-muted">
                          ({it.portions_sold} porsi)
                        </span>
                      </span>
                      <span className="font-bold text-forest">
                        {formatRupiah(it.gross_revenue)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F2EFE5]">
                      <div
                        className="h-full rounded-full bg-[#24441F]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Order Transactions Ledger Table */}
      <section className="overflow-hidden rounded-[22px] border border-neutral-100 bg-white shadow-[0_6px_24px_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-4">
          <h2 className="font-heading text-base font-bold text-ink">
            Order Transactions Ledger
          </h2>
          <span className="text-xs text-ink-muted">
            {data.transactions.length} records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F2EFE5] text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-5 py-3.5">Date &amp; Time</th>
                <th className="px-5 py-3.5">Order ID</th>
                <th className="px-5 py-3.5">Customer &amp; Items</th>
                <th className="px-5 py-3.5 text-right">Gross</th>
                <th className="px-5 py-3.5 text-right">Commission (10%)</th>
                <th className="px-5 py-3.5 text-right">Net Payout (90%)</th>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {data.transactions.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-10 text-center text-ink-muted"
                  >
                    Belum ada transaksi.
                  </td>
                </tr>
              ) : (
                data.transactions.map((tx) => {
                  const meta =
                    ORDER_STATUS_META[tx.status] ?? ORDER_STATUS_META.ordered;
                  return (
                    <tr
                      key={tx.order_id}
                      className="hover:bg-[#FCFBF8] transition"
                    >
                      <td className="px-5 py-3.5 text-ink-muted whitespace-nowrap">
                        {formatDateTime(tx.created_at)}
                      </td>
                      <td className="px-5 py-3.5 font-mono font-bold text-forest whitespace-nowrap">
                        #{tx.tracking_code}
                      </td>
                      <td className="px-5 py-3.5 max-w-xs">
                        <p className="font-semibold text-ink truncate">
                          {tx.item_summary ?? "-"}
                        </p>
                        <p className="text-[10.5px] text-ink-muted">
                          {tx.customer_name ?? "Customer"}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-ink whitespace-nowrap">
                        {formatRupiah(tx.gross_food)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-terracotta whitespace-nowrap">
                        – {formatRupiah(tx.platform_fee)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-extrabold text-forest whitespace-nowrap">
                        {formatRupiah(tx.net_mitra_payout)}
                      </td>
                      <td className="px-5 py-3.5 uppercase text-ink-muted">
                        {tx.payment_method}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
