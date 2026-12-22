import { NextResponse } from "next/server";
import { quizStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      participantId?: string;
      nickname?: string;
      answer?: string;
      choiceIndex?: number;
    };

    const participantId = body.participantId?.trim();
    const nickname = body.nickname?.trim();

    if (!participantId) {
      return NextResponse.json(
        { error: "참여자 식별값이 필요합니다." },
        { status: 400 }
      );
    }
    if (!nickname) {
      return NextResponse.json(
        { error: "닉네임을 입력해 주세요." },
        { status: 400 }
      );
    }

    const result = await quizStore.submitAnswer({
      quizId: id,
      participantId,
      nickname,
      answer: body.answer ?? "",
      choiceIndex: body.choiceIndex,
    });

    if (result.status === "NOT_FOUND") {
      return NextResponse.json({ error: "존재하지 않는 퀴즈입니다." }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to submit answer:", error);
    return NextResponse.json(
      { error: "정답 제출 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
