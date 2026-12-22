import crypto from "crypto";
import { cookies } from "next/headers";

export const HOST_COOKIE_NAME = "kpq_host_session";
const MAX_SESSION_HASHES = 20;

function getSigningSecret(): string {
  return (
    process.env.KPQ_DB_SECRET ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    "kpq-local-dev-secret-key"
  );
}

export function hashHostPassword(password: string): string {
  const normalized = password.trim();
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`kpq_host_pw:${normalized}`)
    .digest("hex");
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`kpq_session_v2:${payload}`)
    .digest("hex");
}

export function createHostSessionToken(hashes: string[]): string {
  const unique = Array.from(new Set(hashes.filter(Boolean))).slice(
    -MAX_SESSION_HASHES
  );
  const payload = unique.join(",");
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function verifyHostSessionToken(token?: string | null): string[] {
  if (!token) return [];
  const lastDot = token.lastIndexOf(".");
  if (lastDot <= 0) return [];
  const payload = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  if (!payload || !sig) return [];

  // Check v2 signature (multi-hash)
  const expectedV2 = signPayload(payload);
  const sigBuf = Buffer.from(sig);
  const expV2Buf = Buffer.from(expectedV2);
  if (
    sigBuf.length === expV2Buf.length &&
    crypto.timingSafeEqual(sigBuf, expV2Buf)
  ) {
    return payload.split(",").filter(Boolean);
  }

  // Backward compatibility with v1 single-hash cookie
  const expectedV1 = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`kpq_session:${payload}`)
    .digest("hex");
  const expV1Buf = Buffer.from(expectedV1);
  if (
    sigBuf.length === expV1Buf.length &&
    crypto.timingSafeEqual(sigBuf, expV1Buf)
  ) {
    return [payload];
  }

  return [];
}

export async function getAuthenticatedHostHashes(): Promise<string[]> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(HOST_COOKIE_NAME)?.value;
  return verifyHostSessionToken(raw);
}

export function buildHostCookieOptions() {
  return {
    name: HOST_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  };
}
