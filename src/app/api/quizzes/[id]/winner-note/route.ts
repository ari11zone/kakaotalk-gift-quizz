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
      claimToken?: string;
      note?: string;
    };

    if (!body.claimToken || typeof body.note !== "string") {
      return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
    }

    const updated = await quizStore.saveWinnerNote(id, body.claimToken, body.note);
    if (!updated) {
      return NextResponse.json(
        { error: "당첨 정보를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    return NextResponse.json({ quiz: updated });
  } catch (error) {
    console.error("Failed to save winner note:", error);
    return NextResponse.json(
      { error: "승리 한마디 저장 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
