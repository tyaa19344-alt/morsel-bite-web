import { NextResponse, connection, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

interface CartRow {
  cart_item_id: number;
  item_id: number;
  quantity: number;
  item_name: string;
  description: string | null;
  original_price: string;
  discount_percent: number;
  unit_price: string;
  stock_quantity: number;
  pickup_start: string | null;
  pickup_end: string | null;
  image_url: string | null;
  is_available: boolean;
  category_name: string;
  mitra_id: number;
  business_name: string;
  mitra_address: string | null;
  mitra_city: string | null;
  mitra_phone: string | null;
  open_time: string | null;
  close_time: string | null;
  free_delivery: boolean;
  avg_rating: string | null;
  review_count: string;
}

export async function GET() {
  await connection();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: true, groups: [], totalItems: 0 });
    }

    const res = await query<CartRow>(
      `SELECT ci.cart_item_id, ci.item_id, ci.quantity,
              m.item_name, m.description, m.original_price, m.discount_percent,
              ROUND(m.original_price * (100 - m.discount_percent) / 100.0, 0) AS unit_price,
              m.stock_quantity, m.pickup_start::text AS pickup_start,
              m.pickup_end::text AS pickup_end, m.image_url, m.is_available,
              c.category_name, mt.mitra_id, mt.business_name,
              mt.address AS mitra_address, mt.city AS mitra_city,
              u.phone_number AS mitra_phone,
              mt.open_time::text AS open_time, mt.close_time::text AS close_time,
              mt.free_delivery,
              COALESCE(rv.avg_rating, 4.5) AS avg_rating,
              COALESCE(rv.review_count, 0) AS review_count
       FROM cart_items ci
       JOIN menu_items m ON m.item_id = ci.item_id
       JOIN categories c ON c.category_id = m.category_id
       JOIN mitra mt ON mt.mitra_id = m.mitra_id
       LEFT JOIN users u ON u.user_id = mt.user_id
       LEFT JOIN (
         SELECT mi.mitra_id,
                ROUND(AVG(r.rating)::numeric, 1) AS avg_rating,
                COUNT(r.review_id) AS review_count
         FROM reviews r
         JOIN menu_items mi ON mi.item_id = r.item_id
         GROUP BY mi.mitra_id
       ) rv ON rv.mitra_id = mt.mitra_id
       WHERE ci.user_id = $1
       ORDER BY mt.mitra_id, ci.added_at DESC`,
      [user.user_id]
    );

    const groupMap = new Map<
      number,
      {
        mitra_id: number;
        business_name: string;
        mitra_address: string | null;
        mitra_city: string | null;
        mitra_phone: string | null;
        open_time: string | null;
        close_time: string | null;
        free_delivery: boolean;
        avg_rating: number;
        review_count: number;
        originalSubtotal: number;
        subtotal: number;
        totalSavings: number;
        itemCount: number;
        items: Array<{
          cart_item_id: number;
          item_id: number;
          quantity: number;
          item_name: string;
          description: string | null;
          category_name: string;
          original_price: number;
          discount_percent: number;
          unit_price: number;
          subtotal: number;
          stock_quantity: number;
          pickup_start: string | null;
          pickup_end: string | null;
          image_url: string | null;
          is_available: boolean;
        }>;
      }
    >();

    let totalItems = 0;

    for (const r of res.rows) {
      const unitPrice = Number(r.unit_price);
      const originalPrice = Number(r.original_price);
      const lineOriginal = originalPrice * r.quantity;
      const lineSubtotal = unitPrice * r.quantity;
      const lineSavings = Math.max(0, lineOriginal - lineSubtotal);
      totalItems += r.quantity;

      if (!groupMap.has(r.mitra_id)) {
        groupMap.set(r.mitra_id, {
          mitra_id: r.mitra_id,
          business_name: r.business_name,
          mitra_address: r.mitra_address,
          mitra_city: r.mitra_city,
          mitra_phone: r.mitra_phone,
          open_time: r.open_time,
          close_time: r.close_time,
          free_delivery: r.free_delivery,
          avg_rating: Number(r.avg_rating ?? 4.5),
          review_count: Number(r.review_count ?? 0),
          originalSubtotal: 0,
          subtotal: 0,
          totalSavings: 0,
          itemCount: 0,
          items: [],
        });
      }

      const group = groupMap.get(r.mitra_id)!;
      group.originalSubtotal += lineOriginal;
      group.subtotal += lineSubtotal;
      group.totalSavings += lineSavings;
      group.itemCount += r.quantity;
      group.items.push({
        cart_item_id: r.cart_item_id,
        item_id: r.item_id,
        quantity: r.quantity,
        item_name: r.item_name,
        description: r.description,
        category_name: r.category_name,
        original_price: originalPrice,
        discount_percent: r.discount_percent,
        unit_price: unitPrice,
        subtotal: lineSubtotal,
        stock_quantity: r.stock_quantity,
        pickup_start: r.pickup_start,
        pickup_end: r.pickup_end,
        image_url: r.image_url,
        is_available: r.is_available,
      });
    }

    return NextResponse.json({
      ok: true,
      groups: Array.from(groupMap.values()),
      totalItems,
    });
  } catch (error) {
    console.error("[GET /api/cart] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Gagal memuat keranjang." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan login untuk menambahkan menu ke keranjang." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as { itemId?: number; quantity?: number };
    const itemId = Number(body.itemId);
    const addQty = Math.max(1, Number(body.quantity ?? 1));

    if (!Number.isInteger(itemId) || itemId <= 0) {
      return NextResponse.json(
        { error: "ID menu tidak valid." },
        { status: 400 }
      );
    }

    const itemCheck = await query<{
      stock_quantity: number;
      is_available: boolean;
      approval_status: string;
      item_name: string;
    }>(
      `SELECT stock_quantity, is_available, approval_status, item_name
       FROM menu_items WHERE item_id = $1`,
      [itemId]
    );

    const item = itemCheck.rows[0];
    if (!item || !item.is_available || item.approval_status !== "approved") {
      return NextResponse.json(
        { error: "Menu ini sedang tidak tersedia." },
        { status: 400 }
      );
    }

    const existingCart = await query<{ quantity: number }>(
      "SELECT quantity FROM cart_items WHERE user_id = $1 AND item_id = $2",
      [user.user_id, itemId]
    );
    const currentQty = existingCart.rows[0]?.quantity ?? 0;

    if (currentQty + addQty > item.stock_quantity) {
      return NextResponse.json(
        {
          error: `Stok ${item.item_name} tersisa ${item.stock_quantity} porsi.`,
        },
        { status: 400 }
      );
    }

    const upsert = await query<{ cart_item_id: number; quantity: number }>(
      `INSERT INTO cart_items (user_id, item_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, item_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity
       RETURNING cart_item_id, quantity`,
      [user.user_id, itemId, addQty]
    );

    return NextResponse.json(
      {
        ok: true,
        cartItem: upsert.rows[0],
        message: `${item.item_name} ditambahkan ke keranjang.`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/cart] Error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan item ke keranjang." },
      { status: 500 }
    );
  }
}
