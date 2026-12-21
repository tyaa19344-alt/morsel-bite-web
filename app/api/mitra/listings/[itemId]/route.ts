import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";
import { validateMenuImageUrl } from "@/lib/food-visuals";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/mitra/listings/[itemId]">
) {
  const auth = await requireRole(["mitra"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const mitra = auth.user.mitra;
  if (!mitra) {
    return NextResponse.json({ error: "Profil mitra tidak ditemukan." }, { status: 400 });
  }

  try {
    const { itemId } = await ctx.params;
    const id = Number(itemId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID menu tidak valid." }, { status: 400 });
    }

    const existing = await query<{ item_id: number; approval_status: string }>(
      "SELECT item_id, approval_status FROM menu_items WHERE item_id = $1 AND mitra_id = $2",
      [id, mitra.mitra_id]
    );
    if (existing.rows.length === 0) {
      return NextResponse.json({ error: "Menu tidak ditemukan." }, { status: 404 });
    }

    const body = (await request.json()) as {
      category_id?: number;
      item_name?: string;
      description?: string;
      original_price?: number;
      discount_percent?: number;
      stock_quantity?: number;
      pickup_start?: string;
      pickup_end?: string;
      image_url?: string | null;
      is_available?: boolean;
      resubmit?: boolean;
    };

    const sets: string[] = [];
    const params: unknown[] = [];

    if (body.item_name !== undefined && body.item_name.trim()) {
      params.push(body.item_name.trim());
      sets.push(`item_name = $${params.length}`);
    }
    if (body.description !== undefined) {
      params.push(body.description.trim() || null);
      sets.push(`description = $${params.length}`);
    }
    if (body.category_id !== undefined && Number.isInteger(Number(body.category_id))) {
      params.push(Number(body.category_id));
      sets.push(`category_id = $${params.length}`);
    }
    if (body.original_price !== undefined) {
      const p = Number(body.original_price);
      if (!Number.isFinite(p) || p < 0) {
        return NextResponse.json({ error: "Harga tidak valid." }, { status: 400 });
      }
      params.push(p);
      sets.push(`original_price = $${params.length}`);
    }
    if (body.discount_percent !== undefined) {
      const d = Number(body.discount_percent);
      if (!Number.isInteger(d) || d < 0 || d > 100) {
        return NextResponse.json({ error: "Diskon harus 0–100%." }, { status: 400 });
      }
      params.push(d);
      sets.push(`discount_percent = $${params.length}`);
    }
    if (body.stock_quantity !== undefined) {
      const s = Number(body.stock_quantity);
      if (!Number.isInteger(s) || s < 0) {
        return NextResponse.json({ error: "Stok minimal 0." }, { status: 400 });
      }
      params.push(s);
      sets.push(`stock_quantity = $${params.length}`);
    }
    if (body.pickup_start !== undefined) {
      params.push(body.pickup_start || null);
      sets.push(`pickup_start = $${params.length}`);
    }
    if (body.pickup_end !== undefined) {
      params.push(body.pickup_end || null);
      sets.push(`pickup_end = $${params.length}`);
    }
    if (body.image_url !== undefined) {
      const validatedImg = validateMenuImageUrl(body.image_url);
      if (!validatedImg.ok) {
        return NextResponse.json({ error: validatedImg.error }, { status: 400 });
      }
      params.push(validatedImg.value);
      sets.push(`image_url = $${params.length}`);
    }
    if (body.is_available !== undefined) {
      params.push(Boolean(body.is_available));
      sets.push(`is_available = $${params.length}`);
    }
    if (body.resubmit && existing.rows[0].approval_status === "rejected") {
      sets.push(`approval_status = 'pending'`, `rejection_reason = NULL`);
    }

    if (sets.length === 0) {
      return NextResponse.json({ error: "Tidak ada perubahan dikirim." }, { status: 400 });
    }

    params.push(id, mitra.mitra_id);
    const updated = await query(
      `UPDATE menu_items
       SET ${sets.join(", ")}
       WHERE item_id = $${params.length - 1} AND mitra_id = $${params.length}
       RETURNING item_id, item_name, stock_quantity, image_url, is_available, approval_status`,
      params
    );

    return NextResponse.json({ ok: true, item: updated.rows[0] });
  } catch (error) {
    console.error("[PATCH /api/mitra/listings/[itemId]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui menu." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  ctx: RouteContext<"/api/mitra/listings/[itemId]">
) {
  const auth = await requireRole(["mitra"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const mitra = auth.user.mitra;
  if (!mitra) {
    return NextResponse.json({ error: "Profil mitra tidak ditemukan." }, { status: 400 });
  }

  try {
    const { itemId } = await ctx.params;
    const id = Number(itemId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID menu tidak valid." }, { status: 400 });
    }

    // Check if item is referenced in historical order_items
    const refCheck = await query<{ cnt: string }>(
      "SELECT COUNT(*) AS cnt FROM order_items WHERE item_id = $1",
      [id]
    );
    if (Number(refCheck.rows[0].cnt) > 0) {
      await query(
        `UPDATE menu_items
         SET is_available = FALSE, stock_quantity = 0
         WHERE item_id = $1 AND mitra_id = $2`,
        [id, mitra.mitra_id]
      );
      return NextResponse.json({
        ok: true,
        archived: true,
        message:
          "Menu sudah memiliki riwayat transaksi sehingga dinonaktifkan (stok 0) agar data laporan keuangan tetap utuh.",
      });
    }

    await query(
      "DELETE FROM menu_items WHERE item_id = $1 AND mitra_id = $2",
      [id, mitra.mitra_id]
    );
    return NextResponse.json({
      ok: true,
      deleted: true,
      message: "Menu berhasil dihapus.",
    });
  } catch (error) {
    console.error("[DELETE /api/mitra/listings/[itemId]] Error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus menu." },
      { status: 500 }
    );
  }
}
