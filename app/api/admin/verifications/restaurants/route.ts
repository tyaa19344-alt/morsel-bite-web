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
      conditions.push(`mt.verification_status = $${params.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const res = await query(
      `SELECT mt.mitra_id, mt.user_id, mt.business_name, mt.address, mt.city,
              mt.open_time::text AS open_time, mt.close_time::text AS close_time,
              mt.free_delivery, mt.verification_status, mt.nib_doc, mt.ktp_doc,
              mt.store_photo_url, mt.verification_note, mt.submitted_at,
              u.full_name AS owner_name, u.username, u.email, u.phone_number,
              u.status AS user_status,
              COALESCE(
                (SELECT c.category_name
                 FROM menu_items m
                 JOIN categories c ON c.category_id = m.category_id
                 WHERE m.mitra_id = mt.mitra_id
                 ORDER BY m.item_id ASC LIMIT 1),
                'Surplus Kitchen'
              ) AS primary_category
       FROM mitra mt
       JOIN users u ON u.user_id = mt.user_id
       ${whereClause}
       ORDER BY CASE mt.verification_status
                  WHEN 'pending' THEN 0
                  WHEN 'rejected' THEN 1
                  ELSE 2
                END, mt.submitted_at DESC`,
      params
    );

    const countsRes = await query<{ verification_status: string; cnt: string }>(
      `SELECT verification_status, COUNT(*) AS cnt
       FROM mitra GROUP BY verification_status`
    );
    const counts = { pending: 0, approved: 0, rejected: 0, total: 0 };
    for (const r of countsRes.rows) {
      const c = Number(r.cnt);
      counts.total += c;
      if (r.verification_status === "pending") counts.pending = c;
      if (r.verification_status === "approved") counts.approved = c;
      if (r.verification_status === "rejected") counts.rejected = c;
    }

    return NextResponse.json({ ok: true, counts, restaurants: res.rows });
  } catch (error) {
    console.error("[GET /api/admin/verifications/restaurants] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil antrean verifikasi restoran." },
      { status: 500 }
    );
  }
}
