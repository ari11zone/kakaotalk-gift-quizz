import { NextResponse } from "next/server";
import { quizStore } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const claimToken = url.searchParams.get("token");
  const countView = url.searchParams.get("view") === "1";

  if (claimToken) {
    const claimed = await quizStore.getClaimedPrizeByToken(id, claimToken);
    if (claimed) {
      return NextResponse.json({
        quiz: claimed.quiz,
        claimedPrize: claimed.prize,
      });
    }
  }

  const quiz = await quizStore.getPublicQuiz(id, countView);
  if (!quiz) {
    return NextResponse.json({ error: "존재하지 않는 퀴즈입니다." }, { status: 404 });
  }

  return NextResponse.json({ quiz, claimedPrize: null });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = await quizStore.deleteQuiz(id);
  if (result === "NOT_FOUND") {
    return NextResponse.json({ error: "존재하지 않는 퀴즈입니다." }, { status: 404 });
  }
  if (result === "PINNED") {
    return NextResponse.json(
      { error: "고정된 퀴즈는 삭제할 수 없습니다. 먼저 고정을 해제해 주세요." },
      { status: 400 }
    );
  }
  return NextResponse.json({ ok: true });
}
