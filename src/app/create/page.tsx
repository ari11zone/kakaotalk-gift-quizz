"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  ImagePlus,
  LayoutDashboard,
  Lock,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  Trophy,
  Wand2,
} from "lucide-react";
import { KakaoPreviewCard } from "@/components/KakaoPreviewCard";
import { KakaoShareButtons } from "@/components/KakaoShareButtons";
import {
  extractChosung,
  OG_BADGE_PRESETS,
  PRIZE_MESSAGE_PRESETS,
  QUIZ_QUESTION_PRESETS,
  QUIZ_THEMES,
  QUIZ_TITLE_PRESETS,
  WRONG_MESSAGE_PRESETS,
} from "@/lib/presets";
import { DistributionMode, Quiz, QuizType, ThemeId } from "@/lib/types";

interface PrizeDraft {
  localId: string;
  sourcePrizeId?: string;
  rankLabel: string;
  title: string;
  code: string;
  message: string;
  file: File | null;
  previewUrl: string | null;
}

interface CreatedQuizResult {
  id: string;
  adminToken: string;
  sharePath: string;
  managePath: string;
}

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function CreateQuizContent() {
  const searchParams = useSearchParams();
  const editToken = searchParams.get("edit");
  const copyFromToken = editToken ? null : searchParams.get("copyFrom");
  const sourceToken = editToken || copyFromToken;
  const isEditMode = Boolean(editToken);

  const [loadedQuizTitle, setLoadedQuizTitle] = useState<string | null>(null);
  const [isLoadedScheduled, setIsLoadedScheduled] = useState(false);
  const [loadingSource, setLoadingSource] = useState(Boolean(sourceToken));
  const [title, setTitle] = useState("");
  const [hostName, setHostName] = useState("");
  const [hostPassword, setHostPassword] = useState("");
  const [showHostPassword, setShowHostPassword] = useState(false);
  const [hasHostSession, setHasHostSession] = useState(false);
  const [themeId, setThemeId] = useState<ThemeId>("kakao");

  // Question
  const [quizType, setQuizType] = useState<QuizType>("text");
  const [question, setQuestion] = useState("");
  const [chosungPrompt, setChosungPrompt] = useState("");
  const [acceptedAnswersText, setAcceptedAnswersText] = useState("");
  const [choices, setChoices] = useState<string[]>(["", "", "", ""]);
  const [correctChoiceIndex, setCorrectChoiceIndex] = useState<number>(0);
  const [ignoreSpaces, setIgnoreSpaces] = useState(true);
  const [ignoreCase, setIgnoreCase] = useState(true);

  // Hints & Fun Rules
  const [hint1, setHint1] = useState("");
  const [hint2, setHint2] = useState("");
  const [unlockHintOnWrong, setUnlockHintOnWrong] = useState(true);
  const [blurPrizeTeaser, setBlurPrizeTeaser] = useState(true);
  const [cooldownSeconds, setCooldownSeconds] = useState(3);
  const [maxAttemptsPerUser, setMaxAttemptsPerUser] = useState(0);
  const [wrongMessages, setWrongMessages] = useState<string[]>([
    WRONG_MESSAGE_PRESETS[0],
    WRONG_MESSAGE_PRESETS[1],
    WRONG_MESSAGE_PRESETS[3],
  ]);
  const [customWrongInput, setCustomWrongInput] = useState("");
  const [openAt, setOpenAt] = useState("");

  // Prizes (Multi-prize!)
  const [distributionMode, setDistributionMode] =
    useState<DistributionMode>("ordered");
  const [prizes, setPrizes] = useState<PrizeDraft[]>([
    {
      localId: "prize-1",
      rankLabel: "1등 선물",
      title: "",
      code: "",
      message: "",
      file: null,
      previewUrl: null,
    },
  ]);

  // Kakao OG Preview
  const [ogBadge, setOgBadge] = useState(OG_BADGE_PRESETS[0]);
  const [ogTitle, setOgTitle] = useState("");
  const [ogDescription, setOgDescription] = useState("");

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedQuizResult | null>(null);

  // Check if host already has an active password session
  useEffect(() => {
    fetch("/api/auth/host", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated) setHasHostSession(true);
      })
      .catch(() => {});
  }, []);

  // Pre-fill form when editing (?edit=adminToken) or copying (?copyFrom=adminToken)
  useEffect(() => {
    if (!sourceToken) {
      setLoadingSource(false);
      return;
    }
    let cancelled = false;
    setLoadingSource(true);
    fetch(`/api/manage/${encodeURIComponent(sourceToken)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (!data.quiz) {
          setError(
            isEditMode
              ? "편집할 퀴즈를 불러올 수 없습니다."
              : "복사할 퀴즈를 불러올 수 없습니다."
          );
          return;
        }
        const q = data.quiz as Quiz;
        setLoadedQuizTitle(q.title);
        setIsLoadedScheduled(
          Boolean(q.openAt && new Date(q.openAt).getTime() > Date.now())
        );

        if (isEditMode) {
          setTitle(q.title);
          setOgTitle(q.ogTitle || q.title);
          setOpenAt(toDatetimeLocalValue(q.openAt));
        } else {
          const baseTitle = q.title.replace(/\s*\(복사본\)$/, "");
          setTitle(`${baseTitle} (복사본)`);
          setOgTitle(
            `${(q.ogTitle || q.title).replace(/\s*\(복사본\)$/, "")} (복사본)`
          );
          setOpenAt("");
        }

        setHostName(q.hostName || "");
        setThemeId(q.themeId);
        setQuizType(q.quizType);
        setQuestion(q.question);
        setChosungPrompt(q.chosungPrompt || "");
        setAcceptedAnswersText((q.acceptedAnswers ?? []).join(", "));
        if (q.choices && q.choices.length > 0) {
          setChoices([...q.choices, "", "", "", ""].slice(0, 4));
          setCorrectChoiceIndex(q.correctChoiceIndex ?? 0);
        }
        setIgnoreSpaces(q.ignoreSpaces);
        setIgnoreCase(q.ignoreCase);
        setHint1(q.hints?.[0] || "");
        setHint2(q.hints?.[1] || "");
        setUnlockHintOnWrong(q.unlockHintOnWrong);
        setBlurPrizeTeaser(q.blurPrizeTeaser);
        setCooldownSeconds(q.cooldownSeconds);
        setMaxAttemptsPerUser(q.maxAttemptsPerUser);
        if (q.wrongMessages && q.wrongMessages.length > 0) {
          setWrongMessages(q.wrongMessages);
        }
        setDistributionMode(q.distributionMode);
        setOgBadge(q.ogBadge || OG_BADGE_PRESETS[0]);
        setOgDescription(q.ogDescription || "");
        setPrizes(
          q.prizes.map((p, idx) => ({
            localId: `loaded-prize-${idx}-${Date.now()}`,
            sourcePrizeId: isEditMode
              ? p.id
              : p.imageFilename
              ? p.id
              : undefined,
            rankLabel: p.rankLabel,
            title: p.title,
            code: p.code || "",
            message: p.message || "",
            file: null,
            previewUrl: p.imageFilename
              ? `/api/manage/${encodeURIComponent(sourceToken)}/prize-image?prizeId=${encodeURIComponent(p.id)}`
              : null,
          }))
        );
      })
      .catch(() => {
        if (!cancelled) {
          setError("퀴즈 정보를 불러오는 중 오류가 발생했습니다.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSource(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEditMode, sourceToken]);

  const addPrize = () => {
    const nextIdx = prizes.length + 1;
    setPrizes((prev) => [
      ...prev,
      {
        localId: `prize-${Date.now()}-${nextIdx}`,
        rankLabel: `${nextIdx}등 선물`,
        title: "",
        code: "",
        message: "",
        file: null,
        previewUrl: null,
      },
    ]);
  };

  const removePrize = (localId: string) => {
    if (prizes.length <= 1) return;
    setPrizes((prev) => prev.filter((p) => p.localId !== localId));
  };

  const updatePrize = (localId: string, patch: Partial<PrizeDraft>) => {
    setPrizes((prev) =>
      prev.map((p) => (p.localId === localId ? { ...p, ...patch } : p))
    );
  };

  const handleImageChange = (localId: string, file: File | null) => {
    if (!file) {
      updatePrize(localId, { file: null, previewUrl: null, sourcePrizeId: undefined });
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    updatePrize(localId, { file, previewUrl, sourcePrizeId: undefined });
  };

  const toggleWrongPreset = (msg: string) => {
    setWrongMessages((prev) =>
      prev.includes(msg) ? prev.filter((m) => m !== msg) : [...prev, msg]
    );
  };

  const addCustomWrongMessage = () => {
    const trimmed = customWrongInput.trim();
    if (!trimmed) return;
    if (!wrongMessages.includes(trimmed)) {
      setWrongMessages((prev) => [...prev, trimmed]);
    }
    setCustomWrongInput("");
  };

  const handleAutoChosung = () => {
    const firstAns = acceptedAnswersText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)[0];
    if (firstAns) {
      setChosungPrompt(extractChosung(firstAns));
    }
  };

  const handleApplyQuestionPreset = (presetId: string) => {
    const preset = QUIZ_QUESTION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setQuizType(preset.quizType);
    setQuestion(preset.question);
    if (preset.quizType === "choice") {
      const padded = [...(preset.choices ?? []), "", "", "", ""].slice(0, 4);
      setChoices(padded);
      setCorrectChoiceIndex(preset.correctChoiceIndex ?? 0);
    } else {
      setAcceptedAnswersText(preset.acceptedAnswers ?? "");
      if (preset.quizType === "chosung") {
        setChosungPrompt(preset.chosungPrompt ?? "");
      }
    }
    setHint1(preset.hint1 ?? "");
    setHint2(preset.hint2 ?? "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const acceptedAnswers = acceptedAnswersText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const cleanChoices = choices.map((c) => c.trim()).filter(Boolean);

    if (!title.trim()) {
      setError("퀴즈 제목을 입력해 주세요.");
      return;
    }
    if (!isEditMode && !hasHostSession && hostPassword.trim().length < 2) {
      setError("내 퀴즈 목록 보호를 위해 출제자 비밀번호(2자 이상)를 입력해 주세요.");
      return;
    }
    if (!question.trim()) {
      setError("퀴즈 문제를 입력해 주세요.");
      return;
    }
    if (quizType === "choice" && cleanChoices.length < 2) {
      setError("객관식 보기를 최소 2개 이상 입력해 주세요.");
      return;
    }
    if (quizType !== "choice" && acceptedAnswers.length === 0) {
      setError("정답을 최소 1개 이상 입력해 주세요.");
      return;
    }
    if (prizes.some((p) => !p.title.trim())) {
      setError("모든 선물의 이름(예: 스타벅스 아메리카노)을 입력해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      const payload = {
        sourceAdminToken: copyFromToken || undefined,
        hostPassword: hostPassword.trim() || undefined,
        title: title.trim(),
        hostName: hostName.trim() || "익명의 출제자",
        ogTitle: ogTitle.trim() || title.trim(),
        ogDescription:
          ogDescription.trim() ||
          `선착순 ${prizes.length}명에게 선물이! 지금 바로 퀴즈에 도전해 보세요.`,
        ogBadge,
        themeId,
        quizType,
        question: question.trim(),
        chosungPrompt: quizType === "chosung" ? chosungPrompt.trim() : undefined,
        choices: quizType === "choice" ? cleanChoices : undefined,
        correctChoiceIndex:
          quizType === "choice"
            ? Math.min(correctChoiceIndex, cleanChoices.length - 1)
            : undefined,
        acceptedAnswers,
        ignoreSpaces,
        ignoreCase,
        hints: [hint1, hint2].map((h) => h.trim()).filter(Boolean),
        unlockHintOnWrong,
        blurPrizeTeaser,
        cooldownSeconds,
        maxAttemptsPerUser,
        wrongMessages,
        openAt: openAt ? new Date(openAt).toISOString() : undefined,
        distributionMode: prizes.length > 1 ? distributionMode : "ordered",
        prizes: prizes.map((p) => ({
          rankLabel: p.rankLabel.trim(),
          title: p.title.trim(),
          code: p.code.trim(),
          message: p.message.trim(),
          sourcePrizeId: p.file ? undefined : p.sourcePrizeId,
        })),
      };

      formData.append("payload", JSON.stringify(payload));
      prizes.forEach((p, idx) => {
        if (p.file) {
          formData.append(`prizeImage_${idx}`, p.file);
        }
      });

      const endpoint = isEditMode
        ? `/api/manage/${encodeURIComponent(editToken!)}`
        : "/api/quizzes";
      const res = await fetch(endpoint, {
        method: isEditMode ? "PUT" : "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            (isEditMode ? "퀴즈 수정에 실패했습니다." : "퀴즈 생성에 실패했습니다.")
        );
        return;
      }

      setCreated(data as CreatedQuizResult);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("네트워크 오류가 발생했습니다. 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${created.sharePath}`
        : created.sharePath;
    const manageUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${created.managePath}`
        : created.managePath;

    return (
      <main className="min-h-screen bg-gradient-to-b from-[#FFFBEA] to-[#F8F9FB] px-4 py-10">
        <div className="mx-auto max-w-xl animate-pop-in space-y-6">
          <div className="rounded-3xl border border-amber-200 bg-white p-7 shadow-xl text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#FEE500] shadow-md">
              <CheckCircle2 className="h-9 w-9 text-[#3C1E1E]" />
            </div>
            <h1 className="mt-4 text-2xl font-black text-zinc-900">
              {isEditMode ? "퀴즈 수정이 완료되었어요! ✅" : "퀴즈가 완성되었어요! 🎉"}
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              {isEditMode
                ? "기존 공유 링크는 그대로 유지되며 변경된 내용이 즉시 반영되었습니다."
                : "이제 카카오톡 채팅방에 링크를 공유하고 친구들의 반응을 구경해 보세요!"}
            </p>

            <div className="mt-6">
              <KakaoShareButtons
                quizId={created.id}
                ogTitle={ogTitle || title}
                ogDescription={
                  ogDescription ||
                  `선착순 ${prizes.length}명에게 선물이! 지금 바로 도전해 보세요.`
                }
              />
            </div>

            <div className="mt-6 space-y-3 text-left">
              <div className="rounded-2xl bg-zinc-50 p-4 border border-zinc-200/80">
                <p className="text-xs font-bold text-zinc-500">
                  🔗 참여자 공유 링크 (카톡방에 붙여넣기)
                </p>
                <p className="mt-1 break-all text-sm font-semibold text-zinc-900">
                  {shareUrl}
                </p>
                <Link
                  href={created.sharePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:underline"
                >
                  참여자 화면 직접 열어보기
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="rounded-2xl bg-amber-50/70 p-4 border border-amber-200">
                <p className="text-xs font-bold text-amber-900">
                  👀 출제자 전용 관전 & 관리 링크 (절대 공유 금지!)
                </p>
                <p className="mt-1 break-all text-xs text-amber-800">
                  {manageUrl}
                </p>
                <p className="mt-1.5 text-[11px] text-amber-700">
                  친구들이 적은 웃긴 오답을 실시간으로 구경하고, 당첨자 확인·조기
                  마감·리셋을 할 수 있어요.
                </p>
                <Link
                  href={created.managePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#FEE500]" />
                  실시간 관전 대시보드 열기
                </Link>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4">
            <Link
              href="/quizzes"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-bold text-zinc-700 hover:text-zinc-900 underline"
            >
              📋 내 퀴즈 목록 보기
            </Link>
            <span className="text-zinc-300">|</span>
            <button
              type="button"
              onClick={() => setCreated(null)}
              className="text-sm font-semibold text-zinc-500 hover:text-zinc-900 cursor-pointer"
            >
              + 새 퀴즈 하나 더 만들기
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8F9FB] pb-20">
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-zinc-600 hover:text-zinc-900"
          >
            <ArrowLeft className="h-4 w-4" />
            홈으로
          </Link>
          <h1 className="text-sm font-black text-zinc-900">
            {isEditMode ? "✏️ 카톡 경품 퀴즈 편집" : "🎁 카톡 경품 퀴즈 만들기"}
          </h1>
          <Link
            href="/quizzes"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-zinc-600 hover:text-zinc-900"
          >
            내 목록
          </Link>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mx-auto mt-6 grid max-w-5xl gap-6 px-4 lg:grid-cols-12"
      >
        {/* Left: Main Form */}
        <div className="space-y-6 lg:col-span-7">
          {loadingSource ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
              📋 퀴즈 내용을 불러오는 중입니다...
            </div>
          ) : isEditMode && loadedQuizTitle ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900">
              {isLoadedScheduled
                ? `⏰ 예약 대기 중인 "${loadedQuizTitle}" 퀴즈를 편집 중입니다! 오픈 전까지 언제든 자유롭게 수정·저장할 수 있어요.`
                : `✏️ "${loadedQuizTitle}" 퀴즈를 편집 중입니다. 저장해도 기존 공유 링크는 그대로 유지됩니다.`}
            </div>
          ) : loadedQuizTitle ? (
            <div className="rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-xs font-bold text-violet-900">
              📋 &ldquo;{loadedQuizTitle}&rdquo; 퀴즈를 복사해 불러왔어요! 원하는 부분만 수정한 뒤 아래 버튼으로 새 퀴즈를 등록해 보세요.
            </div>
          ) : null}

          {error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              ⚠️ {error}
            </div>
          ) : null}

          {/* 1. 기본 정보 & 테마 */}
          <section className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-black text-[#FEE500]">
                1
              </span>
              <h2 className="text-base font-extrabold text-zinc-900">
                기본 정보 & 분위기 테마
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-zinc-700">
                  퀴즈 제목 *
                </label>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) setTitle(e.target.value);
                  }}
                  className="w-full rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs font-semibold text-amber-950 focus:border-zinc-900 focus:outline-none cursor-pointer"
                >
                  <option value="">✨ 추천 퀴즈 제목에서 선택하기 (선택 후 수정 가능)</option>
                  {QUIZ_TITLE_PRESETS.map((preset) => (
                    <option key={preset} value={preset}>
                      {preset}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 오늘 점심 스벅 쏩니다! ☕"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-bold text-zinc-700">
                  출제자 이름 (닉네임)
                </label>
                <div className="hidden sm:block h-[34px]" />
                <input
                  type="text"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  placeholder="예: LHJ"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* 출제자 비밀번호 (내 목록 보호용) */}
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-extrabold text-zinc-800">
                  <Lock className="h-3.5 w-3.5 text-amber-600" />
                  출제자 비밀번호 (내 퀴즈 목록 잠금용)
                  {!isEditMode && !hasHostSession ? " *" : " (선택)"}
                </label>
                {hasHostSession ? (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-700">
                    ✓ 로그인됨 (비워두면 기존 비밀번호 유지)
                  </span>
                ) : null}
              </div>
              <div className="relative">
                <input
                  type={showHostPassword ? "text" : "password"}
                  value={hostPassword}
                  onChange={(e) => setHostPassword(e.target.value)}
                  placeholder={
                    isEditMode || hasHostSession
                      ? "변경할 경우에만 새 비밀번호 입력 (비워두면 유지)"
                      : "예: 1234 (2자 이상, 내 퀴즈 목록 열 때 사용)"
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 pr-10 text-sm focus:border-zinc-900 focus:outline-none"
                  required={!isEditMode && !hasHostSession}
                />
                <button
                  type="button"
                  onClick={() => setShowHostPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                  aria-label="비밀번호 표시 전환"
                >
                  {showHostPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="text-[11px] text-zinc-500">
                🔒 다른 친구가 <code>/quizzes</code> 주소로 들어와도 비밀번호를 모르면 내 퀴즈 목록과 정답을 절대 볼 수 없습니다. 같은 비밀번호를 쓰면 내 퀴즈들이 한 목록에 모입니다.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-2">
                카드 & 카톡 썸네일 테마
              </label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {(Object.keys(QUIZ_THEMES) as ThemeId[]).map((id) => {
                  const t = QUIZ_THEMES[id];
                  const active = themeId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setThemeId(id)}
                      className={`flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-xs font-bold transition cursor-pointer ${
                        active
                          ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      <span
                        className={`h-5 w-10 rounded-full bg-gradient-to-r ${t.gradient}`}
                      />
                      <span className="truncate text-[11px]">
                        {t.emoji} {t.name.split(" ")[1] ?? t.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. 문제 & 정답 설정 */}
          <section className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-black text-[#FEE500]">
                  2
                </span>
                <h2 className="text-base font-extrabold text-zinc-900">
                  문제 & 정답 설정
                </h2>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-600 mb-1.5">
                ⚡ 추천 문제 템플릿 불러오기 (선택하면 문제·정답·힌트가 자동 입력되며 자유롭게 수정할 수 있어요)
              </label>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) handleApplyQuestionPreset(e.target.value);
                }}
                className="w-full rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs font-semibold text-amber-950 focus:border-zinc-900 focus:outline-none cursor-pointer"
              >
                <option value="">✨ 추천 문제 보기에서 선택하기 (총 30개 · 유형별 10개씩)</option>
                <optgroup label="✍️ 주관식 추천 문제 (10개)">
                  {QUIZ_QUESTION_PRESETS.filter((p) => p.quizType === "text").map(
                    (preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    )
                  )}
                </optgroup>
                <optgroup label="☑️ 객관식 추천 문제 (10개)">
                  {QUIZ_QUESTION_PRESETS.filter((p) => p.quizType === "choice").map(
                    (preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    )
                  )}
                </optgroup>
                <optgroup label="🔤 초성 퀴즈 추천 문제 (10개)">
                  {QUIZ_QUESTION_PRESETS.filter((p) => p.quizType === "chosung").map(
                    (preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.label}
                      </option>
                    )
                  )}
                </optgroup>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "text", label: "✍️ 주관식" },
                  { id: "choice", label: "☑️ 객관식" },
                  { id: "chosung", label: "🔤 초성 퀴즈" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setQuizType(item.id)}
                  className={`rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                    quizType === item.id
                      ? "border-zinc-900 bg-zinc-900 text-[#FEE500]"
                      : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                문제 내용 *
              </label>
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="예: 내가 요즘 매일 마시는 최애 카페 메뉴 이름은?"
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
                required
              />
            </div>

            {quizType === "choice" ? (
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-zinc-700">
                  객관식 보기 (정답 보기를 클릭해 체크하세요) *
                </label>
                {choices.map((choice, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCorrectChoiceIndex(idx)}
                      className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                        correctChoiceIndex === idx
                          ? "bg-emerald-600 text-white"
                          : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                      }`}
                    >
                      {correctChoiceIndex === idx ? "정답 ✓" : `${idx + 1}번`}
                    </button>
                    <input
                      type="text"
                      value={choice}
                      onChange={(e) => {
                        const next = [...choices];
                        next[idx] = e.target.value;
                        setChoices(next);
                      }}
                      placeholder={`${idx + 1}번 보기 입력${idx >= 2 ? " (선택)" : ""}`}
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                    정답 입력 *{" "}
                    <span className="font-normal text-zinc-400">
                      (쉼표로 복수 정답 허용 가능: 예: 아아, 아이스아메리카노)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={acceptedAnswersText}
                    onChange={(e) => setAcceptedAnswersText(e.target.value)}
                    placeholder="예: 아이스 아메리카노, 아아"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm focus:border-zinc-900 focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                {quizType === "chosung" ? (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-bold text-zinc-700">
                        초성 힌트 표시 *
                      </label>
                      <button
                        type="button"
                        onClick={handleAutoChosung}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-200 cursor-pointer"
                      >
                        <Wand2 className="h-3 w-3" />
                        정답에서 초성 자동 추출
                      </button>
                    </div>
                    <input
                      type="text"
                      value={chosungPrompt}
                      onChange={(e) => setChosungPrompt(e.target.value)}
                      placeholder="예: ㅇㅇㅅ ㅇㅁㄹㅋㄴ"
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-base font-black tracking-widest focus:border-zinc-900 focus:bg-white focus:outline-none"
                    />
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-4 pt-1 text-xs text-zinc-600">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ignoreSpaces}
                      onChange={(e) => setIgnoreSpaces(e.target.checked)}
                      className="rounded"
                    />
                    띄어쓰기 무시
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ignoreCase}
                      onChange={(e) => setIgnoreCase(e.target.checked)}
                      className="rounded"
                    />
                    영문 대소문자 무시
                  </label>
                </div>
              </div>
            )}

            {/* 힌트 */}
            <div className="border-t border-zinc-100 pt-4 space-y-2.5">
              <p className="text-xs font-bold text-zinc-700">💡 힌트 (선택, 최대 2개)</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={hint1}
                  onChange={(e) => setHint1(e.target.value)}
                  placeholder="힌트 1 (예: 스타벅스 메뉴예요)"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  value={hint2}
                  onChange={(e) => setHint2(e.target.value)}
                  placeholder="힌트 2 (예: 얼죽아!)"
                  className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs text-zinc-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={unlockHintOnWrong}
                  onChange={(e) => setUnlockHintOnWrong(e.target.checked)}
                  className="rounded"
                />
                오답 1회 후 힌트 버튼 해금하기 (처음부터 스포 방지)
              </label>
            </div>
          </section>

          {/* 3. 기프티콘 / 선물 등록 (다중 지원) */}
          <section className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-black text-[#FEE500]">
                  3
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-zinc-900">
                    기프티콘 / 선물 등록 ({prizes.length}개)
                  </h2>
                  <p className="text-[11px] text-zinc-500">
                    여러 개를 올리면 선착순 {prizes.length}명에게 자동으로 1개씩 지급됩니다!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={addPrize}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                선물 추가
              </button>
            </div>

            {prizes.length > 1 ? (
              <div className="rounded-2xl bg-zinc-50 p-3.5 border border-zinc-200/70 space-y-2">
                <p className="text-xs font-bold text-zinc-700">
                  선물이 {prizes.length}개네요! 어떤 방식으로 지급할까요?
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setDistributionMode("ordered")}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                      distributionMode === "ordered"
                        ? "border-zinc-900 bg-white shadow-sm"
                        : "border-zinc-200 bg-zinc-50/50 text-zinc-600"
                    }`}
                  >
                    <Trophy className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
                    <div>
                      <p className="text-xs font-extrabold text-zinc-900">
                        선착순 순위별 지급
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        1등→1번 선물, 2등→2번 선물 순서대로 지급
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDistributionMode("random")}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                      distributionMode === "random"
                        ? "border-zinc-900 bg-white shadow-sm"
                        : "border-zinc-200 bg-zinc-50/50 text-zinc-600"
                    }`}
                  >
                    <Shuffle className="h-4 w-4 shrink-0 mt-0.5 text-violet-500" />
                    <div>
                      <p className="text-xs font-extrabold text-zinc-900">
                        정답자 랜덤 뽑기 (복불복)
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        선착순 {prizes.length}명이 남은 선물 중 무작위 1개 뽑기
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            ) : null}

            <div className="space-y-3">
              {prizes.map((prize, idx) => (
                <div
                  key={prize.localId}
                  className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Gift className="h-4 w-4 text-amber-600" />
                      <input
                        type="text"
                        value={prize.rankLabel}
                        onChange={(e) =>
                          updatePrize(prize.localId, { rankLabel: e.target.value })
                        }
                        className="w-28 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-bold text-zinc-800"
                      />
                    </div>
                    {prizes.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removePrize(prize.localId)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        삭제
                      </button>
                    ) : null}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                        선물 이름 *
                      </label>
                      <input
                        type="text"
                        value={prize.title}
                        onChange={(e) =>
                          updatePrize(prize.localId, { title: e.target.value })
                        }
                        placeholder="예: 스타벅스 아메리카노 T"
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                        교환 코드 / 바코드 번호 (선택)
                      </label>
                      <input
                        type="text"
                        value={prize.code}
                        onChange={(e) =>
                          updatePrize(prize.localId, { code: e.target.value })
                        }
                        placeholder="예: 1234-5678-9012"
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-600">
                      당첨자에게 전할 메시지 (선택)
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          updatePrize(prize.localId, { message: e.target.value });
                        }
                      }}
                      className="w-full rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-xs font-semibold text-amber-950 focus:border-zinc-900 focus:outline-none cursor-pointer"
                    >
                      <option value="">✨ 추천 축하 메시지 선택하기 (선택 후 수정 가능)</option>
                      {PRIZE_MESSAGE_PRESETS.map((msg) => (
                        <option key={msg} value={msg}>
                          {msg}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={prize.message}
                      onChange={(e) =>
                        updatePrize(prize.localId, { message: e.target.value })
                      }
                      placeholder="예: 1등 축하해!! 맛있게 마셔 ☕"
                      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs focus:border-zinc-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                      기프티콘 이미지 업로드 (선택, 정답 전 절대 비공개)
                    </label>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 hover:border-zinc-900 cursor-pointer">
                        <ImagePlus className="h-4 w-4 text-amber-600" />
                        {prize.file ? "이미지 변경" : `기프티콘 #${idx + 1} 선택`}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageChange(
                              prize.localId,
                              e.target.files?.[0] ?? null
                            )
                          }
                        />
                      </label>
                      {prize.previewUrl ? (
                        <div className="flex items-center gap-2">
                          <img
                            src={prize.previewUrl}
                            alt="기프티콘 미리보기"
                            className="h-12 w-12 rounded-xl object-cover border border-zinc-200"
                          />
                          <button
                            type="button"
                            onClick={() => handleImageChange(prize.localId, null)}
                            className="text-[11px] text-rose-500 hover:underline cursor-pointer"
                          >
                            제거
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-zinc-400">
                          이미지 없이 코드/메시지만으로도 가능해요
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
              <input
                type="checkbox"
                checked={blurPrizeTeaser}
                onChange={(e) => setBlurPrizeTeaser(e.target.checked)}
                className="rounded"
              />
              퀴즈 화면에 &quot;정답을 맞추면 선물이 공개됩니다!&quot; 모자이크 선물
              티저 카드 표시
            </label>
          </section>

          {/* 4. 유쾌한 리액션 & 규칙 설정 */}
          <section className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-xs font-black text-[#FEE500]">
                4
              </span>
              <h2 className="text-base font-extrabold text-zinc-900">
                유쾌한 오답 리액션 & 게임 규칙
              </h2>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-zinc-700">
                😜 오답 시 랜덤으로 뜰 놀림 멘트 (클릭해서 선택)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {WRONG_MESSAGE_PRESETS.map((msg) => {
                  const selected = wrongMessages.includes(msg);
                  return (
                    <button
                      key={msg}
                      type="button"
                      onClick={() => toggleWrongPreset(msg)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        selected
                          ? "border-amber-400 bg-amber-50 text-amber-950 font-bold"
                          : "border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50"
                      }`}
                    >
                      {selected ? "✓ " : "+ "}
                      {msg}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={customWrongInput}
                  onChange={(e) => setCustomWrongInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomWrongMessage();
                    }
                  }}
                  placeholder="나만의 오답 놀림 멘트 직접 추가..."
                  className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addCustomWrongMessage}
                  className="rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-800 cursor-pointer"
                >
                  추가
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">
                  오답 쿨타임 (찍기 방지)
                </label>
                <select
                  value={cooldownSeconds}
                  onChange={(e) => setCooldownSeconds(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold"
                >
                  <option value={0}>없음 (바로 재도전)</option>
                  <option value={3}>3초 대기</option>
                  <option value={5}>5초 대기</option>
                  <option value={10}>10초 대기</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">
                  1인당 도전 기회
                </label>
                <select
                  value={maxAttemptsPerUser}
                  onChange={(e) => setMaxAttemptsPerUser(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold"
                >
                  <option value={0}>무제한</option>
                  <option value={3}>최대 3회</option>
                  <option value={5}>최대 5회</option>
                </select>
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-bold text-zinc-700 mb-1">
                  <Clock className="h-3.5 w-3.5 text-zinc-400" />
                  예약 오픈 (선택)
                </label>
                <input
                  type="datetime-local"
                  value={openAt}
                  onChange={(e) => setOpenAt(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right: Sticky KakaoTalk OG Preview & Submit */}
        <div className="space-y-5 lg:col-span-5">
          <div className="lg:sticky lg:top-20 space-y-5">
            <section className="rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm space-y-4">
              <h2 className="text-sm font-extrabold text-zinc-900">
                💬 카카오톡 공유 미리보기 설정
              </h2>

              <KakaoPreviewCard
                themeId={themeId}
                ogBadge={ogBadge}
                ogTitle={ogTitle || title}
                ogDescription={
                  ogDescription ||
                  `선착순 ${prizes.length}명에게 선물이! 지금 바로 도전해 보세요.`
                }
                hostName={hostName}
                prizeCount={prizes.length}
              />

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                    상단 배지 문구
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
                    {OG_BADGE_PRESETS.map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setOgBadge(b)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                          ogBadge === b
                            ? "bg-zinc-900 text-[#FEE500]"
                            : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                    카톡 미리보기 제목 (비우면 퀴즈 제목 사용)
                  </label>
                  <input
                    type="text"
                    value={ogTitle}
                    onChange={(e) => setOgTitle(e.target.value)}
                    placeholder={title || "예: 선착순 1명 스벅 커피 쏩니다!"}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-600 mb-1">
                    카톡 미리보기 설명
                  </label>
                  <input
                    type="text"
                    value={ogDescription}
                    onChange={(e) => setOgDescription(e.target.value)}
                    placeholder={`선착순 ${prizes.length}명에게 선물이! 지금 바로 도전해 보세요.`}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FEE500] px-6 py-4 text-base font-black text-[#191919] shadow-md shadow-amber-200/70 transition hover:bg-[#F5DC00] disabled:opacity-60 cursor-pointer"
              >
                <Sparkles className="h-5 w-5" />
                {submitting
                  ? isEditMode
                    ? "수정 내용 저장 중..."
                    : "퀴즈 생성 중..."
                  : isEditMode
                  ? "수정 내용 저장하기"
                  : "퀴즈 만들고 공유 링크 받기"}
              </button>
            </section>
          </div>
        </div>
      </form>
    </main>
  );
}

export default function CreateQuizPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#F8F9FB]">
          <p className="text-sm font-bold text-zinc-500">퀴즈 편집기 불러오는 중...</p>
        </main>
      }
    >
      <CreateQuizContent />
    </Suspense>
  );
}
