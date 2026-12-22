"use client";

import { QUIZ_THEMES } from "@/lib/presets";
import { ThemeId } from "@/lib/types";

interface KakaoPreviewCardProps {
  themeId: ThemeId;
  ogBadge: string;
  ogTitle: string;
  ogDescription: string;
  hostName: string;
  prizeCount: number;
}

export function KakaoPreviewCard({
  themeId,
  ogBadge,
  ogTitle,
  ogDescription,
  hostName,
  prizeCount,
}: KakaoPreviewCardProps) {
  const theme = QUIZ_THEMES[themeId];

  return (
    <div className="rounded-2xl bg-[#BACEE0] p-4 shadow-inner">
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-slate-700">
        <span>💬 카카오톡 공유 미리보기</span>
        <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px]">
          단톡방 표시 예시
        </span>
      </div>

      <div className="ml-auto max-w-[260px] space-y-1.5">
        {/* Link bubble */}
        <div className="rounded-2xl rounded-tr-sm bg-[#FEE500] px-3 py-2 text-xs text-zinc-900 shadow-sm">
          <p className="font-medium break-all underline decoration-zinc-700/50">
            https://your-quiz.vercel.app/q/a1b2c3d4
          </p>
        </div>

        {/* OG Preview Card */}
        <div className="overflow-hidden rounded-2xl bg-white shadow-md border border-black/5">
          <div
            className={`relative bg-gradient-to-br ${theme.gradient} p-3.5`}
            style={{ color: theme.ogText }}
          >
            <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
              <span className="rounded-full bg-black/20 px-2 py-0.5 text-white truncate">
                {ogBadge || "🔥 선착순 퀴즈 이벤트"}
              </span>
              <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-zinc-900">
                선물 {prizeCount}개
              </span>
            </div>
            <p className="mt-2.5 text-sm font-black leading-snug line-clamp-2">
              {ogTitle || "선착순 경품 퀴즈 제목이 여기 표시됩니다"}
            </p>
            <p className="mt-1 text-[10px] opacity-85">
              출제자: {hostName || "익명의 출제자"}
            </p>
          </div>
          <div className="p-3 bg-white">
            <p className="text-xs font-bold text-zinc-900 line-clamp-1">
              {ogTitle || "선착순 경품 퀴즈"}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500 line-clamp-2">
              {ogDescription || "가장 먼저 정답을 맞추고 기프티콘을 받아가세요!"}
            </p>
            <p className="mt-2 text-[10px] text-zinc-400">카톡 경품 퀴즈</p>
          </div>
        </div>
      </div>
    </div>
  );
}
