import { NextResponse, connection } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  await connection();
  try {
    const res = await query(`
      SELECT mt.mitra_id,
             mt.business_name,
             mt.address,
             mt.city,
             mt.free_delivery,
             mt.open_time::text AS open_time,
             mt.close_time::text AS close_time,
             COUNT(m.item_id) FILTER (
               WHERE m.approval_status = 'approved'
                 AND m.is_available = TRUE
                 AND m.stock_quantity > 0
             ) AS active_items
      FROM mitra mt
      LEFT JOIN menu_items m ON m.mitra_id = mt.mitra_id
      WHERE mt.verification_status = 'approved'
      GROUP BY mt.mitra_id
      ORDER BY mt.mitra_id ASC
    `);

    return NextResponse.json({
      ok: true,
      stores: res.rows.map((s) => ({
        ...s,
        active_items: Number(s.active_items),
      })),
    });
  } catch (error) {
    console.error("[GET /api/stores] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal mengambil daftar restoran mitra." },
      { status: 500 }
    );
  }
}
