import { NextResponse, type NextRequest } from "next/server";
import {
  findSessionUserById,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { query } from "@/lib/db";
import { getRoleDashboardPath } from "@/lib/format";
import type { UserRole, UserStatus } from "@/lib/types";

interface LoginLookupRow {
  user_id: number;
  role: UserRole;
  username: string;
  email: string;
  password_hash: string;
  status: UserStatus;
  suspension_reason: string | null;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      identifier?: string;
      email?: string;
      username?: string;
      password?: string;
      expectedRole?: UserRole;
    };

    const identifier = (
      body.identifier ??
      body.email ??
      body.username ??
      ""
    ).trim();
    const password = body.password ?? "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Username/email dan password wajib diisi." },
        { status: 400 }
      );
    }

    const result = await query<LoginLookupRow>(
      `SELECT user_id, role, username, email, password_hash, status, suspension_reason
       FROM users
       WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)
       LIMIT 1`,
      [identifier]
    );

    const userRow = result.rows[0];
    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return NextResponse.json(
        { error: "Username/email atau password salah." },
        { status: 401 }
      );
    }

    if (userRow.status === "suspended") {
      return NextResponse.json(
        {
          error: "Akun Anda sedang ditangguhkan (suspended).",
          suspended: true,
          suspensionReason:
            userRow.suspension_reason ??
            "Hubungi Admin Morsel Bite untuk informasi lebih lanjut.",
        },
        { status: 403 }
      );
    }

    if (body.expectedRole && userRow.role !== body.expectedRole) {
      return NextResponse.json(
        {
          error: `Akun ini terdaftar sebagai ${userRow.role}, bukan ${body.expectedRole}. Silakan pilih tab peran yang sesuai.`,
        },
        { status: 403 }
      );
    }

    await setSessionCookie(userRow.user_id, userRow.role);
    const sessionUser = await findSessionUserById(userRow.user_id);

    return NextResponse.json({
      ok: true,
      user: sessionUser,
      redirectTo: getRoleDashboardPath(userRow.role),
    });
  } catch (error) {
    console.error("[POST /api/auth/login] Error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses login." },
      { status: 500 }
    );
  }
}
