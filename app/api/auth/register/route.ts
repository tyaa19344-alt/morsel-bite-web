import { NextResponse, type NextRequest } from "next/server";
import {
  findSessionUserById,
  hashPassword,
  setSessionCookie,
} from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { getRoleDashboardPath } from "@/lib/format";

interface RegisterBody {
  role?: "customer" | "mitra";
  username?: string;
  full_name?: string;
  email?: string;
  phone_number?: string;
  password?: string;
  // Mitra fields
  business_name?: string;
  address?: string;
  city?: string;
  open_time?: string;
  close_time?: string;
  free_delivery?: boolean;
  nib_doc?: string;
  ktp_doc?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as RegisterBody;
    const role = body.role === "mitra" ? "mitra" : "customer";
    const username = (body.username ?? "").trim().toLowerCase();
    const fullName = (body.full_name ?? "").trim();
    const email = (body.email ?? "").trim().toLowerCase();
    const phoneNumber = (body.phone_number ?? "").trim();
    const password = body.password ?? "";

    if (!username || !email || !password) {
      return NextResponse.json(
        { error: "Username, email, dan password wajib diisi." },
        { status: 400 }
      );
    }

    if (username.length < 3 || !/^[a-z0-9_.-]+$/.test(username)) {
      return NextResponse.json(
        {
          error:
            "Username minimal 3 karakter (hanya huruf kecil, angka, titik, strip, atau underscore).",
        },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password minimal 8 karakter." },
        { status: 400 }
      );
    }

    const businessName = (body.business_name ?? "").trim();
    if (role === "mitra" && !businessName) {
      return NextResponse.json(
        { error: "Nama restoran/bisnis wajib diisi untuk pendaftaran Mitra." },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(password);

    const createdUserId = await withTransaction(async (client) => {
      const existing = await client.query<{ user_id: number }>(
        `SELECT user_id FROM users
         WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2)
         LIMIT 1`,
        [username, email]
      );

      if (existing.rows.length > 0) {
        throw new Error("DUPLICATE_ACCOUNT");
      }

      const insertUser = await client.query<{ user_id: number }>(
        `INSERT INTO users (role, username, full_name, email, phone_number, password_hash, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'active')
         RETURNING user_id`,
        [
          role,
          username,
          fullName || username,
          email,
          phoneNumber || null,
          passwordHash,
        ]
      );

      const userId = insertUser.rows[0].user_id;

      if (role === "mitra") {
        await client.query(
          `INSERT INTO mitra (
             user_id, business_name, address, city, latitude, longitude,
             open_time, close_time, free_delivery, verification_status,
             nib_doc, ktp_doc
           )
           VALUES ($1, $2, $3, $4, -7.966600, 112.632600, $5, $6, $7, 'pending', $8, $9)`,
          [
            userId,
            businessName,
            (body.address ?? "").trim() || null,
            (body.city ?? "Malang").trim() || "Malang",
            body.open_time || "09:00",
            body.close_time || "21:00",
            Boolean(body.free_delivery),
            (body.nib_doc ?? "").trim() || `NIB_${username}.pdf`,
            (body.ktp_doc ?? "").trim() || `KTP_${username}.pdf`,
          ]
        );
      }

      return userId;
    });

    await setSessionCookie(createdUserId, role);
    const sessionUser = await findSessionUserById(createdUserId);

    return NextResponse.json(
      {
        ok: true,
        user: sessionUser,
        redirectTo: getRoleDashboardPath(role),
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "DUPLICATE_ACCOUNT") {
      return NextResponse.json(
        { error: "Username atau email sudah terdaftar." },
        { status: 409 }
      );
    }

    console.error("[POST /api/auth/register] Error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mendaftarkan akun." },
      { status: 500 }
    );
  }
}
