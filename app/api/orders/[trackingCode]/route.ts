import { NextResponse, connection, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/orders/[trackingCode]">
) {
  await connection();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan login." }, { status: 401 });
    }

    const { trackingCode } = await ctx.params;
    const orderRes = await query(
      `SELECT o.order_id, o.tracking_code, o.customer_id, o.mitra_id,
              u.full_name AS customer_name, u.username AS customer_username,
              mt.business_name, mt.address AS mitra_address, mt.city AS mitra_city,
              mt.open_time::text AS open_time, mt.close_time::text AS close_time,
              o.order_type, o.status, o.delivery_address, o.delivery_fee,
              o.platform_fee, o.net_mitra_payout, o.total_price,
              o.payment_method, o.pickup_pin, o.customer_note,
              o.rejection_reason, o.driver_name, o.driver_vehicle, o.created_at
       FROM orders o
       JOIN users u ON u.user_id = o.customer_id
       JOIN mitra mt ON mt.mitra_id = o.mitra_id
       WHERE UPPER(o.tracking_code) = UPPER($1)
       LIMIT 1`,
      [trackingCode]
    );

    const order = orderRes.rows[0];
    if (!order) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const isOwner = order.customer_id === user.user_id;
    const isMitraOwner = user.mitra?.mitra_id === order.mitra_id;
    if (!isOwner && !isMitraOwner && user.role !== "admin") {
      return NextResponse.json(
        { error: "Tidak memiliki akses ke pesanan ini." },
        { status: 403 }
      );
    }

    const [itemsRes, historyRes] = await Promise.all([
      query(
        `SELECT oi.order_item_id, oi.item_id, m.item_name, m.original_price,
                c.category_name, oi.quantity, oi.unit_price,
                r.review_id, r.rating, r.comment, r.created_at AS review_created_at
         FROM order_items oi
         JOIN menu_items m ON m.item_id = oi.item_id
         JOIN categories c ON c.category_id = m.category_id
         LEFT JOIN reviews r ON r.order_id = oi.order_id AND r.item_id = oi.item_id
         WHERE oi.order_id = $1
         ORDER BY oi.order_item_id`,
        [order.order_id]
      ),
      query(
        `SELECT history_id, status, changed_at
         FROM order_status_history
         WHERE order_id = $1
         ORDER BY changed_at ASC`,
        [order.order_id]
      ),
    ]);

    let totalSavings = 0;
    let totalPortions = 0;
    const items = itemsRes.rows.map((r) => {
      const unitPrice = Number(r.unit_price);
      const origPrice = Number(r.original_price);
      totalPortions += Number(r.quantity);
      totalSavings += Math.max(0, (origPrice - unitPrice) * Number(r.quantity));
      return {
        order_item_id: r.order_item_id,
        item_id: r.item_id,
        item_name: r.item_name,
        category_name: r.category_name,
        quantity: r.quantity,
        unit_price: unitPrice,
        original_price: origPrice,
        subtotal: unitPrice * Number(r.quantity),
        review: r.review_id
          ? {
              review_id: r.review_id,
              rating: r.rating,
              comment: r.comment,
              created_at: r.review_created_at,
            }
          : null,
      };
    });

    return NextResponse.json({
      ok: true,
      order: {
        ...order,
        delivery_fee: Number(order.delivery_fee),
        platform_fee: Number(order.platform_fee),
        net_mitra_payout: Number(order.net_mitra_payout),
        total_price: Number(order.total_price),
        total_savings: totalSavings,
        total_portions: totalPortions,
        items,
        history: historyRes.rows,
      },
    });
  } catch (error) {
    console.error("[GET /api/orders/[trackingCode]] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil detail pesanan." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/orders/[trackingCode]">
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan login." }, { status: 401 });
    }

    const { trackingCode } = await ctx.params;
    const body = (await request.json()) as { action?: string };
    if (body.action !== "cancel") {
      return NextResponse.json({ error: "Aksi tidak didukung." }, { status: 400 });
    }

    await withTransaction(async (client) => {
      const orderRes = await client.query<{
        order_id: number;
        customer_id: number;
        status: string;
      }>(
        `SELECT order_id, customer_id, status
         FROM orders
         WHERE UPPER(tracking_code) = UPPER($1)
         FOR UPDATE`,
        [trackingCode]
      );

      const order = orderRes.rows[0];
      if (!order) throw new Error("NOT_FOUND");
      if (order.customer_id !== user.user_id && user.role !== "admin") {
        throw new Error("FORBIDDEN");
      }
      if (order.status !== "ordered") {
        throw new Error("CANNOT_CANCEL");
      }

      await client.query(
        `UPDATE orders
         SET status = 'cancelled', platform_fee = 0, net_mitra_payout = 0
         WHERE order_id = $1`,
        [order.order_id]
      );

      await client.query(
        `INSERT INTO order_status_history (order_id, status)
         VALUES ($1, 'cancelled')`,
        [order.order_id]
      );

      // Restore menu stock
      const items = await client.query<{ item_id: number; quantity: number }>(
        "SELECT item_id, quantity FROM order_items WHERE order_id = $1",
        [order.order_id]
      );
      for (const line of items.rows) {
        await client.query(
          "UPDATE menu_items SET stock_quantity = stock_quantity + $1 WHERE item_id = $2",
          [line.quantity, line.item_id]
        );
      }
    });

    return NextResponse.json({ ok: true, status: "cancelled" });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "NOT_FOUND") {
        return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
      }
      if (error.message === "FORBIDDEN") {
        return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
      }
      if (error.message === "CANNOT_CANCEL") {
        return NextResponse.json(
          { error: "Pesanan yang sudah diproses tidak dapat dibatalkan." },
          { status: 400 }
        );
      }
    }
    console.error("[PATCH /api/orders/[trackingCode]] Error:", error);
    return NextResponse.json(
      { error: "Gagal membatalkan pesanan." },
      { status: 500 }
    );
  }
}
