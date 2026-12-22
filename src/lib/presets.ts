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
  // =========================================================================
  // ✍️ 주관식 (10개)
  // =========================================================================
  {
    id: "text-1-coffee",
    label: "☕ 내가 요즘 매일 마시는 최애 카페 메뉴는?",
    quizType: "text",
    question: "내가 요즘 매일 마시는 최애 카페 메뉴 이름은?",
    acceptedAnswers: "아이스 아메리카노, 아아",
    hint1: "어느 카페에 가도 제일 먼저 시키는 메뉴예요",
    hint2: "얼죽아!",
  },
  {
    id: "text-2-mbti",
    label: "💛 나의 MBTI 4글자 맞추기 (우정 테스트)",
    quizType: "text",
    question: "나의 MBTI 4글자는 무엇일까요? (영문 4글자)",
    acceptedAnswers: "ENFP",
    hint1: "외향형(E)이에요!",
    hint2: "즉흥적인 편(P)입니다",
  },
  {
    id: "text-3-birthday",
    label: "🎂 내 생일은 몇 월 며칠일까요? (숫자 4자리)",
    quizType: "text",
    question: "내 생일은 몇 월 며칠일까요? (예: 0512)",
    acceptedAnswers: "0512, 5월 12일, 5월12일",
    hint1: "가정의 달인 5월이에요!",
    hint2: "두 번째 주에 있어요",
  },
  {
    id: "text-4-loading",
    label: "😜 [넌센스] 세상에서 가장 지루한 중학교는?",
    quizType: "text",
    question: "세상에서 가장 지루한 중학교 이름은 무엇일까요? (3글자)",
    acceptedAnswers: "로딩중, 로딩 중",
    hint1: "컴퓨터나 스마트폰에서 자주 보는 단어예요",
    hint2: "빙글빙글 돌아가고 있어요...",
  },
  {
    id: "text-5-kingkong",
    label: "🤣 [넌센스] 왕이 넘어지면 뭐가 될까?",
    quizType: "text",
    question: "왕이 넘어지면 무엇이 될까요? (2글자)",
    acceptedAnswers: "킹콩",
    hint1: "영어 + 의성어 조합이에요!",
    hint2: "왕(King) + 쿵(콩)!",
  },
  {
    id: "text-6-cow",
    label: "🐄 [넌센스] 소가 웃는 소리를 세 글자로 하면?",
    quizType: "text",
    question: "소가 웃는 소리를 세 글자로 하면 무엇일까요?",
    acceptedAnswers: "우하하",
    hint1: "소를 한자로 하면 '우(牛)'!",
    hint2: "우 + 웃음소리!",
  },
  {
    id: "text-7-strawberry",
    label: "🍓 [넌센스] 딸기가 직장에서 잘리면?",
    quizType: "text",
    question: "딸기가 직장에서 잘리면 무엇이 될까요? (4글자)",
    acceptedAnswers: "딸기시럽, 딸기 시럽",
    hint1: "직장을 잃는 걸 '실업'이라고 하죠!",
    hint2: "딸기 + 시럽(실업)!",
  },
  {
    id: "text-8-apple",
    label: "🍎 [넌센스] 사과가 웃으면?",
    quizType: "text",
    question: "사과가 웃으면 무엇일까요? (3글자)",
    acceptedAnswers: "풋사과",
    hint1: "피식~ 풋! 하고 웃어요",
    hint2: "덜 익은 초록색 사과!",
  },
  {
    id: "text-9-sense",
    label: "🧠 [상식] 우리나라에서 가장 높은 산 이름은?",
    quizType: "text",
    question: "대한민국(남한)에서 가장 높은 산 이름은 무엇일까요?",
    acceptedAnswers: "한라산",
    hint1: "제주도에 있는 산이에요",
    hint2: "백록담이 정상에 있어요!",
  },
  {
    id: "text-10-nickname",
    label: "🤫 나만의 비밀 퀴즈 (우리만 아는 별명/암호)",
    quizType: "text",
    question: "우리 단톡방에서 내가 제일 자주 쓰는 유행어는?",
    acceptedAnswers: "가보자고, 레츠고",
    hint1: "뭔가 시작할 때 외치는 말!",
    hint2: "4글자 파이팅 구호!",
  },

  // =========================================================================
  // ☑️ 객관식 (10개)
  // =========================================================================
  {
    id: "choice-1-lunch",
    label: "🍽️ 내가 오늘 제일 먹고 싶은 점심 메뉴는?",
    quizType: "choice",
    question: "내가 오늘 제일 먹고 싶은 점심 메뉴는 무엇일까요?",
    choices: ["김치찌개", "돈까스", "제육볶음", "국밥"],
    correctChoiceIndex: 0,
    hint1: "얼큰하고 따뜻한 한식이에요!",
    hint2: "밥도둑 1티어 메뉴!",
  },
  {
    id: "choice-2-travel",
    label: "✈️ 내가 지금 당장 떠나고 싶은 여행지는?",
    quizType: "choice",
    question: "내가 지금 당장 휴가 내고 떠나고 싶은 여행지는 어디일까요?",
    choices: ["제주도", "도쿄", "방콕", "파리"],
    correctChoiceIndex: 0,
    hint1: "비행기 타고 멀리 안 가도 돼요",
    hint2: "바다와 흑돼지가 유명한 곳!",
  },
  {
    id: "choice-3-hobby",
    label: "🎮 내가 주말에 가장 많이 하는 일은?",
    quizType: "choice",
    question: "내가 쉬는 날(주말)에 가장 많이 하는 일은 무엇일까요?",
    choices: ["침대에서 넷플릭스 정주행", "카페 투어", "운동/산책", "게임"],
    correctChoiceIndex: 0,
    hint1: "집 밖으로 잘 안 나가요...",
    hint2: "이불 밖은 위험해!",
  },
  {
    id: "choice-4-season",
    label: "🌸 내가 가장 좋아하는 계절은?",
    quizType: "choice",
    question: "내가 사계절 중 가장 좋아하는 계절은 언제일까요?",
    choices: ["봄", "여름", "가을", "겨울"],
    correctChoiceIndex: 2,
    hint1: "너무 덥지도 춥지도 않아요",
    hint2: "하늘이 높고 단풍이 예쁜 계절!",
  },
  {
    id: "choice-5-tangsuyuk",
    label: "🥢 나의 탕수육 취향은? (부먹 vs 찍먹)",
    quizType: "choice",
    question: "탕수육을 먹을 때 나의 확고한 취향은 무엇일까요?",
    choices: ["무조건 찍먹", "무조건 부먹", "볶먹", "안 가리고 다 잘 먹음"],
    correctChoiceIndex: 0,
    hint1: "바삭함을 절대 포기 못 해요!",
    hint2: "소스는 따로 주세요!",
  },
  {
    id: "choice-6-drink",
    label: "🥤 카페에서 커피 말고 고르는 최애 음료는?",
    quizType: "choice",
    question: "카페에서 커피를 안 마실 때 내가 고르는 최애 음료는?",
    choices: ["아이스티", "말차 라떼", "자몽에이드", "초코 라떼"],
    correctChoiceIndex: 0,
    hint1: "달달하고 시원한 맛!",
    hint2: "샷 추가해서 마시기도 해요",
  },
  {
    id: "choice-7-ramen",
    label: "🍜 내가 제일 좋아하는 라면 브랜드는?",
    quizType: "choice",
    question: "편의점에 갔을 때 내가 가장 먼저 집는 라면은?",
    choices: ["신라면", "진라면 매운맛", "짜파게티", "불닭볶음면"],
    correctChoiceIndex: 0,
    hint1: "빨간 국물의 클래식!",
    hint2: "사나이 울리는 그 맛!",
  },
  {
    id: "choice-8-superpower",
    label: "⚡ 내가 초능력을 하나 가질 수 있다면?",
    quizType: "choice",
    question: "만약 초능력을 딱 하나 가질 수 있다면 내가 고를 능력은?",
    choices: ["순간이동", "시간 되돌리기", "투명인간", "미래 예지"],
    correctChoiceIndex: 0,
    hint1: "출퇴근 지옥철에서 해방되고 싶어요!",
    hint2: "눈 깜짝할 사이에 여행지 도착!",
  },
  {
    id: "choice-9-animal",
    label: "🐶 나를 닮았다고 자주 듣는 동물은?",
    quizType: "choice",
    question: "주변에서 나를 닮았다고 가장 많이 말하는 동물은?",
    choices: ["강아지", "고양이", "곰", "여우"],
    correctChoiceIndex: 0,
    hint1: "사람 좋아하고 순한 인상이에요!",
    hint2: "멍뭉미!",
  },
  {
    id: "choice-10-chicken",
    label: "🍗 나의 최애 치킨 스타일은?",
    quizType: "choice",
    question: "오늘 밤 치킨을 시킨다면 내가 고를 치킨은?",
    choices: ["후라이드", "양념치킨", "간장치킨", "뿌링클/시즈닝"],
    correctChoiceIndex: 2,
    hint1: "짭조름하고 달달한 감칠맛!",
    hint2: "교촌 스타일을 좋아해요!",
  },

  // =========================================================================
  // 🔤 초성 퀴즈 (10개)
  // =========================================================================
  {
    id: "chosung-1-vanilla",
    label: "☕ [카페 메뉴] ㅂㄴㄹ ㄹㄸ",
    quizType: "chosung",
    question: "다음 초성에 해당하는 인기 카페 메뉴는 무엇일까요?",
    acceptedAnswers: "바닐라 라떼, 바닐라라떼",
    chosungPrompt: "ㅂㄴㄹ ㄹㄸ",
    hint1: "달달한 커피 메뉴예요",
    hint2: "아이스로 마시면 당 충전 최고!",
  },
  {
    id: "chosung-2-chicken",
    label: "🍗 [야식 메뉴] ㅎㄹㅇㄷ ㅊㅋ",
    quizType: "chosung",
    question: "다음 초성에 해당하는 국민 야식 메뉴는 무엇일까요?",
    acceptedAnswers: "후라이드 치킨, 후라이드치킨",
    chosungPrompt: "ㅎㄹㅇㄷ ㅊㅋ",
    hint1: "맥주랑 찰떡궁합!",
    hint2: "양념 말고 바삭한 기본!",
  },
  {
    id: "chosung-3-americano",
    label: "🧊 [국민 커피] ㅇㅇㅅ ㅇㅁㄹㅋㄴ",
    quizType: "chosung",
    question: "다음 초성에 해당하는 직장인 필수 생존 음료는?",
    acceptedAnswers: "아이스 아메리카노, 아이스아메리카노",
    chosungPrompt: "ㅇㅇㅅ ㅇㅁㄹㅋㄴ",
    hint1: "겨울에도 얼음 동동!",
    hint2: "줄여서 '아아'라고 불러요",
  },
  {
    id: "chosung-4-kimchi",
    label: "🍳 [집밥 최강] ㄱㅊㅂㅇㅂ",
    quizType: "chosung",
    question: "다음 초성에 해당하는 자취생·집밥 최강 메뉴는?",
    acceptedAnswers: "김치볶음밥",
    chosungPrompt: "ㄱㅊㅂㅇㅂ",
    hint1: "위에 계란프라이 반숙이 올라가면 완성!",
    hint2: "잘 익은 김치와 밥을 볶아요",
  },
  {
    id: "chosung-5-mintchoco",
    label: "🍦 [호불호 끝판왕] ㅁㅌㅊㅋ",
    quizType: "chosung",
    question: "다음 초성에 해당하는 세상에서 호불호가 가장 갈리는 맛은?",
    acceptedAnswers: "민트초코, 민트 초코",
    chosungPrompt: "ㅁㅌㅊㅋ",
    hint1: "치약 맛 vs 상쾌하고 달달한 맛!",
    hint2: "배스킨라빈스 인기 메뉴!",
  },
  {
    id: "chosung-6-bungeo",
    label: "🐟 [겨울 간식] ㅂㅇㅃ",
    quizType: "chosung",
    question: "다음 초성에 해당하는 겨울철 길거리 대표 간식은?",
    acceptedAnswers: "붕어빵",
    chosungPrompt: "ㅂㅇㅃ",
    hint1: "팥 vs 슈크림 논쟁이 있어요",
    hint2: "머리부터 먹을까 꼬리부터 먹을까?",
  },
  {
    id: "chosung-7-rose",
    label: "🌶️ [분식 인기] ㄹㅈ ㄸㅂㅇ",
    quizType: "chosung",
    question: "다음 초성에 해당하는 크리미하고 매콤한 분식 메뉴는?",
    acceptedAnswers: "로제 떡볶이, 로제떡볶이",
    chosungPrompt: "ㄹㅈ ㄸㅂㅇ",
    hint1: "중국 당면 추가가 국룰!",
    hint2: "고추장 + 생크림의 조화!",
  },
  {
    id: "chosung-8-mara",
    label: "🔥 [중독성 갑] ㅁㄹㅌ",
    quizType: "chosung",
    question: "다음 초성에 해당하는 얼얼하고 매운 인기 음식은?",
    acceptedAnswers: "마라탕",
    chosungPrompt: "ㅁㄹㅌ",
    hint1: "원하는 재료를 볼에 직접 담아요",
    hint2: "푸주, 분모자, 꿔바로우랑 찰떡!",
  },
  {
    id: "chosung-9-jeju",
    label: "🏝️ [국내 여행] ㅈㅈㄷ",
    quizType: "chosung",
    question: "다음 초성에 해당하는 대한민국 대표 힐링 섬은?",
    acceptedAnswers: "제주도",
    chosungPrompt: "ㅈㅈㄷ",
    hint1: "감귤과 돌하르방이 유명해요",
    hint2: "김포공항에서 1시간!",
  },
  {
    id: "chosung-10-friday",
    label: "🎉 [직장인 최애] ㄱㅇㅇ",
    quizType: "chosung",
    question: "다음 초성에 해당하는 일주일 중 가장 행복한 요일은?",
    acceptedAnswers: "금요일",
    chosungPrompt: "ㄱㅇㅇ",
    hint1: "내일이 주말이에요!!",
    hint2: "불타는 OOO!",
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
