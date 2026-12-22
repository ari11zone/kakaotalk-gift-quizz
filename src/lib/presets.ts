import { ThemeId } from "./types";

export interface QuizTheme {
  id: ThemeId;
  name: string;
  emoji: string;
  gradient: string;
  ogBgStart: string;
  ogBgEnd: string;
  ogAccent: string;
  ogText: string;
  accentBg: string;
  accentText: string;
  badgeBg: string;
  badgeText: string;
  buttonBg: string;
  buttonHover: string;
  buttonText: string;
}

export const QUIZ_THEMES: Record<ThemeId, QuizTheme> = {
  kakao: {
    id: "kakao",
    name: "카톡 옐로우",
    emoji: "💛",
    gradient: "from-amber-300 via-yellow-300 to-amber-200",
    ogBgStart: "#FEE500",
    ogBgEnd: "#FFC800",
    ogAccent: "#3C1E1E",
    ogText: "#191919",
    accentBg: "bg-[#FEE500]",
    accentText: "text-[#3C1E1E]",
    badgeBg: "bg-[#3C1E1E]",
    badgeText: "text-[#FEE500]",
    buttonBg: "bg-[#FEE500]",
    buttonHover: "hover:bg-[#F5DC00]",
    buttonText: "text-[#191919]",
  },
  coral: {
    id: "coral",
    name: "선착순 파이어",
    emoji: "🔥",
    gradient: "from-rose-500 via-orange-400 to-amber-300",
    ogBgStart: "#FF5E62",
    ogBgEnd: "#FF9966",
    ogAccent: "#FFFFFF",
    ogText: "#FFFFFF",
    accentBg: "bg-rose-500",
    accentText: "text-white",
    badgeBg: "bg-rose-950/80",
    badgeText: "text-amber-200",
    buttonBg: "bg-gradient-to-r from-rose-500 to-orange-500",
    buttonHover: "hover:from-rose-600 hover:to-orange-600",
    buttonText: "text-white",
  },
  mint: {
    id: "mint",
    name: "스벅 민트",
    emoji: "☕",
    gradient: "from-emerald-500 via-teal-400 to-cyan-300",
    ogBgStart: "#059669",
    ogBgEnd: "#14B8A6",
    ogAccent: "#FEF08A",
    ogText: "#FFFFFF",
    accentBg: "bg-emerald-600",
    accentText: "text-white",
    badgeBg: "bg-emerald-950/80",
    badgeText: "text-emerald-200",
    buttonBg: "bg-emerald-600",
    buttonHover: "hover:bg-emerald-700",
    buttonText: "text-white",
  },
  violet: {
    id: "violet",
    name: "럭키 퍼플",
    emoji: "🎁",
    gradient: "from-violet-600 via-purple-500 to-fuchsia-400",
    ogBgStart: "#6D28D9",
    ogBgEnd: "#C026D3",
    ogAccent: "#FDE047",
    ogText: "#FFFFFF",
    accentBg: "bg-violet-600",
    accentText: "text-white",
    badgeBg: "bg-violet-950/80",
    badgeText: "text-fuchsia-200",
    buttonBg: "bg-gradient-to-r from-violet-600 to-fuchsia-600",
    buttonHover: "hover:from-violet-700 hover:to-fuchsia-700",
    buttonText: "text-white",
  },
  midnight: {
    id: "midnight",
    name: "시크릿 블랙",
    emoji: "⚡",
    gradient: "from-slate-900 via-zinc-800 to-slate-700",
    ogBgStart: "#0F172A",
    ogBgEnd: "#334155",
    ogAccent: "#38BDF8",
    ogText: "#F8FAFC",
    accentBg: "bg-slate-900",
    accentText: "text-white",
    badgeBg: "bg-sky-400",
    badgeText: "text-slate-950",
    buttonBg: "bg-slate-900",
    buttonHover: "hover:bg-slate-800",
    buttonText: "text-white",
  },
};

export const WRONG_MESSAGE_PRESETS: string[] = [
  "아깝네요... 선물은 다음 생에 ☕",
  "이걸 틀려요? 다시 한 번 생각해 보세요 🤨",
  "손가락이 미끄러지셨군요? 침착하게 재도전! 🏃‍♂️",
  "땡! 다른 친구가 벌써 정답 치고 있을지도 몰라요 👀",
  "오답입니다! 출제자가 뒤에서 웃고 있습니다 🤭",
  "거의 다 왔는데... 아닌가? 😜",
  "혹시 찍으신 건 아니죠? 힌트를 확인해 보세요! 💡",
];

export const OG_BADGE_PRESETS: string[] = [
  "🔥 선착순 퀴즈 이벤트",
  "☕ 커피 쏩니다! 선착순 도전",
  "🎁 기프티콘 선착순 증정",
  "⚡ 10초 컷 도전! 선물 퀴즈",
  "🤫 아는 사람만 가져가는 선물",
];

export const WINNER_NOTE_SUGGESTIONS: string[] = [
  "잘 마실게요 감사합니다 ㅋㅋ ☕",
  "1등 컷! 다들 너무 느리네용 🏃‍♂️💨",
  "어라? 문제가 너무 쉬웠는데요? 😎",
  "오늘 운 다 썼다!! 감사합니다 🎁",
];

export function extractChosung(text: string): string {
  const CHOSUNG = [
    "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ",
    "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ",
  ];
  return Array.from(text)
    .map((ch) => {
      const code = ch.charCodeAt(0) - 0xac00;
      if (code >= 0 && code <= 11171) {
        return CHOSUNG[Math.floor(code / 588)];
      }
      return ch;
    })
    .join("");
}
