import { NextResponse, connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";

export async function GET() {
  await connection();
  const auth = await requireRole(["mitra", "admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const mitra = auth.user.mitra;
  if (!mitra) {
    return NextResponse.json(
      { error: "Akun ini tidak memiliki profil restoran mitra." },
      { status: 400 }
    );
  }

  try {
    const ordersRes = await query(
      `SELECT o.order_id, o.tracking_code, o.order_type, o.status,
              o.delivery_address, o.delivery_fee, o.platform_fee,
              o.net_mitra_payout, o.total_price, o.payment_method,
              o.pickup_pin, o.customer_note, o.rejection_reason,
              o.driver_name, o.driver_vehicle, o.created_at,
              u.full_name AS customer_name, u.username AS customer_username,
              u.phone_number AS customer_phone
       FROM orders o
       JOIN users u ON u.user_id = o.customer_id
       WHERE o.mitra_id = $1
       ORDER BY CASE o.status
                  WHEN 'ordered' THEN 0
                  WHEN 'prepared' THEN 1
                  WHEN 'on_delivery' THEN 2
                  ELSE 3
                END, o.created_at DESC`,
      [mitra.mitra_id]
    );

    const orderIds = ordersRes.rows.map((r) => r.order_id as number);
    const itemsMap = new Map<number, unknown[]>();
    const historyMap = new Map<number, unknown[]>();

    if (orderIds.length > 0) {
      const [itemsRes, histRes] = await Promise.all([
        query(
          `SELECT oi.order_id, oi.item_id, m.item_name, c.category_name,
                  oi.quantity, oi.unit_price, m.image_url,
                  m.pickup_start::text AS pickup_start,
                  m.pickup_end::text AS pickup_end,
                  r.rating, r.comment
           FROM order_items oi
           JOIN menu_items m ON m.item_id = oi.item_id
           JOIN categories c ON c.category_id = m.category_id
           LEFT JOIN reviews r ON r.order_id = oi.order_id AND r.item_id = oi.item_id
           WHERE oi.order_id = ANY($1::int[])
           ORDER BY oi.order_item_id`,
          [orderIds]
        ),
        query(
          `SELECT order_id, status, changed_at
           FROM order_status_history
           WHERE order_id = ANY($1::int[])
           ORDER BY changed_at ASC`,
          [orderIds]
        ),
      ]);

      for (const r of itemsRes.rows) {
        const oid = r.order_id as number;
        const arr = itemsMap.get(oid) ?? [];
        arr.push({
          item_id: r.item_id,
          item_name: r.item_name,
          category_name: r.category_name,
          quantity: r.quantity,
          unit_price: Number(r.unit_price),
          image_url: r.image_url,
          pickup_start: r.pickup_start,
          pickup_end: r.pickup_end,
          review: r.rating ? { rating: r.rating, comment: r.comment } : null,
        });
        itemsMap.set(oid, arr);
      }

      for (const h of histRes.rows) {
        const oid = h.order_id as number;
        const arr = historyMap.get(oid) ?? [];
        arr.push({ status: h.status, changed_at: h.changed_at });
        historyMap.set(oid, arr);
      }
    }

    const counts = {
      pending: 0,
      confirmed: 0,
      on_delivery: 0,
      completed: 0,
      rejected: 0,
      total: ordersRes.rows.length,
    };

    const reservations = ordersRes.rows.map((o) => {
      if (o.status === "ordered") counts.pending++;
      else if (o.status === "prepared") counts.confirmed++;
      else if (o.status === "on_delivery") counts.on_delivery++;
      else if (o.status === "picked_up" || o.status === "arrived") counts.completed++;
      else if (o.status === "declined" || o.status === "cancelled") counts.rejected++;

      return {
        ...o,
        delivery_fee: Number(o.delivery_fee),
        platform_fee: Number(o.platform_fee),
        net_mitra_payout: Number(o.net_mitra_payout),
        total_price: Number(o.total_price),
        items: itemsMap.get(o.order_id as number) ?? [],
        history: historyMap.get(o.order_id as number) ?? [],
      };
    });

    return NextResponse.json({ ok: true, counts, reservations });
  } catch (error) {
    console.error("[GET /api/mitra/reservations] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar reservasi." },
      { status: 500 }
    );
  }
}
