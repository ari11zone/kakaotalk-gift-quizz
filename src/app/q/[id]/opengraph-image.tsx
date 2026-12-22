import { ImageResponse } from "next/og";
import { QUIZ_THEMES } from "@/lib/presets";
import { quizStore } from "@/lib/store";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function stripEmoji(text: string): string {
  return text
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\uFE0F/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const quiz = await quizStore.getPublicQuiz(id, false);

  const theme = quiz ? QUIZ_THEMES[quiz.themeId] : QUIZ_THEMES.kakao;
  const isClosed = quiz?.status === "CLOSED";
  const badgeText = stripEmoji(
    isClosed ? "퀴즈 마감" : quiz?.ogBadge || "선착순 퀴즈 이벤트"
  );
  const mainTitle = stripEmoji(
    quiz?.ogTitle || quiz?.title || "선착순 경품 퀴즈"
  );
  const subText = stripEmoji(
    isClosed
      ? `선물 ${quiz?.totalPrizes ?? 1}개가 모두 주인을 찾았습니다!`
      : quiz?.ogDescription || "가장 먼저 정답을 맞추고 선물을 받아가세요!"
  );
  const statusPill = quiz
    ? isClosed
      ? "마감 완료"
      : `남은 선물 ${quiz.remainingPrizes} / ${quiz.totalPrizes}개`
    : "선착순 도전";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: `linear-gradient(135deg, ${theme.ogBgStart} 0%, ${theme.ogBgEnd} 100%)`,
          color: theme.ogText,
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "12px 26px",
              borderRadius: "999px",
              background: "rgba(0,0,0,0.22)",
              color: "#FFFFFF",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            {badgeText}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "12px 26px",
              borderRadius: "999px",
              background: isClosed ? "#18181B" : "#FFFFFF",
              color: isClosed ? "#FFFFFF" : "#18181B",
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            {statusPill}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            marginTop: "24px",
          }}
        >
          <div
            style={{
              fontSize: 66,
              fontWeight: 900,
              lineHeight: 1.18,
              letterSpacing: "-0.02em",
              wordBreak: "keep-all",
            }}
          >
            {mainTitle}
          </div>
          <div
            style={{
              fontSize: 32,
              opacity: 0.9,
              lineHeight: 1.4,
              fontWeight: 500,
            }}
          >
            {subText}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid rgba(255,255,255,0.25)",
            paddingTop: "24px",
            fontSize: 24,
            fontWeight: 700,
            opacity: 0.9,
          }}
        >
          <div style={{ display: "flex" }}>
            {`출제자: ${quiz?.hostName ?? "익명"}`}
          </div>
          <div style={{ display: "flex" }}>눌러서 바로 정답 도전하기 →</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
