import { NextResponse } from "next/server";
import { quizStore } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ adminToken: string }> }
) {
  const { adminToken } = await context.params;
  const url = new URL(request.url);
  const prizeId = url.searchParams.get("prizeId");

  if (!prizeId) {
    return NextResponse.json({ error: "prizeId가 필요합니다." }, { status: 400 });
  }

  const image = await quizStore.getAdminPrizeImage(adminToken, prizeId);
  if (!image) {
    return NextResponse.json({ error: "이미지를 찾을 수 없습니다." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(image.buffer), {
    status: 200,
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "private, no-store",
    },
  });
}
