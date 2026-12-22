"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";

declare global {
  interface Window {
    Kakao?: {
      isInitialized: () => boolean;
      init: (key: string) => void;
      Share: {
        sendDefault: (options: Record<string, unknown>) => void;
      };
    };
  }
}

interface KakaoShareButtonsProps {
  quizId: string;
  ogTitle: string;
  ogDescription: string;
  compact?: boolean;
}

export function KakaoShareButtons({
  quizId,
  ogTitle,
  ogDescription,
  compact = false,
}: KakaoShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [shareHint, setShareHint] = useState<string | null>(null);

  const getShareUrl = () => {
    if (typeof window === "undefined") return `/q/${quizId}`;
    return `${window.location.origin}/q/${quizId}`;
  };

  const handleCopy = async () => {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setShareHint("링크가 복사되었어요! 카카오톡 채팅방에 붙여넣으면 미리보기 카드가 뜹니다.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setShareHint(`아래 링크를 직접 복사해 주세요: ${url}`);
    }
  };

  const handleKakaoShare = () => {
    const url = getShareUrl();
    const kakaoKey = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;

    if (kakaoKey && typeof window !== "undefined" && window.Kakao) {
      if (!window.Kakao.isInitialized()) {
        window.Kakao.init(kakaoKey);
      }
      window.Kakao.Share.sendDefault({
        objectType: "feed",
        content: {
          title: ogTitle,
          description: ogDescription,
          imageUrl: `${window.location.origin}/q/${quizId}/opengraph-image`,
          link: {
            mobileWebUrl: url,
            webUrl: url,
          },
        },
        buttons: [
          {
            title: "퀴즈 풀고 선물 받기",
            link: {
              mobileWebUrl: url,
              webUrl: url,
            },
          },
        ],
      });
      return;
    }

    // Web Share API fallback on mobile, otherwise copy link
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator
        .share({
          title: ogTitle,
          text: ogDescription,
          url,
        })
        .catch(() => {
          void handleCopy();
        });
      return;
    }

    void handleCopy();
  };

  return (
    <div className="space-y-2">
      <div className={`flex ${compact ? "gap-2" : "flex-col sm:flex-row gap-2.5"}`}>
        <button
          type="button"
          onClick={handleKakaoShare}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FEE500] px-4 py-3 text-sm font-bold text-[#191919] shadow-sm transition hover:bg-[#F5DC00] active:scale-[0.99] cursor-pointer"
        >
          <MessageCircle className="h-4 w-4 fill-[#191919]" />
          카카오톡으로 공유하기
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-800 shadow-sm transition hover:bg-zinc-50 active:scale-[0.99] cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" />
              링크 복사 완료!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-zinc-500" />
              퀴즈 링크 복사
            </>
          )}
        </button>
      </div>
      {shareHint ? (
        <p className="flex items-center gap-1.5 text-xs text-zinc-500 px-1">
          <Share2 className="h-3.5 w-3.5 shrink-0 text-amber-500" />
          {shareHint}
        </p>
      ) : null}
    </div>
  );
}
