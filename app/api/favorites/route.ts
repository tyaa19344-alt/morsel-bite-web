import { NextResponse, connection, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

interface FavoriteRow {
  item_id: number;
  added_at: string;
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
  category_name: string;
  mitra_id: number;
  business_name: string;
  free_delivery: boolean;
}

export async function GET() {
  await connection();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: true, favorites: [], itemIds: [] });
    }

    const res = await query<FavoriteRow>(
      `SELECT f.item_id, f.added_at, m.item_name, m.description,
              m.original_price, m.discount_percent,
              ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS discounted_price,
              m.stock_quantity, m.pickup_start::text AS pickup_start,
              m.pickup_end::text AS pickup_end, m.image_url, m.is_available,
              c.category_name, mt.mitra_id, mt.business_name, mt.free_delivery
       FROM favorites f
       JOIN menu_items m ON m.item_id = f.item_id
       JOIN categories c ON c.category_id = m.category_id
       JOIN mitra mt ON mt.mitra_id = m.mitra_id
       WHERE f.user_id = $1
       ORDER BY f.added_at DESC`,
      [user.user_id]
    );

    const favorites = res.rows.map((r) => ({
      ...r,
      original_price: Number(r.original_price),
      discounted_price: Number(r.discounted_price),
    }));

    return NextResponse.json({
      ok: true,
      favorites,
      itemIds: favorites.map((f) => f.item_id),
    });
  } catch (error) {
    console.error("[GET /api/favorites] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memuat daftar favorit." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan login untuk menyimpan favorit." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as { itemId?: number };
    const itemId = Number(body.itemId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return NextResponse.json(
        { error: "ID menu tidak valid." },
        { status: 400 }
      );
    }

    const existing = await query<{ item_id: number }>(
      "SELECT item_id FROM favorites WHERE user_id = $1 AND item_id = $2",
      [user.user_id, itemId]
    );

    if (existing.rows.length > 0) {
      await query(
        "DELETE FROM favorites WHERE user_id = $1 AND item_id = $2",
        [user.user_id, itemId]
      );
      return NextResponse.json({ ok: true, favorited: false, itemId });
    }

    await query(
      "INSERT INTO favorites (user_id, item_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [user.user_id, itemId]
    );
    return NextResponse.json({ ok: true, favorited: true, itemId });
  } catch (error) {
    console.error("[POST /api/favorites] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengubah status favorit." },
      { status: 500 }
    );
  }
}
