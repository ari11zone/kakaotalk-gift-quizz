import { NextResponse } from "next/server";
import { quizStore } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ adminToken: string }> }
) {
  const { adminToken } = await context.params;
  const quiz = await quizStore.getQuizByAdminToken(adminToken);
  if (!quiz) {
    return NextResponse.json(
      { error: "유효하지 않은 관리자 링크입니다." },
      { status: 404 }
    );
  }

  return NextResponse.json({ quiz });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ adminToken: string }> }
) {
  try {
    const { adminToken } = await context.params;
    const body = (await request.json()) as { action?: "close" | "reopen" | "reset" };
    if (!body.action || !["close", "reopen", "reset"].includes(body.action)) {
      return NextResponse.json({ error: "잘못된 관리자 액션입니다." }, { status: 400 });
    }

    const updated = await quizStore.adminAction(adminToken, body.action);
    if (!updated) {
      return NextResponse.json(
        { error: "유효하지 않은 관리자 링크입니다." },
        { status: 404 }
      );
    }

    return NextResponse.json({ quiz: updated });
  } catch (error) {
    console.error("Failed admin action:", error);
    return NextResponse.json(
      { error: "관리자 요청 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
