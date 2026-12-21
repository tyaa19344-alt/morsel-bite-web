import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/verifications/restaurants/[mitraId]">
) {
  const auth = await requireRole(["admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { mitraId } = await ctx.params;
    const id = Number(mitraId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID mitra tidak valid." }, { status: 400 });
    }

    const body = (await request.json()) as {
      decision?: "approved" | "rejected" | "pending";
      note?: string;
    };

    if (
      body.decision !== "approved" &&
      body.decision !== "rejected" &&
      body.decision !== "pending"
    ) {
      return NextResponse.json(
        { error: "Keputusan verifikasi tidak valid." },
        { status: 400 }
      );
    }

    const note = (body.note ?? "").trim() || null;
    if (body.decision === "rejected" && !note) {
      return NextResponse.json(
        { error: "Catatan/alasan penolakan wajib diisi saat menolak mitra." },
        { status: 400 }
      );
    }

    const res = await query(
      `UPDATE mitra
       SET verification_status = $1, verification_note = $2
       WHERE mitra_id = $3
       RETURNING mitra_id, business_name, verification_status, verification_note`,
      [body.decision, note, id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Mitra tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, mitra: res.rows[0] });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("[PATCH /api/admin/verifications/restaurants/[mitraId]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memproses verifikasi mitra.", detail },
      { status: 500 }
    );
  }
}
