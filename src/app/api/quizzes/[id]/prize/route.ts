import { NextResponse } from "next/server";
import { quizStore } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const prizeId = url.searchParams.get("prizeId");
  const claimToken = url.searchParams.get("token");

  if (!prizeId || !claimToken) {
    return NextResponse.json({ error: "접근 권한이 없습니다." }, { status: 403 });
  }

  const image = await quizStore.getPrizeImage(id, prizeId, claimToken);
  if (!image) {
    return NextResponse.json(
      { error: "기프티콘 이미지를 찾을 수 없거나 권한이 없습니다." },
      { status: 403 }
    );
  }

  return new NextResponse(new Uint8Array(image.buffer), {
    status: 200,
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "private, no-store",
    },
  });
}
