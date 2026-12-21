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
      { error: "Profil mitra tidak ditemukan." },
      { status: 400 }
    );
  }

  try {
    const [summaryRes, topItemsRes, ledgerRes] = await Promise.all([
      query(
        `SELECT
           COUNT(*) FILTER (WHERE status NOT IN ('declined', 'cancelled')) AS valid_orders,
           COUNT(*) FILTER (WHERE status IN ('picked_up', 'arrived')) AS settled_orders,
           COUNT(*) FILTER (WHERE status IN ('declined', 'cancelled')) AS cancelled_orders,
           COALESCE(SUM(total_price - delivery_fee) FILTER (WHERE status NOT IN ('declined', 'cancelled')), 0) AS gross_sales,
           COALESCE(SUM(platform_fee) FILTER (WHERE status NOT IN ('declined', 'cancelled')), 0) AS platform_fee,
           COALESCE(SUM(net_mitra_payout) FILTER (WHERE status NOT IN ('declined', 'cancelled')), 0) AS net_payout,
           COALESCE(SUM(net_mitra_payout) FILTER (WHERE status IN ('picked_up', 'arrived')), 0) AS available_payout
         FROM orders
         WHERE mitra_id = $1`,
        [mitra.mitra_id]
      ),
      query(
        `SELECT m.item_id, m.item_name,
                SUM(oi.quantity) AS portions_sold,
                SUM(oi.quantity * oi.unit_price) AS gross_revenue
         FROM order_items oi
         JOIN orders o ON o.order_id = oi.order_id
         JOIN menu_items m ON m.item_id = oi.item_id
         WHERE o.mitra_id = $1 AND o.status NOT IN ('declined', 'cancelled')
         GROUP BY m.item_id, m.item_name
         ORDER BY gross_revenue DESC
         LIMIT 6`,
        [mitra.mitra_id]
      ),
      query(
        `SELECT o.order_id, o.tracking_code, o.order_type, o.status,
                o.payment_method, o.delivery_fee, o.platform_fee,
                o.net_mitra_payout, o.total_price,
                (o.total_price - o.delivery_fee) AS gross_food,
                o.created_at, u.full_name AS customer_name,
                STRING_AGG(oi.quantity || 'x ' || m.item_name, ', ' ORDER BY oi.order_item_id) AS item_summary
         FROM orders o
         JOIN users u ON u.user_id = o.customer_id
         LEFT JOIN order_items oi ON oi.order_id = o.order_id
         LEFT JOIN menu_items m ON m.item_id = oi.item_id
         WHERE o.mitra_id = $1
         GROUP BY o.order_id, u.full_name
         ORDER BY o.created_at DESC`,
        [mitra.mitra_id]
      ),
    ]);

    const s = summaryRes.rows[0];
    return NextResponse.json({
      ok: true,
      mitra,
      summary: {
        valid_orders: Number(s.valid_orders),
        settled_orders: Number(s.settled_orders),
        cancelled_orders: Number(s.cancelled_orders),
        gross_sales: Number(s.gross_sales),
        platform_fee: Number(s.platform_fee),
        net_payout: Number(s.net_payout),
        available_payout: Number(s.available_payout),
      },
      topItems: topItemsRes.rows.map((r) => ({
        item_id: r.item_id,
        item_name: r.item_name,
        portions_sold: Number(r.portions_sold),
        gross_revenue: Number(r.gross_revenue),
      })),
      transactions: ledgerRes.rows.map((r) => ({
        ...r,
        gross_food: Number(r.gross_food),
        delivery_fee: Number(r.delivery_fee),
        platform_fee: Number(r.platform_fee),
        net_mitra_payout: Number(r.net_mitra_payout),
        total_price: Number(r.total_price),
      })),
    });
  } catch (error) {
    console.error("[GET /api/mitra/finance] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil laporan keuangan mitra." },
      { status: 500 }
    );
  }
}
