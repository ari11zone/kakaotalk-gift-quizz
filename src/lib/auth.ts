import crypto from "crypto";
import { cookies } from "next/headers";

export const HOST_COOKIE_NAME = "kpq_host_session";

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

export function createHostSessionToken(passwordHash: string): string {
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`kpq_session:${passwordHash}`)
    .digest("hex");
  return `${passwordHash}.${sig}`;
}

export function verifyHostSessionToken(token?: string | null): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [passwordHash, sig] = parts;
  if (!passwordHash || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`kpq_session:${passwordHash}`)
    .digest("hex");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  return passwordHash;
}

export async function getAuthenticatedHostHash(): Promise<string | null> {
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
