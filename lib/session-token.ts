import crypto from "node:crypto";
import type { UserRole } from "./types";

export const SESSION_COOKIE_NAME = "mb_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionTokenPayload {
  uid: number;
  role: UserRole;
  exp: number;
}

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ??
    "morsel-bite-local-dev-session-secret-change-in-prod"
  );
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(uid: number, role: UserRole): string {
  const payload: SessionTokenPayload = {
    uid,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(
  token: string | undefined | null
): SessionTokenPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, signature] = parts;
  const expectedSignature = signPayload(encodedPayload);

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as Partial<SessionTokenPayload>;

    if (
      typeof parsed.uid !== "number" ||
      typeof parsed.exp !== "number" ||
      (parsed.role !== "customer" &&
        parsed.role !== "mitra" &&
        parsed.role !== "admin")
    ) {
      return null;
    }

    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return parsed as SessionTokenPayload;
  } catch {
    return null;
  }
}
