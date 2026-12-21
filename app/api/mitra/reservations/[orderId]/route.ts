import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { withTransaction } from "@/lib/db";

type MitraOrderAction =
  | "confirm"
  | "reject"
  | "dispatch"
  | "complete_pickup"
  | "complete_delivery";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/mitra/reservations/[orderId]">
) {
  const auth = await requireRole(["mitra"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const mitra = auth.user.mitra;
  if (!mitra) {
    return NextResponse.json(
      { error: "Profil restoran tidak ditemukan." },
      { status: 400 }
    );
  }

  try {
    const { orderId } = await ctx.params;
    const id = Number(orderId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID pesanan tidak valid." }, { status: 400 });
    }

    const body = (await request.json()) as {
      action?: MitraOrderAction;
      rejectionReason?: string;
      pickupPin?: string;
      driverName?: string;
      driverVehicle?: string;
    };

    const action = body.action;
    if (!action) {
      return NextResponse.json({ error: "Action wajib diisi." }, { status: 400 });
    }

    const newStatus = await withTransaction(async (client) => {
      const res = await client.query<{
        order_id: number;
        mitra_id: number;
        order_type: string;
        status: string;
        pickup_pin: string | null;
      }>(
        `SELECT order_id, mitra_id, order_type, status, pickup_pin
         FROM orders
         WHERE order_id = $1 AND mitra_id = $2
         FOR UPDATE`,
        [id, mitra.mitra_id]
      );

      const order = res.rows[0];
      if (!order) throw new Error("NOT_FOUND");

      if (action === "confirm") {
        if (order.status !== "ordered") {
          throw new Error("INVALID_TRANSITION:Hanya pesanan berstatus ordered yang dapat diterima.");
        }
        await client.query(
          "UPDATE orders SET status = 'prepared' WHERE order_id = $1",
          [order.order_id]
        );
        await client.query(
          "INSERT INTO order_status_history (order_id, status) VALUES ($1, 'prepared')",
          [order.order_id]
        );
        return "prepared";
      }

      if (action === "reject") {
        if (order.status !== "ordered" && order.status !== "prepared") {
          throw new Error("INVALID_TRANSITION:Pesanan ini tidak dapat ditolak lagi.");
        }
        const reason = (body.rejectionReason ?? "").trim();
        if (!reason) {
          throw new Error("MISSING_REASON");
        }
        await client.query(
          `UPDATE orders
           SET status = 'declined',
               rejection_reason = $1,
               platform_fee = 0,
               net_mitra_payout = 0
           WHERE order_id = $2`,
          [reason, order.order_id]
        );
        await client.query(
          "INSERT INTO order_status_history (order_id, status) VALUES ($1, 'declined')",
          [order.order_id]
        );
        // Restore stock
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
        return "declined";
      }

      if (action === "complete_pickup") {
        if (order.order_type !== "pickup") {
          throw new Error("INVALID_TRANSITION:Pesanan ini bertipe delivery, bukan pickup.");
        }
        if (order.status !== "prepared") {
          throw new Error("INVALID_TRANSITION:Konfirmasi pesanan terlebih dahulu sebelum verifikasi PIN pickup.");
        }
        const inputPin = (body.pickupPin ?? "").trim();
        if (!inputPin || (order.pickup_pin && inputPin !== order.pickup_pin)) {
          throw new Error("INVALID_PIN");
        }
        await client.query(
          "UPDATE orders SET status = 'picked_up' WHERE order_id = $1",
          [order.order_id]
        );
        await client.query(
          "INSERT INTO order_status_history (order_id, status) VALUES ($1, 'picked_up')",
          [order.order_id]
        );
        return "picked_up";
      }

      if (action === "dispatch") {
        if (order.order_type !== "delivery") {
          throw new Error("INVALID_TRANSITION:Pesanan pickup tidak membutuhkan kurir.");
        }
        if (order.status !== "prepared") {
          throw new Error("INVALID_TRANSITION:Konfirmasi pesanan terlebih dahulu sebelum kirim kurir.");
        }
        const driverName = (body.driverName ?? "").trim();
        const driverVehicle = (body.driverVehicle ?? "").trim();
        if (!driverName) {
          throw new Error("MISSING_DRIVER");
        }
        await client.query(
          `UPDATE orders
           SET status = 'on_delivery',
               driver_name = $1,
               driver_vehicle = $2
           WHERE order_id = $3`,
          [driverName, driverVehicle || "Motor Kurir", order.order_id]
        );
        await client.query(
          "INSERT INTO order_status_history (order_id, status) VALUES ($1, 'on_delivery')",
          [order.order_id]
        );
        return "on_delivery";
      }

      if (action === "complete_delivery") {
        if (order.order_type !== "delivery" || order.status !== "on_delivery") {
          throw new Error("INVALID_TRANSITION:Pesanan belum dalam status on_delivery.");
        }
        await client.query(
          "UPDATE orders SET status = 'arrived' WHERE order_id = $1",
          [order.order_id]
        );
        await client.query(
          "INSERT INTO order_status_history (order_id, status) VALUES ($1, 'arrived')",
          [order.order_id]
        );
        return "arrived";
      }

      throw new Error("UNKNOWN_ACTION");
    });

    return NextResponse.json({ ok: true, status: newStatus });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "NOT_FOUND") {
        return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
      }
      if (error.message === "MISSING_REASON") {
        return NextResponse.json(
          { error: "Alasan penolakan (rejection reason) wajib diisi." },
          { status: 400 }
        );
      }
      if (error.message === "INVALID_PIN") {
        return NextResponse.json(
          { error: "PIN Pickup tidak cocok! Mohon cek kembali 4 digit PIN pelanggan." },
          { status: 400 }
        );
      }
      if (error.message === "MISSING_DRIVER") {
        return NextResponse.json(
          { error: "Nama kurir pengantar wajib diisi." },
          { status: 400 }
        );
      }
      if (error.message.startsWith("INVALID_TRANSITION:")) {
        return NextResponse.json(
          { error: error.message.replace("INVALID_TRANSITION:", "") },
          { status: 400 }
        );
      }
    }
    console.error("[PATCH /api/mitra/reservations/[orderId]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status pesanan." },
      { status: 500 }
    );
  }
}
