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
    const status = request.nextUrl.searchParams.get("status") || "all";
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status === "pending" || status === "approved" || status === "rejected") {
      params.push(status);
      conditions.push(`m.approval_status = $${params.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [itemsRes, countsRes] = await Promise.all([
      query(
        `SELECT m.item_id, m.item_name, m.description, m.original_price,
                m.discount_percent,
                ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS discounted_price,
                m.stock_quantity, m.pickup_start::text AS pickup_start,
                m.pickup_end::text AS pickup_end, m.image_url, m.is_available,
                m.approval_status, m.rejection_reason, m.created_at,
                c.category_name, mt.mitra_id, mt.business_name, mt.city
         FROM menu_items m
         JOIN mitra mt ON mt.mitra_id = m.mitra_id
         JOIN categories c ON c.category_id = m.category_id
         ${whereClause}
         ORDER BY CASE m.approval_status
                    WHEN 'pending' THEN 0
                    WHEN 'rejected' THEN 1
                    ELSE 2
                  END, m.created_at DESC`,
        params
      ),
      query<{ approval_status: string; cnt: string }>(
        `SELECT approval_status, COUNT(*) AS cnt
         FROM menu_items GROUP BY approval_status`
      ),
    ]);

    const counts = { pending: 0, approved: 0, rejected: 0, total: 0 };
    for (const r of countsRes.rows) {
      const c = Number(r.cnt);
      counts.total += c;
      if (r.approval_status === "pending") counts.pending = c;
      if (r.approval_status === "approved") counts.approved = c;
      if (r.approval_status === "rejected") counts.rejected = c;
    }

    return NextResponse.json({
      ok: true,
      counts,
      items: itemsRes.rows.map((r) => ({
        ...r,
        original_price: Number(r.original_price),
        discounted_price: Number(r.discounted_price),
      })),
    });
  } catch (error) {
    console.error("[GET /api/admin/verifications/food] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil antrean verifikasi menu." },
      { status: 500 }
    );
  }
}
