import crypto from "node:crypto";
import { NextResponse, connection, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import type { OrderType, PaymentMethod } from "@/lib/types";

const ALLOWED_PAYMENT_METHODS: PaymentMethod[] = [
  "cash",
  "transfer",
  "ewallet",
  "qris",
];

function generatePickupPin(): string {
  return String(crypto.randomInt(1000, 9999));
}

export async function GET() {
  await connection();
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan login." }, { status: 401 });
    }

    const ordersRes = await query(
      `SELECT o.order_id, o.tracking_code, o.mitra_id, mt.business_name,
              mt.address AS mitra_address, mt.city AS mitra_city,
              o.order_type, o.status, o.delivery_address, o.delivery_fee,
              o.platform_fee, o.net_mitra_payout, o.total_price,
              o.payment_method, o.pickup_pin, o.customer_note,
              o.rejection_reason, o.driver_name, o.driver_vehicle, o.created_at
       FROM orders o
       JOIN mitra mt ON mt.mitra_id = o.mitra_id
       WHERE o.customer_id = $1
       ORDER BY o.created_at DESC`,
      [user.user_id]
    );

    const orderIds = ordersRes.rows.map((r) => r.order_id as number);
    let itemsByOrder = new Map<number, unknown[]>();

    if (orderIds.length > 0) {
      const itemsRes = await query(
        `SELECT oi.order_id, oi.item_id, m.item_name, oi.quantity, oi.unit_price,
                m.original_price, c.category_name,
                r.review_id, r.rating, r.comment
         FROM order_items oi
         JOIN menu_items m ON m.item_id = oi.item_id
         JOIN categories c ON c.category_id = m.category_id
         LEFT JOIN reviews r ON r.order_id = oi.order_id AND r.item_id = oi.item_id
         WHERE oi.order_id = ANY($1::int[])
         ORDER BY oi.order_item_id`,
        [orderIds]
      );

      itemsByOrder = new Map();
      for (const row of itemsRes.rows) {
        const oid = row.order_id as number;
        const arr = itemsByOrder.get(oid) ?? [];
        arr.push({
          item_id: row.item_id,
          item_name: row.item_name,
          category_name: row.category_name,
          quantity: row.quantity,
          unit_price: Number(row.unit_price),
          original_price: Number(row.original_price),
          review: row.review_id
            ? {
                review_id: row.review_id,
                rating: row.rating,
                comment: row.comment,
              }
            : null,
        });
        itemsByOrder.set(oid, arr);
      }
    }

    const orders = ordersRes.rows.map((o) => ({
      ...o,
      delivery_fee: Number(o.delivery_fee),
      platform_fee: Number(o.platform_fee),
      net_mitra_payout: Number(o.net_mitra_payout),
      total_price: Number(o.total_price),
      items: itemsByOrder.get(o.order_id as number) ?? [],
    }));

    return NextResponse.json({ ok: true, orders });
  } catch (error) {
    console.error("[GET /api/orders] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil riwayat pesanan." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Silakan login untuk melakukan checkout." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      mitraId?: number;
      orderType?: OrderType;
      deliveryAddress?: string;
      deliverySpeed?: "regular" | "flash";
      paymentMethod?: PaymentMethod;
      customerNote?: string;
    };

    const mitraId = Number(body.mitraId);
    const orderType: OrderType =
      body.orderType === "delivery" ? "delivery" : "pickup";
    const deliveryAddress = (body.deliveryAddress ?? "").trim();
    const paymentMethod: PaymentMethod = ALLOWED_PAYMENT_METHODS.includes(
      body.paymentMethod as PaymentMethod
    )
      ? (body.paymentMethod as PaymentMethod)
      : "qris";
    const customerNote = (body.customerNote ?? "").trim() || null;

    if (!Number.isInteger(mitraId) || mitraId <= 0) {
      return NextResponse.json(
        { error: "Mitra tujuan tidak valid." },
        { status: 400 }
      );
    }

    if (orderType === "delivery" && !deliveryAddress) {
      return NextResponse.json(
        { error: "Alamat pengantaran wajib diisi untuk pesanan Delivery." },
        { status: 400 }
      );
    }

    const created = await withTransaction(async (client) => {
      const mitraRes = await client.query<{
        mitra_id: number;
        business_name: string;
        free_delivery: boolean;
        verification_status: string;
      }>(
        `SELECT mitra_id, business_name, free_delivery, verification_status
         FROM mitra WHERE mitra_id = $1`,
        [mitraId]
      );

      const mitra = mitraRes.rows[0];
      if (!mitra || mitra.verification_status !== "approved") {
        throw new Error("MITRA_UNAVAILABLE");
      }

      // Lock cart items and menu stock for this mitra
      const cartRes = await client.query<{
        cart_item_id: number;
        item_id: number;
        quantity: number;
        item_name: string;
        original_price: string;
        discount_percent: number;
        stock_quantity: number;
        is_available: boolean;
        approval_status: string;
      }>(
        `SELECT ci.cart_item_id, ci.item_id, ci.quantity, m.item_name,
                m.original_price, m.discount_percent, m.stock_quantity,
                m.is_available, m.approval_status
         FROM cart_items ci
         JOIN menu_items m ON m.item_id = ci.item_id
         WHERE ci.user_id = $1 AND m.mitra_id = $2
         FOR UPDATE OF m`,
        [user.user_id, mitraId]
      );

      if (cartRes.rows.length === 0) {
        throw new Error("EMPTY_CART");
      }

      let foodSubtotal = 0;
      const orderLines: Array<{
        item_id: number;
        quantity: number;
        unit_price: number;
      }> = [];

      for (const row of cartRes.rows) {
        if (!row.is_available || row.approval_status !== "approved") {
          throw new Error(`ITEM_UNAVAILABLE:${row.item_name}`);
        }
        if (row.stock_quantity < row.quantity) {
          throw new Error(
            `INSUFFICIENT_STOCK:${row.item_name}:${row.stock_quantity}`
          );
        }
        const unitPrice = Math.round(
          (Number(row.original_price) * (100 - row.discount_percent)) / 100
        );
        foodSubtotal += unitPrice * row.quantity;
        orderLines.push({
          item_id: row.item_id,
          quantity: row.quantity,
          unit_price: unitPrice,
        });
      }

      // Delivery & service fee logic matching Figma Checkout Pickup / Delivery
      let deliveryFee = 0;
      let serviceFee = 0;
      if (orderType === "delivery") {
        serviceFee = 3500;
        deliveryFee = body.deliverySpeed === "flash" ? 10000 : 0;
      }

      const platformFee = Math.round(foodSubtotal * 0.1);
      const netMitraPayout = Math.round(foodSubtotal * 0.9);
      const totalPrice = foodSubtotal + serviceFee + deliveryFee;
      const pickupPin = orderType === "pickup" ? generatePickupPin() : null;

      // Generate unique sequential tracking code MB-XXXX
      const maxRes = await client.query<{ next_num: string }>(
        `SELECT COALESCE(MAX(order_id), 0) + 1 AS next_num FROM orders`
      );
      const nextNum = Number(maxRes.rows[0].next_num);
      const suffix = String(nextNum).padStart(4, "0");
      const trackingCode = `MB-${suffix}`;

      const orderRes = await client.query<{
        order_id: number;
        tracking_code: string;
        pickup_pin: string | null;
      }>(
        `INSERT INTO orders (
           tracking_code, customer_id, mitra_id, order_type, status,
           delivery_address, delivery_fee, platform_fee, net_mitra_payout,
           total_price, payment_method, pickup_pin, customer_note
         )
         VALUES ($1, $2, $3, $4, 'ordered', $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING order_id, tracking_code, pickup_pin`,
        [
          trackingCode,
          user.user_id,
          mitraId,
          orderType,
          orderType === "delivery" ? deliveryAddress : null,
          deliveryFee,
          platformFee,
          netMitraPayout,
          totalPrice,
          paymentMethod,
          pickupPin,
          customerNote,
        ]
      );

      const orderId = orderRes.rows[0].order_id;

      for (const line of orderLines) {
        await client.query(
          `INSERT INTO order_items (order_id, item_id, quantity, unit_price)
           VALUES ($1, $2, $3, $4)`,
          [orderId, line.item_id, line.quantity, line.unit_price]
        );
        await client.query(
          `UPDATE menu_items
           SET stock_quantity = stock_quantity - $1
           WHERE item_id = $2`,
          [line.quantity, line.item_id]
        );
      }

      await client.query(
        `INSERT INTO order_status_history (order_id, status)
         VALUES ($1, 'ordered')`,
        [orderId]
      );

      await client.query(
        `DELETE FROM cart_items
         WHERE user_id = $1
           AND item_id IN (SELECT item_id FROM menu_items WHERE mitra_id = $2)`,
        [user.user_id, mitraId]
      );

      return {
        order_id: orderId,
        tracking_code: orderRes.rows[0].tracking_code,
        pickup_pin: orderRes.rows[0].pickup_pin,
        total_price: totalPrice,
        platform_fee: platformFee,
        net_mitra_payout: netMitraPayout,
      };
    });

    return NextResponse.json({ ok: true, order: created }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "EMPTY_CART") {
        return NextResponse.json(
          { error: "Keranjang untuk restoran ini kosong." },
          { status: 400 }
        );
      }
      if (error.message === "MITRA_UNAVAILABLE") {
        return NextResponse.json(
          { error: "Restoran tidak tersedia atau belum terverifikasi." },
          { status: 400 }
        );
      }
      if (error.message.startsWith("ITEM_UNAVAILABLE:")) {
        return NextResponse.json(
          { error: `Menu ${error.message.split(":")[1]} sudah tidak tersedia.` },
          { status: 400 }
        );
      }
      if (error.message.startsWith("INSUFFICIENT_STOCK:")) {
        const [, name, rem] = error.message.split(":");
        return NextResponse.json(
          { error: `Stok ${name} tidak mencukupi (tersisa ${rem} porsi).` },
          { status: 400 }
        );
      }
    }
    console.error("[POST /api/orders] Error:", error);
    return NextResponse.json(
      { error: "Gagal memproses checkout pesanan." },
      { status: 500 }
    );
  }
}
