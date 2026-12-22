import { QuizType, ThemeId } from "./types";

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

export const PRIZE_MESSAGE_PRESETS: string[] = [
  "당첨 축하해요!! 맛있게 드세요 ☕🎉",
  "우와 이걸 맞추다니 역시 센스 최고! 🎁",
  "1등 컷 축하드립니다! 오늘 하루 기분 좋게 보내세요 ✨",
  "소소한 선물이지만 즐겁게 사용해 주세요 💛",
  "축하축하! 맛있게 먹고 인증샷 한 장 부탁해요 📸",
  "빠른 손가락 인정합니다!! 잘 쓰세요 🏃‍♂️💨",
];

export const QUIZ_TITLE_PRESETS: string[] = [
  "오늘 점심 커피 쏩니다! 선착순 퀴즈 ☕",
  "🔥 선착순 기프티콘 쟁탈전! 가장 먼저 맞추세요 🎁",
  "나에 대해 얼마나 알고 있니? 우정 테스트 💛",
  "⚡ 10초 컷 도전! 맞추면 바로 선물 증정",
  "심심해서 여는 깜짝 게릴라 퀴즈 이벤트 🎉",
  "오늘의 넌센스 퀴즈 (맞추면 커피 쏩니다!) 😜",
  "우리 모임 기념 깜짝 선물 퀴즈 🥳",
];

export interface QuizQuestionPreset {
  id: string;
  label: string;
  quizType: QuizType;
  question: string;
  acceptedAnswers?: string;
  chosungPrompt?: string;
  choices?: string[];
  correctChoiceIndex?: number;
  hint1?: string;
  hint2?: string;
}

export const QUIZ_QUESTION_PRESETS: QuizQuestionPreset[] = [
  {
    id: "coffee-text",
    label: "☕ [주관식] 내가 요즘 매일 마시는 최애 카페 메뉴는?",
    quizType: "text",
    question: "내가 요즘 매일 마시는 최애 카페 메뉴 이름은?",
    acceptedAnswers: "아이스 아메리카노, 아아",
    hint1: "어느 카페에 가도 제일 먼저 시키는 메뉴예요",
    hint2: "얼죽아!",
  },
  {
    id: "tmi-mbti",
    label: "💛 [주관식] 나의 MBTI 또는 생일(TMI) 맞추기",
    quizType: "text",
    question: "나의 MBTI 4글자는 무엇일까요? (영문 4글자)",
    acceptedAnswers: "ENFP",
    hint1: "외향형(E)이에요!",
    hint2: "즉흥적인 편(P)입니다",
  },
  {
    id: "nonsense-loading",
    label: "😜 [주관식] 넌센스: 세상에서 가장 지루한 중학교는?",
    quizType: "text",
    question: "세상에서 가장 지루한 중학교 이름은 무엇일까요? (3글자)",
    acceptedAnswers: "로딩중, 로딩 중",
    hint1: "컴퓨터나 스마트폰에서 자주 보는 단어예요",
    hint2: "빙글빙글 돌아가고 있어요...",
  },
  {
    id: "nonsense-king",
    label: "🤣 [주관식] 넌센스: 왕이 넘어지면 뭐가 될까?",
    quizType: "text",
    question: "왕이 넘어지면 무엇이 될까요? (2글자)",
    acceptedAnswers: "킹콩",
    hint1: "영어 + 의성어 조합이에요!",
    hint2: "왕(King) + 쿵(콩)!",
  },
  {
    id: "choice-lunch",
    label: "🍽️ [객관식] 내가 오늘 제일 먹고 싶은 점심 메뉴는?",
    quizType: "choice",
    question: "내가 오늘 제일 먹고 싶은 점심 메뉴는 무엇일까요?",
    choices: ["김치찌개", "돈까스", "제육볶음", "국밥"],
    correctChoiceIndex: 0,
    hint1: "얼큰하고 따뜻한 한식이에요!",
    hint2: "밥도둑 1티어 메뉴!",
  },
  {
    id: "choice-travel",
    label: "✈️ [객관식] 내가 지금 당장 떠나고 싶은 여행지는?",
    quizType: "choice",
    question: "내가 지금 당장 휴가 내고 떠나고 싶은 여행지는 어디일까요?",
    choices: ["제주도", "도쿄", "방콕", "파리"],
    correctChoiceIndex: 0,
    hint1: "비행기 타고 멀리 안 가도 돼요",
    hint2: "바다와 흑돼지가 유명한 곳!",
  },
  {
    id: "chosung-coffee",
    label: "🔤 [초성 퀴즈] 카페 인기 메뉴 초성 맞추기",
    quizType: "chosung",
    question: "다음 초성에 해당하는 인기 카페 메뉴는 무엇일까요?",
    acceptedAnswers: "바닐라 라떼, 바닐라라떼",
    chosungPrompt: "ㅂㄴㄹ ㄹㄸ",
    hint1: "달달한 커피 메뉴예요",
    hint2: "아이스로 마시면 당 충전 최고!",
  },
  {
    id: "chosung-snack",
    label: "🍗 [초성 퀴즈] 야식 최강자 메뉴 초성 맞추기",
    quizType: "chosung",
    question: "다음 초성에 해당하는 국민 야식 메뉴는 무엇일까요?",
    acceptedAnswers: "후라이드 치킨, 후라이드치킨",
    chosungPrompt: "ㅎㄹㅇㄷ ㅊㅋ",
    hint1: "맥주랑 찰떡궁합!",
    hint2: "양념 말고 바삭한 기본!",
  },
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
