import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/cart/[cartItemId]">
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { cartItemId } = await ctx.params;
    const id = Number(cartItemId);
    const body = (await request.json()) as { quantity?: number };
    const quantity = Number(body.quantity);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      await query(
        "DELETE FROM cart_items WHERE cart_item_id = $1 AND user_id = $2",
        [id, user.user_id]
      );
      return NextResponse.json({ ok: true, deleted: true });
    }

    const check = await query<{ stock_quantity: number; item_name: string }>(
      `SELECT m.stock_quantity, m.item_name
       FROM cart_items ci
       JOIN menu_items m ON m.item_id = ci.item_id
       WHERE ci.cart_item_id = $1 AND ci.user_id = $2`,
      [id, user.user_id]
    );

    if (check.rows.length === 0) {
      return NextResponse.json(
        { error: "Item keranjang tidak ditemukan." },
        { status: 404 }
      );
    }

    if (quantity > check.rows[0].stock_quantity) {
      return NextResponse.json(
        {
          error: `Maksimal stok ${check.rows[0].item_name} adalah ${check.rows[0].stock_quantity} porsi.`,
        },
        { status: 400 }
      );
    }

    await query(
      "UPDATE cart_items SET quantity = $1 WHERE cart_item_id = $2 AND user_id = $3",
      [quantity, id, user.user_id]
    );

    return NextResponse.json({ ok: true, quantity });
  } catch (error) {
    console.error("[PATCH /api/cart/[cartItemId]] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengubah jumlah keranjang." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/cart/[cartItemId]">
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { cartItemId } = await ctx.params;
    const id = Number(cartItemId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
    }

    await query(
      "DELETE FROM cart_items WHERE cart_item_id = $1 AND user_id = $2",
      [id, user.user_id]
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[DELETE /api/cart/[cartItemId]] Error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus item keranjang." },
      { status: 500 }
    );
  }
}
