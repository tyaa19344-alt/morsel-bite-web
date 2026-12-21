import { NextResponse, connection } from "next/server";
import { query } from "@/lib/db";

interface CategoryStatsRow {
  category_id: number;
  category_name: string;
  item_count: string;
  avg_discount: string | null;
}

export async function GET() {
  await connection();
  try {
    const res = await query<CategoryStatsRow>(`
      SELECT c.category_id,
             c.category_name,
             COUNT(m.item_id) FILTER (
               WHERE m.approval_status = 'approved'
                 AND m.is_available = TRUE
                 AND m.stock_quantity > 0
             ) AS item_count,
             COALESCE(
               ROUND(
                 AVG(m.discount_percent) FILTER (
                   WHERE m.approval_status = 'approved'
                     AND m.is_available = TRUE
                     AND m.stock_quantity > 0
                 ),
                 0
               ),
               0
             ) AS avg_discount
      FROM categories c
      LEFT JOIN menu_items m ON m.category_id = c.category_id
      GROUP BY c.category_id, c.category_name
      ORDER BY c.category_id
    `);

    return NextResponse.json({
      ok: true,
      categories: res.rows.map((r) => ({
        category_id: r.category_id,
        category_name: r.category_name,
        item_count: Number(r.item_count),
        avg_discount: Number(r.avg_discount ?? 0),
      })),
    });
  } catch (error) {
    console.error("[GET /api/categories] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal mengambil kategori." },
      { status: 500 }
    );
  }
}
