import { NextResponse, connection, type NextRequest } from "next/server";
import { findSessionUserById, setSessionCookie } from "@/lib/auth";
import { query } from "@/lib/db";
import { getRoleDashboardPath } from "@/lib/format";
import type { UserRole, UserStatus, VerificationStatus } from "@/lib/types";

const DEMO_USERNAMES = [
  "budi",
  "sari",
  "crispyhouse",
  "sweetcorner",
  "warungsehat",
  "admin_mb",
] as const;

interface DemoAccountRow {
  user_id: number;
  role: UserRole;
  username: string;
  full_name: string | null;
  email: string;
  status: UserStatus;
  suspension_reason: string | null;
  business_name: string | null;
  verification_status: VerificationStatus | null;
}

export async function GET() {
  await connection();
  try {
    const res = await query<DemoAccountRow>(
      `SELECT u.user_id, u.role, u.username, u.full_name, u.email,
              u.status, u.suspension_reason,
              m.business_name, m.verification_status
       FROM users u
       LEFT JOIN mitra m ON m.user_id = u.user_id
       WHERE u.username = ANY($1::text[])
       ORDER BY CASE u.role
                  WHEN 'customer' THEN 1
                  WHEN 'mitra' THEN 2
                  WHEN 'admin' THEN 3
                END, u.user_id`,
      [DEMO_USERNAMES]
    );

    return NextResponse.json({
      ok: true,
      accounts: res.rows,
    });
  } catch (error) {
    console.error("[GET /api/auth/demo-switch] Error:", error);
    return NextResponse.json(
      { ok: false, accounts: [], error: "Gagal mengambil akun demo." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { username?: string };
    const username = (body.username ?? "").trim().toLowerCase();

    if (!DEMO_USERNAMES.includes(username as (typeof DEMO_USERNAMES)[number])) {
      return NextResponse.json(
        { error: "Akun demo tidak dikenali." },
        { status: 400 }
      );
    }

    const res = await query<{
      user_id: number;
      role: UserRole;
      status: UserStatus;
      suspension_reason: string | null;
    }>(
      `SELECT user_id, role, status, suspension_reason
       FROM users
       WHERE LOWER(username) = LOWER($1)
       LIMIT 1`,
      [username]
    );

    const row = res.rows[0];
    if (!row) {
      return NextResponse.json(
        { error: `Akun demo '${username}' tidak ditemukan di database.` },
        { status: 404 }
      );
    }

    if (row.status === "suspended") {
      return NextResponse.json(
        {
          error: "Akun ini sedang suspended.",
          suspended: true,
          suspensionReason: row.suspension_reason,
        },
        { status: 403 }
      );
    }

    await setSessionCookie(row.user_id, row.role);
    const sessionUser = await findSessionUserById(row.user_id);

    return NextResponse.json({
      ok: true,
      user: sessionUser,
      redirectTo: getRoleDashboardPath(row.role),
    });
  } catch (error) {
    console.error("[POST /api/auth/demo-switch] Error:", error);
    return NextResponse.json(
      { error: "Gagal berpindah akun demo." },
      { status: 500 }
    );
  }
}
