import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { AdminShell } from "@/components/AdminShell";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

export const metadata: Metadata = {
  title: "Admin Portal",
};

interface SidebarCountsRow {
  pending_restaurants: string;
  pending_food: string;
  open_tickets: string;
}

async function LiveAdminShell({ children }: { children: React.ReactNode }) {
  await connection();
  const [user, countsRes] = await Promise.all([
    getCurrentUser(),
    query<SidebarCountsRow>(`
      SELECT
        (SELECT COUNT(*) FROM mitra WHERE verification_status = 'pending') AS pending_restaurants,
        (SELECT COUNT(*) FROM menu_items WHERE approval_status = 'pending') AS pending_food,
        (SELECT COUNT(*) FROM support_tickets WHERE status IN ('open', 'in_progress')) AS open_tickets
    `),
  ]);

  const counts = countsRes.rows[0];
  return (
    <AdminShell
      pendingRestaurants={Number(counts?.pending_restaurants ?? 0)}
      pendingFood={Number(counts?.pending_food ?? 0)}
      openTickets={Number(counts?.open_tickets ?? 0)}
      adminName={user?.full_name ?? "Admin Morsel Bite"}
      adminEmail={user?.email ?? "ops@morselbite.id"}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <AdminShell>
          <div className="rounded-xl border border-[#E2E8E2] bg-white p-10 text-center text-sm text-ink-muted">
            Memuat Admin Portal...
          </div>
        </AdminShell>
      }
    >
      <LiveAdminShell>{children}</LiveAdminShell>
    </Suspense>
  );
}
