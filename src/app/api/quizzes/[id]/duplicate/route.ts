import { NextResponse } from "next/server";
import { quizStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cloned = await quizStore.duplicateQuiz(id);
  if (!cloned) {
    return NextResponse.json({ error: "존재하지 않는 퀴즈입니다." }, { status: 404 });
  }
  return NextResponse.json(
    {
      id: cloned.id,
      adminToken: cloned.adminToken,
      title: cloned.title,
    },
    { status: 201 }
  );
}
