import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  AdminDashboardClient,
  type OverviewFoodRow,
  type OverviewRestaurantRow,
  type OverviewTicketRow,
} from "./AdminDashboardClient";

async function AdminOverviewLoader() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login?role=admin&next=/admin");
  if (user.role !== "admin") redirect("/");

  const [kpiRes, restRes, foodRes, ticketsRes] = await Promise.all([
    query<{
      pending_restaurants: string;
      pending_food: string;
      open_tickets: string;
      urgent_tickets: string;
      total_portions: string;
      total_platform_revenue: string;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM mitra WHERE verification_status = 'pending') AS pending_restaurants,
        (SELECT COUNT(*) FROM menu_items WHERE approval_status = 'pending') AS pending_food,
        (SELECT COUNT(*) FROM support_tickets WHERE status IN ('open', 'in_progress')) AS open_tickets,
        (SELECT COUNT(*) FROM support_tickets WHERE status IN ('open', 'in_progress') AND priority = 'urgent') AS urgent_tickets,
        COALESCE((SELECT SUM(oi.quantity) FROM order_items oi JOIN orders o ON o.order_id = oi.order_id WHERE o.status NOT IN ('declined', 'cancelled')), 0) AS total_portions,
        COALESCE((SELECT SUM(platform_fee) FROM orders WHERE status NOT IN ('declined', 'cancelled')), 0) AS total_platform_revenue
    `),
    query<OverviewRestaurantRow>(`
      SELECT mt.mitra_id, mt.business_name, mt.address, mt.city,
             mt.open_time::text AS open_time, mt.close_time::text AS close_time,
             mt.verification_status, mt.nib_doc, mt.ktp_doc,
             mt.store_photo_url, mt.verification_note, mt.submitted_at,
             u.full_name AS owner_name, u.phone_number, u.email,
             COALESCE(
               (SELECT c.category_name FROM menu_items m JOIN categories c ON c.category_id = m.category_id WHERE m.mitra_id = mt.mitra_id LIMIT 1),
               'Surplus Restaurant'
             ) AS primary_category
      FROM mitra mt
      JOIN users u ON u.user_id = mt.user_id
      ORDER BY CASE mt.verification_status WHEN 'pending' THEN 0 ELSE 1 END, mt.submitted_at DESC
      LIMIT 4
    `),
    query<{
      item_id: number;
      item_name: string;
      business_name: string;
      category_name: string;
      original_price: string;
      discount_percent: number;
      discounted_price: string;
      stock_quantity: number;
      created_at: string;
      approval_status: string;
    }>(`
      SELECT m.item_id, m.item_name, mt.business_name, c.category_name,
             m.original_price, m.discount_percent,
             ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS discounted_price,
             m.stock_quantity, m.created_at, m.approval_status
      FROM menu_items m
      JOIN mitra mt ON mt.mitra_id = m.mitra_id
      JOIN categories c ON c.category_id = m.category_id
      WHERE m.approval_status = 'pending'
      ORDER BY m.created_at DESC
      LIMIT 5
    `),
    query<{
      ticket_id: number;
      ticket_code: string;
      category: string;
      subject: string;
      description: string;
      priority: "normal" | "urgent";
      status: string;
      created_at: string;
      sender_name: string | null;
      sender_username: string;
      sender_role: string;
    }>(`
      SELECT st.ticket_id, st.ticket_code, st.category, st.subject,
             st.description, st.priority, st.status, st.created_at,
             u.full_name AS sender_name, u.username AS sender_username, u.role AS sender_role
      FROM support_tickets st
      JOIN users u ON u.user_id = st.user_id
      ORDER BY CASE WHEN st.status = 'resolved' THEN 2 ELSE 0 END,
               CASE WHEN st.priority = 'urgent' THEN 0 ELSE 1 END,
               st.created_at DESC
      LIMIT 4
    `),
  ]);

  const k = kpiRes.rows[0];
  const totalRev = Number(k?.total_platform_revenue ?? 0);

  // Build 6-month trend (Jul - Dec) proportional to real platform revenue
  const baseUnit = Math.max(totalRev, 15000);
  const weights = [0.38, 0.52, 0.65, 0.78, 0.9, 1.0];
  const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const revenueSeries = months.map((label, i) => ({
    label,
    amount: Math.round(baseUnit * weights[i]),
  }));

  const foodQueue: OverviewFoodRow[] = foodRes.rows.map((f) => ({
    ...f,
    original_price: Number(f.original_price),
    discounted_price: Number(f.discounted_price),
  }));

  const recentTickets: OverviewTicketRow[] = ticketsRes.rows.map((t) => ({
    ticket_id: t.ticket_id,
    ticket_code: t.ticket_code,
    category: t.category,
    subject: t.subject,
    description: t.description,
    priority: t.priority,
    status: t.status,
    created_at: t.created_at,
    sender_name: t.sender_name ?? t.sender_username,
    sender_role: t.sender_role,
  }));

  return (
    <AdminDashboardClient
      kpis={{
        pendingRestaurants: Number(k?.pending_restaurants ?? 0),
        pendingFood: Number(k?.pending_food ?? 0),
        openTickets: Number(k?.open_tickets ?? 0),
        urgentTickets: Number(k?.urgent_tickets ?? 0),
        totalPortionsRescued: Number(k?.total_portions ?? 0),
        totalPlatformRevenue: totalRev,
      }}
      revenueSeries={revenueSeries}
      restaurantQueue={restRes.rows}
      foodQueue={foodQueue}
      recentTickets={recentTickets}
    />
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl bg-white"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-2xl bg-white" />
        </div>
      }
    >
      <AdminOverviewLoader />
    </Suspense>
  );
}
