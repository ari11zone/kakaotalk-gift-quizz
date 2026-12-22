import { NextResponse } from "next/server";
import {
  buildHostCookieOptions,
  createHostSessionToken,
  getAuthenticatedHostHashes,
  hashHostPassword,
  HOST_COOKIE_NAME,
} from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const hashes = await getAuthenticatedHostHashes();
  return NextResponse.json({
    authenticated: hashes.length > 0,
    unlockedCount: hashes.length,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { password?: string };
    const password = body.password?.trim() ?? "";
    if (password.length < 2) {
      return NextResponse.json(
        { error: "비밀번호는 2자 이상 입력해 주세요." },
        { status: 400 }
      );
    }

    const existingHashes = await getAuthenticatedHostHashes();
    const hash = hashHostPassword(password);
    const token = createHostSessionToken([...existingHashes, hash]);
    const res = NextResponse.json({ authenticated: true });
    res.cookies.set({
      ...buildHostCookieOptions(),
      value: token,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "인증 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set({
    name: HOST_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
