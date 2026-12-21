import { NextResponse, connection, type NextRequest } from "next/server";
import { query } from "@/lib/db";

interface ReviewDetailRow {
  review_id: number;
  rating: number;
  comment: string | null;
  created_at: string;
  username: string;
  full_name: string | null;
}

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/menu/[itemId]">
) {
  await connection();
  try {
    const { itemId } = await ctx.params;
    const id = Number(itemId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { ok: false, error: "ID menu tidak valid." },
        { status: 400 }
      );
    }

    const [itemRes, reviewsRes] = await Promise.all([
      query(
        `SELECT m.item_id, m.item_name, m.description, m.original_price,
                m.discount_percent,
                ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS discounted_price,
                m.stock_quantity, m.pickup_start::text AS pickup_start,
                m.pickup_end::text AS pickup_end, m.image_url, m.is_available,
                m.approval_status, c.category_id, c.category_name,
                mt.mitra_id, mt.business_name, mt.address, mt.city,
                mt.open_time::text AS open_time, mt.close_time::text AS close_time,
                mt.free_delivery,
                COALESCE(ROUND(AVG(r.rating), 1), 0) AS rating,
                COUNT(r.review_id) AS review_count
         FROM menu_items m
         JOIN categories c ON c.category_id = m.category_id
         JOIN mitra mt ON mt.mitra_id = m.mitra_id
         LEFT JOIN reviews r ON r.item_id = m.item_id
         WHERE m.item_id = $1
         GROUP BY m.item_id, c.category_id, c.category_name, mt.mitra_id`,
        [id]
      ),
      query<ReviewDetailRow>(
        `SELECT r.review_id, r.rating, r.comment, r.created_at,
                u.username, u.full_name
         FROM reviews r
         JOIN users u ON u.user_id = r.user_id
         WHERE r.item_id = $1
         ORDER BY r.created_at DESC`,
        [id]
      ),
    ]);

    if (itemRes.rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Menu tidak ditemukan." },
        { status: 404 }
      );
    }

    const row = itemRes.rows[0];
    return NextResponse.json({
      ok: true,
      item: {
        ...row,
        original_price: Number(row.original_price),
        discounted_price: Number(row.discounted_price),
        rating: Number(row.rating),
        review_count: Number(row.review_count),
      },
      reviews: reviewsRes.rows,
    });
  } catch (error) {
    console.error("[GET /api/menu/[itemId]] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal mengambil detail menu." },
      { status: 500 }
    );
  }
}
