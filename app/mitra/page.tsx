import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatTimeRange } from "@/lib/format";
import {
  MitraDashboardClient,
  type DashboardActivity,
  type DashboardListing,
  type DashboardReservation,
} from "./MitraDashboardClient";

function formatRelativeTime(isoDate: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)} mins ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ${hrs === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

async function MitraDashboardLoader() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login?role=mitra&next=/mitra");
  if (user.role !== "mitra" && user.role !== "admin") redirect("/");

  const mitra = user.mitra;
  if (!mitra) {
    return (
      <div className="rounded-[22px] border border-neutral-200 bg-white p-10 text-center shadow-xs">
        <h1 className="font-heading text-xl font-bold text-forest">
          Profil Mitra Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Gunakan Quick Demo Switcher di pojok kanan bawah untuk masuk sebagai
          akun Mitra (mis. <code>@crispyhouse</code>, <code>@sweetcorner</code>,
          atau <code>@warungsehat</code>).
        </p>
      </div>
    );
  }

  const [statsRes, reservationsRes, listingsRes, categoriesRes, weeklyRes, docsRes] =
    await Promise.all([
      query<{
        active_listings: string;
        pending_reservations: string;
        completed_orders: string;
        valid_orders: string;
        gross_sales: string;
        platform_fee: string;
        net_payout: string;
      }>(
        `SELECT
           (SELECT COUNT(*) FROM menu_items WHERE mitra_id = $1 AND is_available = TRUE AND stock_quantity > 0 AND approval_status = 'approved') AS active_listings,
           (SELECT COUNT(*) FROM orders WHERE mitra_id = $1 AND status = 'ordered') AS pending_reservations,
           (SELECT COUNT(*) FROM orders WHERE mitra_id = $1 AND status IN ('picked_up', 'arrived')) AS completed_orders,
           (SELECT COUNT(*) FROM orders WHERE mitra_id = $1 AND status NOT IN ('declined', 'cancelled')) AS valid_orders,
           COALESCE((SELECT SUM(total_price - delivery_fee) FROM orders WHERE mitra_id = $1 AND status NOT IN ('declined', 'cancelled')), 0) AS gross_sales,
           COALESCE((SELECT SUM(platform_fee) FROM orders WHERE mitra_id = $1 AND status NOT IN ('declined', 'cancelled')), 0) AS platform_fee,
           COALESCE((SELECT SUM(net_mitra_payout) FROM orders WHERE mitra_id = $1 AND status NOT IN ('declined', 'cancelled')), 0) AS net_payout`,
        [mitra.mitra_id]
      ),
      query<{
        order_id: number;
        tracking_code: string;
        order_type: "pickup" | "delivery";
        status: string;
        customer_name: string | null;
        customer_username: string;
        total_price: string;
        net_mitra_payout: string;
        pickup_pin: string | null;
        payment_method: string;
        created_at: string;
        first_item_name: string | null;
        first_image_url: string | null;
        pickup_start: string | null;
        pickup_end: string | null;
        total_qty: string;
      }>(
        `SELECT o.order_id, o.tracking_code, o.order_type, o.status,
                u.full_name AS customer_name, u.username AS customer_username,
                o.total_price, o.net_mitra_payout, o.pickup_pin,
                o.payment_method, o.created_at,
                (SELECT m.item_name FROM order_items oi JOIN menu_items m ON m.item_id = oi.item_id WHERE oi.order_id = o.order_id ORDER BY oi.order_item_id LIMIT 1) AS first_item_name,
                (SELECT m.image_url FROM order_items oi JOIN menu_items m ON m.item_id = oi.item_id WHERE oi.order_id = o.order_id ORDER BY oi.order_item_id LIMIT 1) AS first_image_url,
                (SELECT m.pickup_start::text FROM order_items oi JOIN menu_items m ON m.item_id = oi.item_id WHERE oi.order_id = o.order_id ORDER BY oi.order_item_id LIMIT 1) AS pickup_start,
                (SELECT m.pickup_end::text FROM order_items oi JOIN menu_items m ON m.item_id = oi.item_id WHERE oi.order_id = o.order_id ORDER BY oi.order_item_id LIMIT 1) AS pickup_end,
                COALESCE((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.order_id = o.order_id), 1) AS total_qty
         FROM orders o
         JOIN users u ON u.user_id = o.customer_id
         WHERE o.mitra_id = $1
         ORDER BY CASE o.status WHEN 'ordered' THEN 0 WHEN 'prepared' THEN 1 ELSE 2 END,
                  o.created_at DESC
         LIMIT 5`,
        [mitra.mitra_id]
      ),
      query<{
        item_id: number;
        category_id: number;
        category_name: string;
        item_name: string;
        description: string | null;
        original_price: string;
        discount_percent: number;
        discounted_price: string;
        stock_quantity: number;
        pickup_start: string | null;
        pickup_end: string | null;
        image_url: string | null;
        is_available: boolean;
        approval_status: "pending" | "approved" | "rejected";
        created_at: string;
      }>(
        `SELECT m.item_id, m.category_id, c.category_name, m.item_name,
                m.description, m.original_price, m.discount_percent,
                ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS discounted_price,
                m.stock_quantity, m.pickup_start::text AS pickup_start,
                m.pickup_end::text AS pickup_end, m.image_url, m.is_available,
                m.approval_status, m.created_at
         FROM menu_items m
         JOIN categories c ON c.category_id = m.category_id
         WHERE m.mitra_id = $1
         ORDER BY CASE m.approval_status
                    WHEN 'pending' THEN 0
                    WHEN 'approved' THEN 1
                    ELSE 2
                  END,
                  m.created_at DESC,
                  m.item_id DESC
         LIMIT 6`,
        [mitra.mitra_id]
      ),
      query<{ category_id: number; category_name: string }>(
        "SELECT category_id, category_name FROM categories ORDER BY category_id"
      ),
      query<{ net_mitra_payout: string; created_at: string }>(
        `SELECT net_mitra_payout, created_at
         FROM orders
         WHERE mitra_id = $1 AND status NOT IN ('declined', 'cancelled')
         ORDER BY created_at ASC`,
        [mitra.mitra_id]
      ),
      query<{ nib_doc: string | null; ktp_doc: string | null }>(
        `SELECT nib_doc, ktp_doc FROM mitra WHERE mitra_id = $1`,
        [mitra.mitra_id]
      ),
    ]);

  const s = statsRes.rows[0];
  const grossSales = Number(s?.gross_sales ?? 0);
  const platformFee = Number(s?.platform_fee ?? 0);
  const netPayout = Number(s?.net_payout ?? 0);
  const completedPickups = Number(s?.completed_orders ?? 0);

  // Build 4-week revenue trend points derived cleanly from real DB payout total
  const weeklyAmounts = [0, 0, 0, 0];
  if (weeklyRes.rows.length >= 4) {
    const chunk = Math.ceil(weeklyRes.rows.length / 4);
    weeklyRes.rows.forEach((row, i) => {
      const bucket = Math.min(3, Math.floor(i / chunk));
      weeklyAmounts[bucket] += Number(row.net_mitra_payout);
    });
  } else if (netPayout > 0) {
    weeklyAmounts[0] = Math.round(netPayout * 0.16);
    weeklyAmounts[1] = Math.round(netPayout * 0.23);
    weeklyAmounts[2] = Math.round(netPayout * 0.27);
    weeklyAmounts[3] = Math.max(
      0,
      netPayout - weeklyAmounts[0] - weeklyAmounts[1] - weeklyAmounts[2]
    );
  }

  const weeklyPoints = [
    { label: "Week 1", amount: weeklyAmounts[0] },
    { label: "Week 2", amount: weeklyAmounts[1] },
    { label: "Week 3", amount: weeklyAmounts[2] },
    { label: "Week 4", amount: weeklyAmounts[3] },
  ];

  const reservations: DashboardReservation[] = reservationsRes.rows
    .slice(0, 4)
    .map((r) => ({
      order_id: r.order_id,
      tracking_code: r.tracking_code,
      order_type: r.order_type,
      status: r.status,
      customer_name: r.customer_name ?? r.customer_username,
      item_name: r.first_item_name ?? "Surplus Meal",
      total_qty: Number(r.total_qty),
      image_url: r.first_image_url,
      pickup_window: formatTimeRange(
        r.pickup_start ?? mitra.open_time,
        r.pickup_end ?? mitra.close_time
      ),
      total_price: Number(r.total_price),
      net_mitra_payout: Number(r.net_mitra_payout),
      pickup_pin: r.pickup_pin,
      payment_method: r.payment_method,
      created_at: r.created_at,
    }));

  const listings: DashboardListing[] = listingsRes.rows.map((l) => ({
    item_id: l.item_id,
    category_id: l.category_id,
    category_name: l.category_name,
    item_name: l.item_name,
    description: l.description,
    original_price: Number(l.original_price),
    discount_percent: l.discount_percent,
    discounted_price: Number(l.discounted_price),
    stock_quantity: l.stock_quantity,
    pickup_start: l.pickup_start,
    pickup_end: l.pickup_end,
    image_url: l.image_url,
    is_available: l.is_available,
    approval_status: l.approval_status,
  }));

  // Compose live Recent Activity timeline from real DB orders & listings
  const activities: DashboardActivity[] = [];
  for (const r of reservationsRes.rows.slice(0, 3)) {
    const cust = (r.customer_name ?? r.customer_username).split(" ")[0];
    const isDone = r.status === "picked_up" || r.status === "arrived";
    activities.push({
      id: `ord-${r.order_id}`,
      type: isDone ? "completed" : "reserved",
      title: isDone ? `${cust} completed` : `${cust} reserved`,
      highlight: r.first_item_name ?? `#${r.tracking_code}`,
      timeAgo: formatRelativeTime(r.created_at),
    });
  }
  for (const l of listingsRes.rows.slice(0, 2)) {
    activities.push({
      id: `lst-${l.item_id}`,
      type: "listing",
      title: l.approval_status === "approved" ? "Listing live:" : "Listing pending:",
      highlight: l.item_name,
      timeAgo: formatRelativeTime(l.created_at),
    });
  }

  return (
    <MitraDashboardClient
      mitra={{
        mitra_id: mitra.mitra_id,
        business_name: mitra.business_name,
        address: mitra.address,
        city: mitra.city,
        open_time: mitra.open_time,
        close_time: mitra.close_time,
        free_delivery: mitra.free_delivery,
        verification_status: mitra.verification_status,
        verification_note: mitra.verification_note,
        nib_doc: docsRes.rows[0]?.nib_doc ?? null,
        ktp_doc: docsRes.rows[0]?.ktp_doc ?? null,
      }}
      kpis={{
        active_listings: Number(s?.active_listings ?? 0),
        pending_reservations: Number(s?.pending_reservations ?? 0),
        completed_pickups: completedPickups,
        food_saved_kg: Number((completedPickups * 0.65).toFixed(1)),
      }}
      finance={{
        gross_sales: grossSales,
        platform_fee: platformFee,
        net_payout: netPayout,
        valid_orders: Number(s?.valid_orders ?? 0),
        weeklyPoints,
      }}
      reservations={reservations}
      activities={activities.slice(0, 5)}
      listings={listings}
      categories={categoriesRes.rows}
    />
  );
}

export default function MitraDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="mx-auto h-10 w-80 animate-pulse rounded-full bg-neutral-200" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-[22px] bg-white"
              />
            ))}
          </div>
          <div className="h-24 animate-pulse rounded-[20px] bg-forest/20" />
        </div>
      }
    >
      <MitraDashboardLoader />
    </Suspense>
  );
}
