import { NextResponse, connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  await connection();
  const auth = await requireRole(["admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const res = await query(`
      SELECT mt.mitra_id, mt.user_id, mt.business_name, mt.address, mt.city,
             mt.open_time::text AS open_time, mt.close_time::text AS close_time,
             mt.free_delivery, mt.verification_status, mt.nib_doc, mt.ktp_doc,
             mt.store_photo_url,
             u.full_name AS owner_name, u.phone_number, u.email, u.status AS user_status,
             COALESCE(
               (SELECT c.category_name
                FROM menu_items m
                JOIN categories c ON c.category_id = m.category_id
                WHERE m.mitra_id = mt.mitra_id
                ORDER BY m.item_id ASC LIMIT 1),
               'Surplus Kitchen'
             ) AS primary_category,
             (SELECT COUNT(*) FROM menu_items m WHERE m.mitra_id = mt.mitra_id AND m.approval_status = 'approved') AS active_menus,
             COALESCE(
               (SELECT SUM(oi.quantity)
                FROM order_items oi
                JOIN orders o2 ON o2.order_id = oi.order_id
                WHERE o2.mitra_id = mt.mitra_id AND o2.status NOT IN ('declined', 'cancelled')),
               0
             ) AS portions_saved,
             COALESCE(
               (SELECT ROUND(AVG(r.rating)::numeric, 1)
                FROM reviews r
                JOIN menu_items m2 ON m2.item_id = r.item_id
                WHERE m2.mitra_id = mt.mitra_id),
               4.7
             ) AS avg_rating,
             COUNT(o.order_id) AS jumlah_transaksi,
             COALESCE(SUM(o.total_price - o.delivery_fee), 0) AS gross_sales,
             COALESCE(SUM(o.platform_fee), 0) AS komisi_platform,
             COALESCE(SUM(o.net_mitra_payout), 0) AS net_payout_restoran
      FROM mitra mt
      JOIN users u ON u.user_id = mt.user_id
      LEFT JOIN orders o
        ON o.mitra_id = mt.mitra_id
       AND o.status NOT IN ('declined', 'cancelled')
      WHERE mt.verification_status = 'approved'
      GROUP BY mt.mitra_id, u.user_id, u.full_name, u.phone_number, u.email, u.status
      ORDER BY net_payout_restoran DESC, mt.mitra_id ASC
    `);

    const partners = res.rows.map((r) => ({
      ...r,
      active_menus: Number(r.active_menus),
      portions_saved: Number(r.portions_saved),
      avg_rating: Number(r.avg_rating),
      jumlah_transaksi: Number(r.jumlah_transaksi),
      gross_sales: Number(r.gross_sales),
      komisi_platform: Number(r.komisi_platform),
      net_payout_restoran: Number(r.net_payout_restoran),
    }));

    return NextResponse.json({ ok: true, partners });
  } catch (error) {
    console.error("[GET /api/admin/partners] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar mitra aktif." },
      { status: 500 }
    );
  }
}
