import { NextResponse, connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  await connection();
  try {
    const user = await getCurrentUser();
    return NextResponse.json({ ok: true, user });
  } catch (error) {
    console.error("[GET /api/auth/me] Error:", error);
    return NextResponse.json(
      { ok: false, user: null, error: "Gagal memuat sesi pengguna." },
      { status: 500 }
    );
  }
}
