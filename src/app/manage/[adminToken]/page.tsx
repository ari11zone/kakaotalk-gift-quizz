"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  Eye,
  Flame,
  Gift,
  Lock,
  RefreshCw,
  RotateCcw,
  Trophy,
  Unlock,
} from "lucide-react";
import { KakaoShareButtons } from "@/components/KakaoShareButtons";
import { ScheduledReminderBar } from "@/components/ScheduledReminderBar";
import { Quiz } from "@/lib/types";

export default function ManageQuizPage() {
  const params = useParams<{ adminToken: string }>();
  const adminToken = params.adminToken;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fetchQuiz = useCallback(async () => {
    try {
      const res = await fetch(`/api/manage/${adminToken}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "관리자 정보를 불러올 수 없습니다.");
        return;
      }
      setQuiz(data.quiz as Quiz);
      setError(null);
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    void fetchQuiz();
  }, [fetchQuiz]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      void fetchQuiz();
    }, 5000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchQuiz]);

  const runAction = async (action: "close" | "reopen" | "reset") => {
    if (
      action === "reset" &&
      !window.confirm("모든 당첨 기록과 오답 로그를 초기화하고 다시 열까요?")
    ) {
      return;
    }
    setActionBusy(true);
    try {
      const res = await fetch(`/api/manage/${adminToken}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (res.ok && data.quiz) {
        setQuiz(data.quiz as Quiz);
      }
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8F9FB]">
        <p className="text-sm font-bold text-zinc-500">대시보드 불러오는 중...</p>
      </main>
    );
  }

  if (error || !quiz) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F8F9FB] px-4 text-center">
        <p className="text-lg font-black text-zinc-900">
          {error || "유효하지 않은 관리자 링크입니다."}
        </p>
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-bold text-white"
        >
          홈으로 돌아가기
        </Link>
      </main>
    );
  }

  const remainingCount = quiz.prizes.filter((p) => !p.claimedBy).length;
  const claimedCount = quiz.prizes.length - remainingCount;

  return (
    <main className="min-h-screen bg-[#F8F9FB] pb-16">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5">
          <Link
            href="/quizzes"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-zinc-600 hover:text-zinc-900"
          >
            <ArrowLeft className="h-4 w-4" />
            목록
          </Link>
          <span className="text-sm font-black text-zinc-900">
            👀 출제자 실시간 관전 대시보드
          </span>
          <button
            type="button"
            onClick={() => void fetchQuiz()}
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            새로고침
          </button>
        </div>
      </header>

      <div className="mx-auto mt-6 max-w-4xl space-y-6 px-4">
        {toast ? (
          <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-pop-in">
            <div className="rounded-full bg-zinc-900 px-5 py-3 text-xs font-bold text-white shadow-xl">
              {toast}
            </div>
          </div>
        ) : null}

        {quiz.status === "OPEN" &&
        quiz.openAt &&
        new Date(quiz.openAt).getTime() > Date.now() ? (
          <ScheduledReminderBar
            items={[
              {
                id: quiz.id,
                title: quiz.title,
                openAt: quiz.openAt,
                totalPrizes: quiz.prizes.length,
              },
            ]}
            onCopied={(msg) => {
              setToast(msg);
              setTimeout(() => setToast(null), 2600);
            }}
          />
        ) : null}

        {/* Top Summary */}
        <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-black ${
                    quiz.status === "OPEN"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-zinc-900 text-white"
                  }`}
                >
                  {quiz.status === "OPEN" ? "● 진행 중" : "🏁 마감됨"}
                </span>
                <span className="text-xs text-zinc-500">
                  지급 방식:{" "}
                  {quiz.distributionMode === "random" ? "랜덤 뽑기" : "선착순 순위별"}
                </span>
              </div>
              <h1 className="mt-2 text-xl font-black text-zinc-900">
                {quiz.title}
              </h1>
              <p className="mt-1 text-sm text-zinc-600">{quiz.question}</p>
            </div>

            <div className="flex items-center gap-2">
              {quiz.status === "OPEN" ? (
                <Link
                  href={`/create?edit=${encodeURIComponent(adminToken)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-sky-800 hover:bg-sky-100"
                >
                  ✏️ 퀴즈 편집
                </Link>
              ) : null}
              <Link
                href={`/q/${quiz.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3.5 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
              >
                참여자 페이지 보기
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-zinc-50 p-4 border border-zinc-100">
              <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-500">
                <Eye className="h-3.5 w-3.5" />
                조회수
              </div>
              <p className="mt-1 text-2xl font-black text-zinc-900">
                {quiz.viewCount}
              </p>
            </div>
            <div className="rounded-2xl bg-amber-50 p-4 border border-amber-100">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                <Gift className="h-3.5 w-3.5" />
                당첨 / 전체 선물
              </div>
              <p className="mt-1 text-2xl font-black text-amber-900">
                {claimedCount} / {quiz.prizes.length}
              </p>
            </div>
            <div className="rounded-2xl bg-rose-50 p-4 border border-rose-100">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                <Flame className="h-3.5 w-3.5" />
                누적 오답 수
              </div>
              <p className="mt-1 text-2xl font-black text-rose-700">
                {quiz.wrongAttempts.length}
              </p>
            </div>
          </div>

          <KakaoShareButtons
            quizId={quiz.id}
            ogTitle={quiz.ogTitle}
            ogDescription={quiz.ogDescription}
            compact
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-600 cursor-pointer">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                className="rounded"
              />
              5초마다 실시간 자동 새로고침
            </label>

            <div className="flex flex-wrap gap-2">
              {quiz.status === "OPEN" ? (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void runAction("close")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100 cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  수동 마감하기
                </button>
              ) : remainingCount > 0 ? (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void runAction("reopen")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  다시 열기
                </button>
              ) : null}

              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void runAction("reset")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                전체 리셋 (재오픈)
              </button>
            </div>
          </div>
        </section>

        {/* Prizes & Winners */}
        <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-zinc-900">
            <Trophy className="h-4 w-4 text-amber-500" />
            선물 & 당첨 현황
          </h2>

          <div className="space-y-3">
            {quiz.prizes.map((p) => (
              <div
                key={p.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 ${
                  p.claimedBy
                    ? "border-emerald-200 bg-emerald-50/60"
                    : "border-zinc-200 bg-zinc-50/50"
                }`}
              >
                <div className="flex items-center gap-3">
                  {p.imageFilename ? (
                    <img
                      src={`/api/manage/${adminToken}/prize-image?prizeId=${p.id}`}
                      alt={p.title}
                      className="h-14 w-14 rounded-xl object-cover border border-zinc-200 bg-white"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <Gift className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <span className="text-[11px] font-bold text-zinc-500">
                      {p.rankLabel}
                    </span>
                    <p className="text-sm font-extrabold text-zinc-900">
                      {p.title}
                    </p>
                    {p.code ? (
                      <p className="text-xs text-zinc-500">코드: {p.code}</p>
                    ) : null}
                  </div>
                </div>

                {p.claimedBy ? (
                  <div className="text-left sm:text-right">
                    <span className="inline-block rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      🎉 {p.claimedBy.rank}등 당첨 · {p.claimedBy.nickname}
                    </span>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      {new Date(p.claimedBy.claimedAt).toLocaleString("ko-KR")}
                    </p>
                    {p.claimedBy.winnerNote ? (
                      <p className="mt-1 text-xs font-semibold text-emerald-800">
                        &ldquo;{p.claimedBy.winnerNote}&rdquo;
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <span className="inline-block rounded-full bg-zinc-200 px-3 py-1 text-xs font-bold text-zinc-600">
                    주인 기다리는 중
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Live Wrong Attempts Log */}
        <section className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-zinc-900">
              😂 실시간 오답 구경하기 ({quiz.wrongAttempts.length})
            </h2>
            <span className="text-xs text-zinc-400">최신순</span>
          </div>

          {quiz.wrongAttempts.length === 0 ? (
            <p className="rounded-2xl bg-zinc-50 py-8 text-center text-sm text-zinc-400">
              아직 오답 도전이 없어요. 링크를 카톡방에 공유해 보세요!
            </p>
          ) : (
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {quiz.wrongAttempts.map((attempt) => (
                <div
                  key={attempt.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 px-4 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-zinc-700 border border-zinc-200">
                      {attempt.nickname}
                    </span>
                    <span className="truncate font-semibold text-rose-600">
                      &ldquo;{attempt.answer}&rdquo;
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] text-zinc-400">
                    {new Date(attempt.createdAt).toLocaleTimeString("ko-KR")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
