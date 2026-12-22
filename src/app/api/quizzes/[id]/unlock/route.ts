import { NextResponse } from "next/server";
import {
  buildHostCookieOptions,
  createHostSessionToken,
  getAuthenticatedHostHashes,
  hashHostPassword,
} from "@/lib/auth";
import { quizStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as { password?: string };
    const password = body.password?.trim() ?? "";

    if (!password) {
      return NextResponse.json(
        { error: "이 퀴즈의 출제자 비밀번호를 입력해 주세요." },
        { status: 400 }
      );
    }

    const passwordHash = hashHostPassword(password);
    const result = await quizStore.unlockQuizByPassword(id, passwordHash);

    if (!result.ok) {
      if (result.notFound) {
        return NextResponse.json(
          { error: "존재하지 않는 퀴즈입니다." },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { error: "비밀번호가 일치하지 않습니다. 다시 확인해 주세요." },
        { status: 403 }
      );
    }

    const existingHashes = await getAuthenticatedHostHashes();
    const res = NextResponse.json({
      ok: true,
      adminToken: result.adminToken,
    });
    res.cookies.set({
      ...buildHostCookieOptions(),
      value: createHostSessionToken([...existingHashes, passwordHash]),
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "비밀번호 확인 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
