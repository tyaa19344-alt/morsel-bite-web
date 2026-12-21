import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { query } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/users/[userId]/status">
) {
  const auth = await requireRole(["admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { userId } = await ctx.params;
    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID user tidak valid." }, { status: 400 });
    }

    if (id === auth.user.user_id) {
      return NextResponse.json(
        { error: "Anda tidak dapat menangguhkan akun admin Anda sendiri." },
        { status: 400 }
      );
    }

    const body = (await request.json()) as {
      status?: "active" | "suspended";
      suspensionReason?: string;
    };

    if (body.status !== "active" && body.status !== "suspended") {
      return NextResponse.json({ error: "Status tidak valid." }, { status: 400 });
    }

    const reason = (body.suspensionReason ?? "").trim() || null;
    if (body.status === "suspended" && !reason) {
      return NextResponse.json(
        { error: "Alasan suspend wajib diisi." },
        { status: 400 }
      );
    }

    const nextReason = body.status === "active" ? null : reason;

    const res = await query(
      `UPDATE users
       SET status = $1,
           suspension_reason = $2
       WHERE user_id = $3
       RETURNING user_id, username, full_name, role, status, suspension_reason`,
      [body.status, nextReason, id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, user: res.rows[0] });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("[PATCH /api/admin/users/[userId]/status] Error:", error);
    return NextResponse.json(
      { error: "Gagal mengubah status pengguna.", detail },
      { status: 500 }
    );
  }
}
