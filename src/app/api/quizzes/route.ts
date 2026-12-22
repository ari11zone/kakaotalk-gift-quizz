import { NextResponse } from "next/server";
import {
  buildHostCookieOptions,
  createHostSessionToken,
  getAuthenticatedHostHash,
  hashHostPassword,
} from "@/lib/auth";
import { CreatePrizeInput, CreateQuizInput, quizStore } from "@/lib/store";
import { DistributionMode, QuizType, ThemeId } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  try {
    const hostHash = await getAuthenticatedHostHash();
    if (!hostHash) {
      return NextResponse.json(
        { error: "출제자 비밀번호 인증이 필요합니다.", requiresAuth: true },
        { status: 401 }
      );
    }
    const quizzes = await quizStore.listQuizzes(hostHash);
    return NextResponse.json({ quizzes });
  } catch (error) {
    console.error("Failed to list quizzes:", error);
    return NextResponse.json(
      { error: "퀴즈 목록을 불러오는 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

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

interface RawQuizPayload {
  sourceAdminToken?: string;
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

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string") {
      return NextResponse.json(
        { error: "퀴즈 설정 데이터(payload)가 누락되었습니다." },
        { status: 400 }
      );
    }

    const body = JSON.parse(rawPayload) as RawQuizPayload;

    const existingHostHash = await getAuthenticatedHostHash();
    const trimmedPassword = body.hostPassword?.trim() ?? "";
    let hostPasswordHash = existingHostHash ?? undefined;
    if (trimmedPassword.length >= 2) {
      hostPasswordHash = hashHostPassword(trimmedPassword);
    }
    if (!hostPasswordHash) {
      return NextResponse.json(
        { error: "내 퀴즈 목록 보호를 위해 출제자 비밀번호(2자 이상)를 입력해 주세요." },
        { status: 400 }
      );
    }

    if (!body.title?.trim()) {
      return NextResponse.json({ error: "퀴즈 제목을 입력해 주세요." }, { status: 400 });
    }
    if (!body.question?.trim()) {
      return NextResponse.json({ error: "퀴즈 문제를 입력해 주세요." }, { status: 400 });
    }

    const quizType: QuizType = VALID_TYPES.includes(body.quizType as QuizType)
      ? (body.quizType as QuizType)
      : "text";

    const choices = (body.choices ?? []).map((c) => c.trim()).filter(Boolean);
    const acceptedAnswers = (body.acceptedAnswers ?? [])
      .map((a) => a.trim())
      .filter(Boolean);

    if (quizType === "choice") {
      if (choices.length < 2) {
        return NextResponse.json(
          { error: "객관식 보기는 최소 2개 이상 입력해 주세요." },
          { status: 400 }
        );
      }
      if (
        typeof body.correctChoiceIndex !== "number" ||
        body.correctChoiceIndex < 0 ||
        body.correctChoiceIndex >= choices.length
      ) {
        return NextResponse.json(
          { error: "객관식 정답 보기를 선택해 주세요." },
          { status: 400 }
        );
      }
    } else if (acceptedAnswers.length === 0) {
      return NextResponse.json(
        { error: "정답을 최소 1개 이상 입력해 주세요." },
        { status: 400 }
      );
    }

    const rawPrizes = body.prizes ?? [];
    if (rawPrizes.length === 0) {
      return NextResponse.json(
        { error: "선물(기프티콘)을 최소 1개 이상 등록해 주세요." },
        { status: 400 }
      );
    }
    if (rawPrizes.length > 20) {
      return NextResponse.json(
        { error: "선물은 최대 20개까지 등록할 수 있습니다." },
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
      } else if (body.sourceAdminToken && meta.sourcePrizeId) {
        const existingImg = await quizStore.getAdminPrizeImage(
          body.sourceAdminToken,
          meta.sourcePrizeId
        );
        if (existingImg) {
          imageBuffer = existingImg.buffer;
          imageMimeType = existingImg.mimeType;
          imageExt = existingImg.mimeType.includes("jpeg") ? "jpg" : "png";
        }
      }

      prizes.push({
        rankLabel: meta.rankLabel?.trim() || `${i + 1}등 선물`,
        title: meta.title.trim(),
        code: meta.code?.trim(),
        message: meta.message?.trim(),
        imageBuffer,
        imageMimeType,
        imageExt,
      });
    }

    const input: CreateQuizInput = {
      hostPasswordHash,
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

    const created = await quizStore.createQuiz(input);

    const res = NextResponse.json(
      {
        id: created.id,
        adminToken: created.adminToken,
        sharePath: `/q/${created.id}`,
        managePath: `/manage/${created.adminToken}`,
      },
      { status: 201 }
    );
    // Automatically sign in the host for their own quiz list
    res.cookies.set({
      ...buildHostCookieOptions(),
      value: createHostSessionToken(hostPasswordHash),
    });
    return res;
  } catch (error) {
    console.error("Failed to create quiz:", error);
    return NextResponse.json(
      { error: "퀴즈 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
