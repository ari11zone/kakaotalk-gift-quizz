import { NextResponse } from "next/server";
import { getAuthenticatedHostHash } from "@/lib/auth";
import { quizStore } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const hostHash = await getAuthenticatedHostHash();
  if (!hostHash) {
    return NextResponse.json({ error: "출제자 인증이 필요합니다." }, { status: 401 });
  }
  const isOwner = await quizStore.verifyQuizOwner(id, hostHash);
  if (!isOwner) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }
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
