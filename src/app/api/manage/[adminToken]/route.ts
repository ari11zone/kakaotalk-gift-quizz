import { NextResponse } from "next/server";
import {
  buildHostCookieOptions,
  createHostSessionToken,
  getAuthenticatedHostHashes,
  hashHostPassword,
} from "@/lib/auth";
import { CreatePrizeInput, CreateQuizInput, quizStore } from "@/lib/store";
import { DistributionMode, QuizType, ThemeId } from "@/lib/types";

export const runtime = "nodejs";

const VALID_THEMES: ThemeId[] = ["kakao", "coral", "mint", "violet", "midnight"];
const VALID_TYPES: QuizType[] = ["text", "choice", "chosung"];
const VALID_MODES: DistributionMode[] = ["ordered", "random"];

interface RawPrizeMeta {
  rankLabel?: string;
  title?: string;
  code?: string;
  message?: string;
  sourcePrizeId?: string;
}

interface RawUpdatePayload {
  hostPassword?: string;
  title?: string;
  hostName?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogBadge?: string;
  themeId?: ThemeId;
  quizType?: QuizType;
  question?: string;
  chosungPrompt?: string;
  choices?: string[];
  correctChoiceIndex?: number;
  acceptedAnswers?: string[];
  ignoreSpaces?: boolean;
  ignoreCase?: boolean;
  hints?: string[];
  unlockHintOnWrong?: boolean;
  blurPrizeTeaser?: boolean;
  cooldownSeconds?: number;
  maxAttemptsPerUser?: number;
  wrongMessages?: string[];
  openAt?: string;
  distributionMode?: DistributionMode;
  prizes?: RawPrizeMeta[];
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ adminToken: string }> }
) {
  const { adminToken } = await context.params;
  const quiz = await quizStore.getQuizByAdminToken(adminToken);
  if (!quiz) {
    return NextResponse.json(
      { error: "유효하지 않은 관리자 링크입니다." },
      { status: 404 }
    );
  }

  return NextResponse.json({ quiz });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ adminToken: string }> }
) {
  try {
    const { adminToken } = await context.params;
    const formData = await request.formData();
    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string") {
      return NextResponse.json(
        { error: "수정할 퀴즈 데이터가 누락되었습니다." },
        { status: 400 }
      );
    }

    const body = JSON.parse(rawPayload) as RawUpdatePayload;
    if (!body.title?.trim() || !body.question?.trim()) {
      return NextResponse.json(
        { error: "퀴즈 제목과 문제를 입력해 주세요." },
        { status: 400 }
      );
    }

    const quizType: QuizType = VALID_TYPES.includes(body.quizType as QuizType)
      ? (body.quizType as QuizType)
      : "text";
    const choices = (body.choices ?? []).map((c) => c.trim()).filter(Boolean);
    const acceptedAnswers = (body.acceptedAnswers ?? [])
      .map((a) => a.trim())
      .filter(Boolean);

    if (quizType === "choice" && choices.length < 2) {
      return NextResponse.json(
        { error: "객관식 보기는 최소 2개 이상 입력해 주세요." },
        { status: 400 }
      );
    }
    if (quizType !== "choice" && acceptedAnswers.length === 0) {
      return NextResponse.json(
        { error: "정답을 최소 1개 이상 입력해 주세요." },
        { status: 400 }
      );
    }

    const rawPrizes = body.prizes ?? [];
    if (rawPrizes.length === 0) {
      return NextResponse.json(
        { error: "선물을 최소 1개 이상 등록해 주세요." },
        { status: 400 }
      );
    }

    const prizes: CreatePrizeInput[] = [];
    for (let i = 0; i < rawPrizes.length; i++) {
      const meta = rawPrizes[i];
      if (!meta.title?.trim()) {
        return NextResponse.json(
          { error: `${i + 1}번째 선물의 이름을 입력해 주세요.` },
          { status: 400 }
        );
      }

      const fileEntry = formData.get(`prizeImage_${i}`);
      let imageBuffer: Buffer | undefined;
      let imageMimeType: string | undefined;
      let imageExt: string | undefined;

      if (fileEntry && fileEntry instanceof File && fileEntry.size > 0) {
        if (fileEntry.size > 10 * 1024 * 1024) {
          return NextResponse.json(
            { error: `${i + 1}번째 기프티콘 이미지는 10MB 이하만 업로드할 수 있습니다.` },
            { status: 400 }
          );
        }
        const arrayBuffer = await fileEntry.arrayBuffer();
        imageBuffer = Buffer.from(arrayBuffer);
        imageMimeType = fileEntry.type || "image/png";
        const extFromName = fileEntry.name.split(".").pop()?.toLowerCase();
        imageExt = extFromName || (imageMimeType.includes("jpeg") ? "jpg" : "png");
      }

      prizes.push({
        rankLabel: meta.rankLabel?.trim() || `${i + 1}등 선물`,
        title: meta.title.trim(),
        code: meta.code?.trim(),
        message: meta.message?.trim(),
        existingPrizeId: meta.sourcePrizeId,
        imageBuffer,
        imageMimeType,
        imageExt,
      });
    }

    const trimmedPassword = body.hostPassword?.trim() ?? "";
    const nextPasswordHash =
      trimmedPassword.length >= 2 ? hashHostPassword(trimmedPassword) : undefined;

    const input: CreateQuizInput = {
      hostPasswordHash: nextPasswordHash,
      title: body.title.trim(),
      hostName: body.hostName?.trim() || "익명의 출제자",
      ogTitle: body.ogTitle?.trim() || body.title.trim(),
      ogDescription:
        body.ogDescription?.trim() ||
        `선착순 ${prizes.length}명에게 선물이! 지금 바로 퀴즈에 도전해 보세요.`,
      ogBadge: body.ogBadge?.trim() || "🔥 선착순 퀴즈 이벤트",
      themeId: VALID_THEMES.includes(body.themeId as ThemeId)
        ? (body.themeId as ThemeId)
        : "kakao",
      quizType,
      question: body.question.trim(),
      chosungPrompt: body.chosungPrompt?.trim(),
      choices: quizType === "choice" ? choices : undefined,
      correctChoiceIndex: quizType === "choice" ? body.correctChoiceIndex : undefined,
      acceptedAnswers,
      ignoreSpaces: body.ignoreSpaces ?? true,
      ignoreCase: body.ignoreCase ?? true,
      hints: (body.hints ?? []).slice(0, 2),
      unlockHintOnWrong: body.unlockHintOnWrong ?? true,
      blurPrizeTeaser: body.blurPrizeTeaser ?? true,
      cooldownSeconds: Math.min(30, Math.max(0, Number(body.cooldownSeconds ?? 3))),
      maxAttemptsPerUser: Math.min(20, Math.max(0, Number(body.maxAttemptsPerUser ?? 0))),
      wrongMessages: body.wrongMessages ?? [],
      openAt: body.openAt || undefined,
      distributionMode: VALID_MODES.includes(body.distributionMode as DistributionMode)
        ? (body.distributionMode as DistributionMode)
        : "ordered",
      prizes,
    };

    const updated = await quizStore.updateQuizByAdminToken(adminToken, input);
    if (!updated) {
      return NextResponse.json(
        { error: "유효하지 않은 관리자 링크입니다." },
        { status: 404 }
      );
    }

    const res = NextResponse.json({
      id: updated.id,
      adminToken: updated.adminToken,
      sharePath: `/q/${updated.id}`,
      managePath: `/manage/${updated.adminToken}`,
      updated: true,
    });
    if (nextPasswordHash) {
      const existingHashes = await getAuthenticatedHostHashes();
      res.cookies.set({
        ...buildHostCookieOptions(),
        value: createHostSessionToken([...existingHashes, nextPasswordHash]),
      });
    }
    return res;
  } catch (error) {
    console.error("Failed to update quiz:", error);
    return NextResponse.json(
      { error: "퀴즈 수정 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ adminToken: string }> }
) {
  try {
    const { adminToken } = await context.params;
    const body = (await request.json()) as { action?: "close" | "reopen" | "reset" };
    if (!body.action || !["close", "reopen", "reset"].includes(body.action)) {
      return NextResponse.json({ error: "잘못된 관리자 액션입니다." }, { status: 400 });
    }

    const updated = await quizStore.adminAction(adminToken, body.action);
    if (!updated) {
      return NextResponse.json(
        { error: "유효하지 않은 관리자 링크입니다." },
        { status: 404 }
      );
    }

    return NextResponse.json({ quiz: updated });
  } catch (error) {
    console.error("Failed admin action:", error);
    return NextResponse.json(
      { error: "관리자 요청 처리 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
