import crypto from "node:crypto";
import { cookies } from "next/headers";
import { query } from "./db";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  createSessionToken,
  verifySessionToken,
} from "./session-token";
import type {
  MitraSummary,
  SessionUser,
  UserRole,
  UserStatus,
  VerificationStatus,
} from "./types";

const DEMO_PASSWORD_HASH = "hashed_password_demo";
export const DEMO_PLAIN_PASSWORD = "demo123";

interface SessionUserRow {
  user_id: number;
  role: UserRole;
  username: string;
  full_name: string | null;
  email: string;
  phone_number: string | null;
  status: UserStatus;
  mitra_id: number | null;
  business_name: string | null;
  address: string | null;
  city: string | null;
  open_time: string | null;
  close_time: string | null;
  free_delivery: boolean | null;
  verification_status: VerificationStatus | null;
  verification_note: string | null;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (storedHash === DEMO_PASSWORD_HASH) {
    return password === DEMO_PLAIN_PASSWORD || password === storedHash;
  }

  if (storedHash.startsWith("scrypt:")) {
    const [, salt, keyHex] = storedHash.split(":");
    if (!salt || !keyHex) return false;
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  }

  return false;
}

function mapSessionUserRow(row: SessionUserRow): SessionUser {
  const mitra: MitraSummary | null =
    row.mitra_id !== null && row.business_name !== null && row.verification_status !== null
      ? {
          mitra_id: row.mitra_id,
          business_name: row.business_name,
          address: row.address,
          city: row.city,
          open_time: row.open_time,
          close_time: row.close_time,
          free_delivery: Boolean(row.free_delivery),
          verification_status: row.verification_status,
          verification_note: row.verification_note,
        }
      : null;

  return {
    user_id: row.user_id,
    role: row.role,
    username: row.username,
    full_name: row.full_name,
    email: row.email,
    phone_number: row.phone_number,
    status: row.status,
    mitra,
  };
}

export async function findSessionUserById(
  userId: number
): Promise<SessionUser | null> {
  const result = await query<SessionUserRow>(
    `SELECT u.user_id, u.role, u.username, u.full_name, u.email,
            u.phone_number, u.status,
            m.mitra_id, m.business_name, m.address, m.city,
            m.open_time::text AS open_time, m.close_time::text AS close_time,
            m.free_delivery, m.verification_status, m.verification_note
     FROM users u
     LEFT JOIN mitra m ON m.user_id = u.user_id
     WHERE u.user_id = $1
     LIMIT 1`,
    [userId]
  );

  const row = result.rows[0];
  if (!row || row.status !== "active") return null;
  return mapSessionUserRow(row);
}

export async function setSessionCookie(
  userId: number,
  role: UserRole
): Promise<void> {
  const token = createSessionToken(userId, role);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(rawToken);
  if (!payload) return null;
  return findSessionUserById(payload.uid);
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<{ user: SessionUser } | { error: string; status: 401 | 403 }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Silakan login terlebih dahulu.", status: 401 };
  }
  if (!allowedRoles.includes(user.role)) {
    return {
      error: "Anda tidak memiliki akses untuk fitur ini.",
      status: 403,
    };
  }
  return { user };
}
