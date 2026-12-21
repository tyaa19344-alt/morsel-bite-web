import { NextResponse, connection, type NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET(request: NextRequest) {
  await connection();
  const auth = await requireRole(["admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const sp = request.nextUrl.searchParams;
    const role = sp.get("role") || "all";
    const status = sp.get("status") || "all";
    const q = (sp.get("q") || "").trim();

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (role === "customer" || role === "mitra" || role === "admin") {
      params.push(role);
      conditions.push(`u.role = $${params.length}`);
    }
    if (status === "active" || status === "suspended") {
      params.push(status);
      conditions.push(`u.status = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      conditions.push(
        `(u.username ILIKE $${idx} OR COALESCE(u.full_name, '') ILIKE $${idx} OR u.email ILIKE $${idx} OR COALESCE(mt.business_name, '') ILIKE $${idx})`
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const res = await query(
      `SELECT u.user_id, u.role, u.username, u.full_name, u.email,
              u.phone_number, u.status, u.suspension_reason, u.created_at,
              mt.mitra_id, mt.business_name, mt.verification_status,
              (SELECT COUNT(*) FROM orders o WHERE o.customer_id = u.user_id AND o.status NOT IN ('declined', 'cancelled')) AS customer_orders,
              COALESCE(
                (SELECT SUM(GREATEST(0, (m.original_price - oi.unit_price)) * oi.quantity)
                 FROM orders o
                 JOIN order_items oi ON oi.order_id = o.order_id
                 JOIN menu_items m ON m.item_id = oi.item_id
                 WHERE o.customer_id = u.user_id AND o.status NOT IN ('declined', 'cancelled')),
                0
              ) AS customer_saved,
              COALESCE(
                (SELECT SUM(oi.quantity)
                 FROM orders o
                 JOIN order_items oi ON oi.order_id = o.order_id
                 WHERE o.mitra_id = mt.mitra_id AND o.status NOT IN ('declined', 'cancelled')),
                0
              ) AS partner_portions_saved
       FROM users u
       LEFT JOIN mitra mt ON mt.user_id = u.user_id
       ${whereClause}
       ORDER BY CASE WHEN u.status = 'suspended' THEN 0 ELSE 1 END, u.user_id ASC`,
      params
    );

    return NextResponse.json({
      ok: true,
      users: res.rows.map((u) => ({
        ...u,
        customer_orders: Number(u.customer_orders),
        customer_saved: Number(u.customer_saved),
        partner_portions_saved: Number(u.partner_portions_saved),
      })),
    });
  } catch (error) {
    console.error("[GET /api/admin/users] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar pengguna." },
      { status: 500 }
    );
  }
}
