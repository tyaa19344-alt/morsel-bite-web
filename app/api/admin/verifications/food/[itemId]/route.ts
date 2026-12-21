import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/verifications/food/[itemId]">
) {
  const auth = await requireRole(["admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { itemId } = await ctx.params;
    const id = Number(itemId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID menu tidak valid." }, { status: 400 });
    }

    const body = (await request.json()) as {
      decision?: "approved" | "rejected" | "pending";
      rejectionReason?: string;
    };

    if (
      body.decision !== "approved" &&
      body.decision !== "rejected" &&
      body.decision !== "pending"
    ) {
      return NextResponse.json(
        { error: "Keputusan moderasi tidak valid." },
        { status: 400 }
      );
    }

    const reason = (body.rejectionReason ?? "").trim() || null;
    if (body.decision === "rejected" && !reason) {
      return NextResponse.json(
        { error: "Alasan penolakan wajib diisi saat menolak menu." },
        { status: 400 }
      );
    }

    const nextReason = body.decision === "approved" ? null : reason;

    const res = await query(
      `UPDATE menu_items
       SET approval_status = $1,
           rejection_reason = $2
       WHERE item_id = $3
       RETURNING item_id, item_name, approval_status, rejection_reason`,
      [body.decision, nextReason, id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Menu tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, item: res.rows[0] });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("[PATCH /api/admin/verifications/food/[itemId]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui moderasi menu.", detail },
      { status: 500 }
    );
  }
}
