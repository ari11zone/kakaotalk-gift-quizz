export type QuizType = "text" | "choice" | "chosung";
export type DistributionMode = "ordered" | "random";
export type ThemeId = "kakao" | "coral" | "mint" | "violet" | "midnight";

export interface ClaimInfo {
  participantId: string;
  nickname: string;
  claimedAt: string;
  rank: number;
  claimToken: string;
  winnerNote?: string;
}

export interface PrizeItem {
  id: string;
  rankLabel: string;
  title: string;
  code?: string;
  message?: string;
  imageFilename?: string;
  imageMimeType?: string;
  claimedBy?: ClaimInfo;
}

export interface WrongAttempt {
  id: string;
  nickname: string;
  answer: string;
  createdAt: string;
}

export interface Quiz {
  id: string;
  adminToken: string;
  hostPasswordHash?: string;
  title: string;
  hostName: string;
  ogTitle: string;
  ogDescription: string;
  ogBadge: string;
  themeId: ThemeId;
  quizType: QuizType;
  question: string;
  chosungPrompt?: string;
  choices?: string[];
  correctChoiceIndex?: number;
  acceptedAnswers: string[];
  ignoreSpaces: boolean;
  ignoreCase: boolean;
  hints: string[];
  unlockHintOnWrong: boolean;
  blurPrizeTeaser: boolean;
  cooldownSeconds: number;
  maxAttemptsPerUser: number;
  wrongMessages: string[];
  openAt?: string;
  isScheduledLocked?: boolean;
  distributionMode: DistributionMode;
  prizes: PrizeItem[];
  status: "OPEN" | "CLOSED";
  closedManually?: boolean;
  closedAt?: string;
  createdAt: string;
  pinned?: boolean;
  pinnedAt?: string;
  viewCount: number;
  wrongAttempts: WrongAttempt[];
}

export interface QuizListItem {
  id: string;
  adminToken?: string;
  hasPassword: boolean;
  isUnlocked: boolean;
  title: string;
  hostName: string;
  ogTitle: string;
  ogDescription: string;
  themeId: ThemeId;
  quizType: QuizType;
  question: string;
  distributionMode: DistributionMode;
  totalPrizes: number;
  remainingPrizes: number;
  status: "OPEN" | "CLOSED";
  openAt?: string;
  pinned: boolean;
  pinnedAt?: string;
  createdAt: string;
  viewCount: number;
  wrongAttemptCount: number;
}

export interface PublicWinnerSummary {
  rank: number;
  nickname: string;
  prizeTitle: string;
  rankLabel: string;
  claimedAt: string;
  winnerNote?: string;
}

export interface PublicQuizView {
  id: string;
  title: string;
  hostName: string;
  ogTitle: string;
  ogDescription: string;
  ogBadge: string;
  themeId: ThemeId;
  quizType: QuizType;
  question: string;
  chosungPrompt?: string;
  choices?: string[];
  hints: string[];
  unlockHintOnWrong: boolean;
  blurPrizeTeaser: boolean;
  hasTeaserImage: boolean;
  cooldownSeconds: number;
  maxAttemptsPerUser: number;
  openAt?: string;
  isScheduledLocked?: boolean;
  distributionMode: DistributionMode;
  totalPrizes: number;
  remainingPrizes: number;
  prizePreviews: { id: string; rankLabel: string; title: string; claimed: boolean }[];
  status: "OPEN" | "CLOSED";
  closedAt?: string;
  createdAt: string;
  viewCount: number;
  wrongAttemptCount: number;
  winners: PublicWinnerSummary[];
}

export interface ClaimedPrizePayload {
  prizeId: string;
  rank: number;
  rankLabel: string;
  title: string;
  code?: string;
  message?: string;
  hasImage: boolean;
  claimToken: string;
  nickname: string;
  claimedAt: string;
  winnerNote?: string;
}
