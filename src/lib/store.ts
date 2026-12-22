import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  ClaimedPrizePayload,
  DistributionMode,
  PrizeItem,
  PublicQuizView,
  Quiz,
  QuizListItem,
  QuizType,
  ThemeId,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const QUIZZES_DIR = path.join(DATA_DIR, "quizzes");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

function isCloudEnabled(): boolean {
  return Boolean(
    process.env.SUPABASE_URL &&
      process.env.SUPABASE_PUBLISHABLE_KEY &&
      process.env.KPQ_DB_SECRET
  );
}

async function supabaseFetch(
  restPath: string,
  init: RequestInit = {}
): Promise<Response> {
  const url = `${process.env.SUPABASE_URL!.replace(/\/$/, "")}/rest/v1/${restPath}`;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
  const secret = process.env.KPQ_DB_SECRET!;

  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  headers.set("Authorization", `Bearer ${key}`);
  headers.set("x-kpq-secret", secret);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });
}

// In-process mutex per quizId for local mode
const quizLocks = new Map<string, Promise<unknown>>();

async function withQuizLock<T>(quizId: string, fn: () => Promise<T>): Promise<T> {
  const previous = quizLocks.get(quizId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current);
  quizLocks.set(quizId, chained);

  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (quizLocks.get(quizId) === chained) {
      quizLocks.delete(quizId);
    }
  }
}

async function ensureDirs() {
  await fs.mkdir(QUIZZES_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

function quizFilePath(id: string) {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  return path.join(QUIZZES_DIR, `${safeId}.json`);
}

function generateShortId(length = 8): string {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function generateToken(bytes = 18): string {
  return crypto.randomBytes(bytes).toString("hex");
}

function normalizeAnswer(
  value: string,
  ignoreSpaces: boolean,
  ignoreCase: boolean
): string {
  let out = value.trim();
  if (ignoreSpaces) {
    out = out.replace(/\s+/g, "");
  }
  if (ignoreCase) {
    out = out.toLowerCase();
  }
  return out;
}

export interface CreatePrizeInput {
  rankLabel: string;
  title: string;
  code?: string;
  message?: string;
  existingPrizeId?: string;
  imageBuffer?: Buffer;
  imageMimeType?: string;
  imageExt?: string;
}

export interface CreateQuizInput {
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
  distributionMode: DistributionMode;
  prizes: CreatePrizeInput[];
}

export interface SubmitAnswerInput {
  quizId: string;
  participantId: string;
  nickname: string;
  answer: string;
  choiceIndex?: number;
}

export type SubmitAnswerResult =
  | { status: "NOT_FOUND" }
  | { status: "NOT_OPEN_YET"; openAt: string }
  | { status: "CLOSED"; quiz: PublicQuizView }
  | { status: "ALREADY_WON"; prize: ClaimedPrizePayload; quiz: PublicQuizView }
  | {
      status: "WRONG";
      reactionMessage: string;
      wrongAttemptCount: number;
      quiz: PublicQuizView;
    }
  | { status: "WON"; prize: ClaimedPrizePayload; quiz: PublicQuizView };

export function toPublicQuizView(quiz: Quiz): PublicQuizView {
  const claimedPrizes = quiz.prizes
    .filter((p) => Boolean(p.claimedBy))
    .sort((a, b) => (a.claimedBy!.rank ?? 999) - (b.claimedBy!.rank ?? 999));

  const remainingPrizes = quiz.prizes.filter((p) => !p.claimedBy).length;
  const hasTeaserImage = quiz.prizes.some((p) => Boolean(p.imageFilename));
  const isScheduledLocked = Boolean(
    quiz.status === "OPEN" &&
      quiz.openAt &&
      new Date(quiz.openAt).getTime() > Date.now()
  );

  return {
    id: quiz.id,
    title: quiz.title,
    hostName: quiz.hostName,
    ogTitle: quiz.ogTitle,
    ogDescription: quiz.ogDescription,
    ogBadge: quiz.ogBadge,
    themeId: quiz.themeId,
    quizType: quiz.quizType,
    // Hide question/choices/hints until scheduled openAt arrives!
    question: isScheduledLocked ? "" : quiz.question,
    chosungPrompt: isScheduledLocked ? undefined : quiz.chosungPrompt,
    choices: isScheduledLocked ? undefined : quiz.choices,
    hints: isScheduledLocked ? [] : quiz.hints,
    unlockHintOnWrong: quiz.unlockHintOnWrong,
    blurPrizeTeaser: quiz.blurPrizeTeaser,
    hasTeaserImage,
    cooldownSeconds: quiz.cooldownSeconds,
    maxAttemptsPerUser: quiz.maxAttemptsPerUser,
    openAt: quiz.openAt,
    isScheduledLocked,
    distributionMode: quiz.distributionMode,
    totalPrizes: quiz.prizes.length,
    remainingPrizes,
    prizePreviews: quiz.prizes.map((p) => ({
      id: p.id,
      rankLabel: p.rankLabel,
      title: p.title,
      claimed: Boolean(p.claimedBy),
    })),
    status: quiz.status,
    closedAt: quiz.closedAt,
    createdAt: quiz.createdAt,
    viewCount: quiz.viewCount,
    wrongAttemptCount: quiz.wrongAttempts.length,
    winners: claimedPrizes.map((p) => ({
      rank: p.claimedBy!.rank,
      nickname: p.claimedBy!.nickname,
      prizeTitle: p.title,
      rankLabel: p.rankLabel,
      claimedAt: p.claimedBy!.claimedAt,
      winnerNote: p.claimedBy!.winnerNote,
    })),
  };
}

function toQuizListItem(quiz: Quiz, unlockedHashes: string[]): QuizListItem {
  const remainingPrizes = quiz.prizes.filter((p) => !p.claimedBy).length;
  const hasPassword = Boolean(quiz.hostPasswordHash);
  const isUnlocked =
    !hasPassword || unlockedHashes.includes(quiz.hostPasswordHash!);
  const isScheduled = Boolean(
    quiz.status === "OPEN" &&
      quiz.openAt &&
      new Date(quiz.openAt).getTime() > Date.now()
  );

  return {
    id: quiz.id,
    adminToken: isUnlocked ? quiz.adminToken : undefined,
    hasPassword,
    isUnlocked,
    title: quiz.title,
    hostName: quiz.hostName,
    ogTitle: quiz.ogTitle,
    ogDescription: quiz.ogDescription,
    themeId: quiz.themeId,
    quizType: quiz.quizType,
    question:
      isScheduled && !isUnlocked
        ? "🔒 오픈 예정 시각에 공개되는 문제입니다."
        : quiz.question,
    distributionMode: quiz.distributionMode,
    totalPrizes: quiz.prizes.length,
    remainingPrizes,
    status: quiz.status,
    openAt: quiz.openAt,
    pinned: Boolean(quiz.pinned),
    pinnedAt: quiz.pinnedAt,
    createdAt: quiz.createdAt,
    viewCount: quiz.viewCount,
    wrongAttemptCount: quiz.wrongAttempts.length,
  };
}

function toClaimedPrizePayload(prize: PrizeItem): ClaimedPrizePayload {
  return {
    prizeId: prize.id,
    rank: prize.claimedBy!.rank,
    rankLabel: prize.rankLabel,
    title: prize.title,
    code: prize.code,
    message: prize.message,
    hasImage: Boolean(prize.imageFilename),
    claimToken: prize.claimedBy!.claimToken,
    nickname: prize.claimedBy!.nickname,
    claimedAt: prize.claimedBy!.claimedAt,
    winnerNote: prize.claimedBy!.winnerNote,
  };
}

// ============================================================================
// Low-level Storage Primitives (Supabase Cloud OR Local File System)
// ============================================================================

interface QuizRow {
  id: string;
  admin_token: string;
  data: Quiz;
  version: number;
}

async function readQuizWithVersion(
  id: string
): Promise<{ quiz: Quiz; version: number } | null> {
  if (isCloudEnabled()) {
    const res = await supabaseFetch(
      `kpq_quizzes?id=eq.${encodeURIComponent(id)}&select=id,admin_token,data,version&limit=1`
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as QuizRow[];
    if (!rows.length) return null;
    return { quiz: rows[0].data, version: rows[0].version };
  }

  await ensureDirs();
  try {
    const raw = await fs.readFile(quizFilePath(id), "utf-8");
    return { quiz: JSON.parse(raw) as Quiz, version: 1 };
  } catch {
    return null;
  }
}

async function insertQuiz(quiz: Quiz): Promise<void> {
  if (isCloudEnabled()) {
    const res = await supabaseFetch("kpq_quizzes", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        id: quiz.id,
        admin_token: quiz.adminToken,
        data: quiz,
        pinned: Boolean(quiz.pinned),
        pinned_at: quiz.pinnedAt ?? null,
        version: 1,
        created_at: quiz.createdAt,
        updated_at: quiz.createdAt,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Supabase insertQuiz failed: ${res.status} ${text}`);
    }
    return;
  }

  await ensureDirs();
  const target = quizFilePath(quiz.id);
  const tmp = `${target}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(quiz, null, 2), "utf-8");
  await fs.rename(tmp, target);
}

/**
 * Atomic read-modify-write helper.
 * - Cloud: uses optimistic concurrency (version check) with retry loop
 * - Local: uses per-quiz in-process mutex + atomic file rename
 */
async function mutateQuizAtomic<T>(
  id: string,
  mutator: (quiz: Quiz) => { changed: boolean; result: T }
): Promise<T | null> {
  if (isCloudEnabled()) {
    for (let attempt = 0; attempt < 6; attempt++) {
      const current = await readQuizWithVersion(id);
      if (!current) return null;

      const { quiz, version } = current;
      const { changed, result } = mutator(quiz);
      if (!changed) return result;

      const res = await supabaseFetch(
        `kpq_quizzes?id=eq.${encodeURIComponent(id)}&version=eq.${version}`,
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            data: quiz,
            pinned: Boolean(quiz.pinned),
            pinned_at: quiz.pinnedAt ?? null,
            version: version + 1,
            updated_at: new Date().toISOString(),
          }),
        }
      );

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Supabase mutateQuiz failed: ${res.status} ${text}`);
      }
      const updatedRows = (await res.json()) as unknown[];
      if (updatedRows.length > 0) {
        return result;
      }
      // Concurrent write occurred; retry with fresh state
    }
    throw new Error("동시 요청이 많아 처리에 실패했습니다. 잠시 후 다시 시도해 주세요.");
  }

  return withQuizLock(id, async () => {
    const current = await readQuizWithVersion(id);
    if (!current) return null;
    const { quiz } = current;
    const { changed, result } = mutator(quiz);
    if (changed) {
      await ensureDirs();
      const target = quizFilePath(quiz.id);
      const tmp = `${target}.${crypto.randomBytes(4).toString("hex")}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(quiz, null, 2), "utf-8");
      await fs.rename(tmp, target);
    }
    return result;
  });
}

async function savePrizeImageBlob(
  quizId: string,
  prizeId: string,
  filename: string,
  buffer: Buffer,
  mimeType: string
): Promise<void> {
  if (isCloudEnabled()) {
    const res = await supabaseFetch("kpq_prize_images", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        id: `${quizId}:${prizeId}`,
        quiz_id: quizId,
        mime_type: mimeType,
        data_base64: buffer.toString("base64"),
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Supabase savePrizeImage failed: ${res.status} ${text}`);
    }
    return;
  }

  const quizUploadDir = path.join(UPLOADS_DIR, quizId);
  await fs.mkdir(quizUploadDir, { recursive: true });
  await fs.writeFile(path.join(quizUploadDir, filename), buffer);
}

async function readPrizeImageBlob(
  quizId: string,
  prizeId: string,
  filename: string,
  fallbackMimeType?: string
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  if (isCloudEnabled()) {
    const imageKey = `${quizId}:${prizeId}`;
    const res = await supabaseFetch(
      `kpq_prize_images?id=eq.${encodeURIComponent(imageKey)}&select=mime_type,data_base64&limit=1`
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as { mime_type: string; data_base64: string }[];
    if (!rows.length) return null;
    return {
      buffer: Buffer.from(rows[0].data_base64, "base64"),
      mimeType: rows[0].mime_type || fallbackMimeType || "image/png",
    };
  }

  try {
    const buffer = await fs.readFile(path.join(UPLOADS_DIR, quizId, filename));
    return { buffer, mimeType: fallbackMimeType || "image/png" };
  } catch {
    return null;
  }
}

// ============================================================================
// Public Store API
// ============================================================================

export const quizStore = {
  async createQuiz(input: CreateQuizInput): Promise<Quiz> {
    const id = generateShortId(8);
    const adminToken = generateToken(16);

    const prizes: PrizeItem[] = [];
    const pendingImages: {
      prizeId: string;
      filename: string;
      buffer: Buffer;
      mimeType: string;
    }[] = [];

    for (let i = 0; i < input.prizes.length; i++) {
      const p = input.prizes[i];
      const prizeId = `p_${i + 1}_${generateShortId(4)}`;
      let imageFilename: string | undefined;

      if (p.imageBuffer && p.imageBuffer.length > 0) {
        const ext = (p.imageExt || "png").replace(/[^a-zA-Z0-9]/g, "") || "png";
        imageFilename = `${prizeId}.${ext}`;
        pendingImages.push({
          prizeId,
          filename: imageFilename,
          buffer: p.imageBuffer,
          mimeType: p.imageMimeType || "image/png",
        });
      }

      prizes.push({
        id: prizeId,
        rankLabel: p.rankLabel.trim() || `${i + 1}등 선물`,
        title: p.title.trim(),
        code: p.code?.trim() || undefined,
        message: p.message?.trim() || undefined,
        imageFilename,
        imageMimeType: p.imageMimeType || undefined,
      });
    }

    const quiz: Quiz = {
      id,
      adminToken,
      hostPasswordHash: input.hostPasswordHash,
      title: input.title.trim(),
      hostName: input.hostName.trim() || "익명의 출제자",
      ogTitle: input.ogTitle.trim() || input.title.trim(),
      ogDescription:
        input.ogDescription.trim() ||
        `선착순 ${prizes.length}명에게 선물이! 지금 바로 퀴즈에 도전하세요.`,
      ogBadge: input.ogBadge.trim() || "🔥 선착순 퀴즈 이벤트",
      themeId: input.themeId,
      quizType: input.quizType,
      question: input.question.trim(),
      chosungPrompt: input.chosungPrompt?.trim() || undefined,
      choices: input.choices,
      correctChoiceIndex: input.correctChoiceIndex,
      acceptedAnswers: input.acceptedAnswers,
      ignoreSpaces: input.ignoreSpaces,
      ignoreCase: input.ignoreCase,
      hints: input.hints.map((h) => h.trim()).filter(Boolean),
      unlockHintOnWrong: input.unlockHintOnWrong,
      blurPrizeTeaser: input.blurPrizeTeaser,
      cooldownSeconds: input.cooldownSeconds,
      maxAttemptsPerUser: input.maxAttemptsPerUser,
      wrongMessages: input.wrongMessages.map((m) => m.trim()).filter(Boolean),
      openAt: input.openAt || undefined,
      distributionMode: input.distributionMode,
      prizes,
      status: "OPEN",
      createdAt: new Date().toISOString(),
      viewCount: 0,
      wrongAttempts: [],
    };

    // Insert quiz first (so FK on kpq_prize_images succeeds in cloud mode)
    await insertQuiz(quiz);

    for (const img of pendingImages) {
      await savePrizeImageBlob(id, img.prizeId, img.filename, img.buffer, img.mimeType);
    }

    return quiz;
  },

  async updateQuizByAdminToken(
    adminToken: string,
    input: CreateQuizInput
  ): Promise<Quiz | null> {
    const existing = await this.getQuizByAdminToken(adminToken);
    if (!existing) return null;

    const existingPrizeMap = new Map(existing.prizes.map((p) => [p.id, p]));
    const nextPrizes: PrizeItem[] = [];
    const pendingImages: {
      prizeId: string;
      filename: string;
      buffer: Buffer;
      mimeType: string;
    }[] = [];

    for (let i = 0; i < input.prizes.length; i++) {
      const p = input.prizes[i];
      const prev = p.existingPrizeId
        ? existingPrizeMap.get(p.existingPrizeId)
        : undefined;
      const prizeId = prev ? prev.id : `p_${i + 1}_${generateShortId(4)}`;

      let imageFilename: string | undefined;
      let imageMimeType: string | undefined;

      if (p.imageBuffer && p.imageBuffer.length > 0) {
        const ext = (p.imageExt || "png").replace(/[^a-zA-Z0-9]/g, "") || "png";
        imageFilename = `${prizeId}.${ext}`;
        imageMimeType = p.imageMimeType || "image/png";
        pendingImages.push({
          prizeId,
          filename: imageFilename,
          buffer: p.imageBuffer,
          mimeType: imageMimeType,
        });
      } else if (prev && prev.imageFilename) {
        imageFilename = prev.imageFilename;
        imageMimeType = prev.imageMimeType;
      }

      nextPrizes.push({
        id: prizeId,
        rankLabel: p.rankLabel.trim() || `${i + 1}등 선물`,
        title: p.title.trim(),
        code: p.code?.trim() || undefined,
        message: p.message?.trim() || undefined,
        imageFilename,
        imageMimeType,
        claimedBy: prev?.claimedBy,
      });
    }

    for (const img of pendingImages) {
      await savePrizeImageBlob(
        existing.id,
        img.prizeId,
        img.filename,
        img.buffer,
        img.mimeType
      );
    }

    return mutateQuizAtomic(existing.id, (quiz) => {
      if (input.hostPasswordHash) {
        quiz.hostPasswordHash = input.hostPasswordHash;
      }
      quiz.title = input.title.trim();
      quiz.hostName = input.hostName.trim() || "익명의 출제자";
      quiz.ogTitle = input.ogTitle.trim() || input.title.trim();
      quiz.ogDescription =
        input.ogDescription.trim() ||
        `선착순 ${nextPrizes.length}명에게 선물이! 지금 바로 퀴즈에 도전하세요.`;
      quiz.ogBadge = input.ogBadge.trim() || "🔥 선착순 퀴즈 이벤트";
      quiz.themeId = input.themeId;
      quiz.quizType = input.quizType;
      quiz.question = input.question.trim();
      quiz.chosungPrompt = input.chosungPrompt?.trim() || undefined;
      quiz.choices = input.choices;
      quiz.correctChoiceIndex = input.correctChoiceIndex;
      quiz.acceptedAnswers = input.acceptedAnswers;
      quiz.ignoreSpaces = input.ignoreSpaces;
      quiz.ignoreCase = input.ignoreCase;
      quiz.hints = input.hints.map((h) => h.trim()).filter(Boolean);
      quiz.unlockHintOnWrong = input.unlockHintOnWrong;
      quiz.blurPrizeTeaser = input.blurPrizeTeaser;
      quiz.cooldownSeconds = input.cooldownSeconds;
      quiz.maxAttemptsPerUser = input.maxAttemptsPerUser;
      quiz.wrongMessages = input.wrongMessages.map((m) => m.trim()).filter(Boolean);
      quiz.openAt = input.openAt || undefined;
      quiz.distributionMode = input.distributionMode;
      quiz.prizes = nextPrizes;

      const remaining = nextPrizes.filter((p) => !p.claimedBy).length;
      if (remaining > 0 && !quiz.closedManually) {
        quiz.status = "OPEN";
        quiz.closedAt = undefined;
      }

      return { changed: true, result: quiz };
    });
  },

  async getPublicQuiz(
    id: string,
    incrementView = false
  ): Promise<PublicQuizView | null> {
    if (!incrementView) {
      const current = await readQuizWithVersion(id);
      return current ? toPublicQuizView(current.quiz) : null;
    }

    return mutateQuizAtomic(id, (quiz) => {
      quiz.viewCount += 1;
      return { changed: true, result: toPublicQuizView(quiz) };
    });
  },

  async getQuizByAdminToken(adminToken: string): Promise<Quiz | null> {
    if (isCloudEnabled()) {
      const res = await supabaseFetch(
        `kpq_quizzes?admin_token=eq.${encodeURIComponent(adminToken)}&select=data&limit=1`
      );
      if (!res.ok) return null;
      const rows = (await res.json()) as { data: Quiz }[];
      return rows.length ? rows[0].data : null;
    }

    await ensureDirs();
    const files = await fs.readdir(QUIZZES_DIR);
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      try {
        const raw = await fs.readFile(path.join(QUIZZES_DIR, file), "utf-8");
        const quiz = JSON.parse(raw) as Quiz;
        if (quiz.adminToken === adminToken) {
          return quiz;
        }
      } catch {
        // ignore
      }
    }
    return null;
  },

  async getClaimedPrizeByToken(
    quizId: string,
    claimToken: string
  ): Promise<{ quiz: PublicQuizView; prize: ClaimedPrizePayload } | null> {
    const current = await readQuizWithVersion(quizId);
    if (!current) return null;
    const matched = current.quiz.prizes.find(
      (p) => p.claimedBy?.claimToken === claimToken
    );
    if (!matched) return null;
    return {
      quiz: toPublicQuizView(current.quiz),
      prize: toClaimedPrizePayload(matched),
    };
  },

  async submitAnswer(input: SubmitAnswerInput): Promise<SubmitAnswerResult> {
    const result = await mutateQuizAtomic<SubmitAnswerResult>(
      input.quizId,
      (quiz) => {
        if (quiz.openAt && new Date(quiz.openAt).getTime() > Date.now()) {
          return {
            changed: false,
            result: { status: "NOT_OPEN_YET", openAt: quiz.openAt },
          };
        }

        const cleanNickname = input.nickname.trim();

        const existingWin = quiz.prizes.find(
          (p) =>
            p.claimedBy &&
            (p.claimedBy.participantId === input.participantId ||
              p.claimedBy.nickname.toLowerCase() === cleanNickname.toLowerCase())
        );
        if (existingWin) {
          return {
            changed: false,
            result: {
              status: "ALREADY_WON",
              prize: toClaimedPrizePayload(existingWin),
              quiz: toPublicQuizView(quiz),
            },
          };
        }

        const unclaimed = quiz.prizes.filter((p) => !p.claimedBy);
        if (quiz.status === "CLOSED" || unclaimed.length === 0) {
          const needsClose = quiz.status !== "CLOSED";
          if (needsClose) {
            quiz.status = "CLOSED";
            quiz.closedAt = quiz.closedAt ?? new Date().toISOString();
          }
          return {
            changed: needsClose,
            result: { status: "CLOSED", quiz: toPublicQuizView(quiz) },
          };
        }

        let isCorrect = false;
        let submittedDisplay = input.answer.trim();

        if (quiz.quizType === "choice") {
          isCorrect =
            typeof input.choiceIndex === "number" &&
            input.choiceIndex === quiz.correctChoiceIndex;
          if (
            typeof input.choiceIndex === "number" &&
            quiz.choices?.[input.choiceIndex]
          ) {
            submittedDisplay = quiz.choices[input.choiceIndex];
          }
        } else {
          const normalizedInput = normalizeAnswer(
            input.answer,
            quiz.ignoreSpaces,
            quiz.ignoreCase
          );
          isCorrect = quiz.acceptedAnswers.some(
            (ans) =>
              normalizeAnswer(ans, quiz.ignoreSpaces, quiz.ignoreCase) ===
              normalizedInput
          );
        }

        if (!isCorrect) {
          quiz.wrongAttempts.unshift({
            id: generateShortId(6),
            nickname: cleanNickname || "익명 도전자",
            answer: submittedDisplay || "(빈 답안)",
            createdAt: new Date().toISOString(),
          });
          if (quiz.wrongAttempts.length > 200) {
            quiz.wrongAttempts = quiz.wrongAttempts.slice(0, 200);
          }

          const messages =
            quiz.wrongMessages.length > 0
              ? quiz.wrongMessages
              : ["땡! 아깝네요. 다시 도전해 보세요! 😜"];
          const reactionMessage =
            messages[Math.floor(Math.random() * messages.length)];

          return {
            changed: true,
            result: {
              status: "WRONG",
              reactionMessage,
              wrongAttemptCount: quiz.wrongAttempts.length,
              quiz: toPublicQuizView(quiz),
            },
          };
        }

        const currentClaimedCount = quiz.prizes.length - unclaimed.length;
        const rank = currentClaimedCount + 1;
        const targetPrize =
          quiz.distributionMode === "random"
            ? unclaimed[Math.floor(Math.random() * unclaimed.length)]
            : unclaimed[0];

        targetPrize.claimedBy = {
          participantId: input.participantId,
          nickname: cleanNickname || `당첨자 ${rank}`,
          claimedAt: new Date().toISOString(),
          rank,
          claimToken: generateToken(18),
        };

        const remainingAfter = quiz.prizes.filter((p) => !p.claimedBy).length;
        if (remainingAfter === 0) {
          quiz.status = "CLOSED";
          quiz.closedAt = new Date().toISOString();
        }

        return {
          changed: true,
          result: {
            status: "WON",
            prize: toClaimedPrizePayload(targetPrize),
            quiz: toPublicQuizView(quiz),
          },
        };
      }
    );

    return result ?? { status: "NOT_FOUND" };
  },

  async saveWinnerNote(
    quizId: string,
    claimToken: string,
    note: string
  ): Promise<PublicQuizView | null> {
    return mutateQuizAtomic(quizId, (quiz) => {
      const prize = quiz.prizes.find(
        (p) => p.claimedBy?.claimToken === claimToken
      );
      if (!prize || !prize.claimedBy) {
        return { changed: false, result: null };
      }
      prize.claimedBy.winnerNote = note.trim().slice(0, 80);
      return { changed: true, result: toPublicQuizView(quiz) };
    });
  },

  async getPrizeImage(
    quizId: string,
    prizeId: string,
    claimToken: string
  ): Promise<{ buffer: Buffer; mimeType: string } | null> {
    const current = await readQuizWithVersion(quizId);
    if (!current) return null;
    const prize = current.quiz.prizes.find(
      (p) => p.id === prizeId && p.claimedBy?.claimToken === claimToken
    );
    if (!prize || !prize.imageFilename) return null;
    return readPrizeImageBlob(
      current.quiz.id,
      prize.id,
      prize.imageFilename,
      prize.imageMimeType
    );
  },

  async getAdminPrizeImage(
    adminToken: string,
    prizeId: string
  ): Promise<{ buffer: Buffer; mimeType: string } | null> {
    const quiz = await this.getQuizByAdminToken(adminToken);
    if (!quiz) return null;
    const prize = quiz.prizes.find((p) => p.id === prizeId);
    if (!prize || !prize.imageFilename) return null;
    return readPrizeImageBlob(
      quiz.id,
      prize.id,
      prize.imageFilename,
      prize.imageMimeType
    );
  },

  async adminAction(
    adminToken: string,
    action: "close" | "reopen" | "reset"
  ): Promise<Quiz | null> {
    const found = await this.getQuizByAdminToken(adminToken);
    if (!found) return null;

    return mutateQuizAtomic(found.id, (quiz) => {
      if (action === "close") {
        quiz.status = "CLOSED";
        quiz.closedManually = true;
        quiz.closedAt = new Date().toISOString();
      } else if (action === "reopen") {
        const hasUnclaimed = quiz.prizes.some((p) => !p.claimedBy);
        if (hasUnclaimed) {
          quiz.status = "OPEN";
          quiz.closedManually = false;
          quiz.closedAt = undefined;
        }
      } else if (action === "reset") {
        quiz.prizes.forEach((p) => {
          p.claimedBy = undefined;
        });
        quiz.wrongAttempts = [];
        quiz.status = "OPEN";
        quiz.closedManually = false;
        quiz.closedAt = undefined;
      }
      return { changed: true, result: quiz };
    });
  },

  async verifyQuizOwner(id: string, unlockedHashes: string[]): Promise<boolean> {
    const current = await readQuizWithVersion(id);
    if (!current) return false;
    if (!current.quiz.hostPasswordHash) return true;
    return unlockedHashes.includes(current.quiz.hostPasswordHash);
  },

  async unlockQuizByPassword(
    id: string,
    passwordHash: string
  ): Promise<{ ok: true; adminToken: string } | { ok: false; notFound?: boolean }> {
    const current = await readQuizWithVersion(id);
    if (!current) return { ok: false, notFound: true };
    if (
      !current.quiz.hostPasswordHash ||
      current.quiz.hostPasswordHash === passwordHash
    ) {
      return { ok: true, adminToken: current.quiz.adminToken };
    }
    return { ok: false };
  },

  async listQuizzes(unlockedHashes: string[]): Promise<QuizListItem[]> {
    let items: QuizListItem[] = [];

    if (isCloudEnabled()) {
      const res = await supabaseFetch(
        "kpq_quizzes?select=data&order=pinned.desc,pinned_at.asc.nullslast,created_at.asc"
      );
      if (!res.ok) return [];
      const rows = (await res.json()) as { data: Quiz }[];
      items = rows.map((r) => toQuizListItem(r.data, unlockedHashes));
      return items;
    }

    await ensureDirs();
    const files = await fs.readdir(QUIZZES_DIR);
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      try {
        const raw = await fs.readFile(path.join(QUIZZES_DIR, file), "utf-8");
        const quiz = JSON.parse(raw) as Quiz;
        items.push(toQuizListItem(quiz, unlockedHashes));
      } catch {
        // ignore
      }
    }

    items.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.pinned && b.pinned) {
        return (
          new Date(a.pinnedAt || a.createdAt).getTime() -
          new Date(b.pinnedAt || b.createdAt).getTime()
        );
      }
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    return items;
  },

  async togglePinQuiz(id: string): Promise<Quiz | null> {
    return mutateQuizAtomic(id, (quiz) => {
      quiz.pinned = !quiz.pinned;
      quiz.pinnedAt = quiz.pinned ? new Date().toISOString() : undefined;
      return { changed: true, result: quiz };
    });
  },

  async deleteQuiz(id: string): Promise<"DELETED" | "NOT_FOUND" | "PINNED"> {
    if (isCloudEnabled()) {
      const current = await readQuizWithVersion(id);
      if (!current) return "NOT_FOUND";
      if (current.quiz.pinned) return "PINNED";

      const res = await supabaseFetch(
        `kpq_quizzes?id=eq.${encodeURIComponent(id)}&pinned=eq.false`,
        {
          method: "DELETE",
          headers: { Prefer: "return=representation" },
        }
      );
      if (!res.ok) return "NOT_FOUND";
      const rows = (await res.json()) as unknown[];
      return rows.length > 0 ? "DELETED" : "PINNED";
    }

    return withQuizLock(id, async () => {
      const current = await readQuizWithVersion(id);
      if (!current) return "NOT_FOUND";
      if (current.quiz.pinned) return "PINNED";
      await fs.rm(quizFilePath(id), { force: true });
      await fs.rm(path.join(UPLOADS_DIR, current.quiz.id), {
        recursive: true,
        force: true,
      });
      return "DELETED";
    });
  },

  async duplicateQuiz(id: string): Promise<Quiz | null> {
    const current = await readQuizWithVersion(id);
    if (!current) return null;
    const source = current.quiz;

    const newId = generateShortId(8);
    const newAdminToken = generateToken(16);

    const newPrizes: PrizeItem[] = [];
    const copiedImages: {
      prizeId: string;
      filename: string;
      buffer: Buffer;
      mimeType: string;
    }[] = [];

    for (let i = 0; i < source.prizes.length; i++) {
      const p = source.prizes[i];
      const newPrizeId = `p_${i + 1}_${generateShortId(4)}`;
      let newImageFilename: string | undefined;

      if (p.imageFilename) {
        const img = await readPrizeImageBlob(
          source.id,
          p.id,
          p.imageFilename,
          p.imageMimeType
        );
        if (img) {
          const ext = p.imageFilename.split(".").pop() || "png";
          newImageFilename = `${newPrizeId}.${ext}`;
          copiedImages.push({
            prizeId: newPrizeId,
            filename: newImageFilename,
            buffer: img.buffer,
            mimeType: img.mimeType,
          });
        }
      }

      newPrizes.push({
        id: newPrizeId,
        rankLabel: p.rankLabel,
        title: p.title,
        code: p.code,
        message: p.message,
        imageFilename: newImageFilename,
        imageMimeType: p.imageMimeType,
        claimedBy: undefined,
      });
    }

    const baseTitle = source.title.replace(/\s*\(복사본\)$/, "");
    const cloned: Quiz = {
      ...source,
      id: newId,
      adminToken: newAdminToken,
      title: `${baseTitle} (복사본)`,
      ogTitle: `${source.ogTitle.replace(/\s*\(복사본\)$/, "")} (복사본)`,
      prizes: newPrizes,
      status: "OPEN",
      closedManually: false,
      closedAt: undefined,
      pinned: false,
      pinnedAt: undefined,
      createdAt: new Date().toISOString(),
      viewCount: 0,
      wrongAttempts: [],
    };

    await insertQuiz(cloned);
    for (const img of copiedImages) {
      await savePrizeImageBlob(
        newId,
        img.prizeId,
        img.filename,
        img.buffer,
        img.mimeType
      );
    }

    return cloned;
  },
};
