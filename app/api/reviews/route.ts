import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan login untuk memberi ulasan." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      orderId?: number;
      itemId?: number;
      rating?: number;
      comment?: string;
    };

    const orderId = Number(body.orderId);
    const itemId = Number(body.itemId);
    const rating = Number(body.rating);
    const comment = (body.comment ?? "").trim() || null;

    if (
      !Number.isInteger(orderId) ||
      !Number.isInteger(itemId) ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return NextResponse.json(
        { error: "Rating wajib antara 1 hingga 5 bintang." },
        { status: 400 }
      );
    }

    const check = await query<{ customer_id: number; status: string }>(
      `SELECT o.customer_id, o.status
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.order_id
       WHERE o.order_id = $1 AND oi.item_id = $2
       LIMIT 1`,
      [orderId, itemId]
    );

    const row = check.rows[0];
    if (!row) {
      return NextResponse.json(
        { error: "Item pesanan tidak ditemukan." },
        { status: 404 }
      );
    }
    if (row.customer_id !== user.user_id) {
      return NextResponse.json(
        { error: "Anda hanya bisa mengulas pesanan milik sendiri." },
        { status: 403 }
      );
    }
    if (row.status !== "picked_up" && row.status !== "arrived") {
      return NextResponse.json(
        { error: "Ulasan hanya dapat dikirim setelah pesanan selesai." },
        { status: 400 }
      );
    }

    const res = await query(
      `INSERT INTO reviews (order_id, user_id, item_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (order_id, item_id)
       DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment
       RETURNING review_id, rating, comment, created_at`,
      [orderId, user.user_id, itemId, rating, comment]
    );

    return NextResponse.json(
      { ok: true, review: res.rows[0] },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/reviews] Error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan ulasan." },
      { status: 500 }
    );
  }
}
