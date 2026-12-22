"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  Bell,
  BellRing,
  Check,
  Clock,
  Copy,
  Download,
  Flame,
  Gift,
  Lightbulb,
  Lock,
  PartyPopper,
  Send,
  Shuffle,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { KakaoShareButtons } from "@/components/KakaoShareButtons";
import {
  playChime,
  requestBrowserNotificationPermission,
  showBrowserNotification,
  triggerVibrate,
  unlockAudio,
} from "@/lib/notify";
import { QUIZ_THEMES, WINNER_NOTE_SUGGESTIONS } from "@/lib/presets";
import { ClaimedPrizePayload, PublicQuizView } from "@/lib/types";

interface QuizClientProps {
  initialQuiz: PublicQuizView;
}

function getOrCreateParticipantId(): string {
  if (typeof window === "undefined") return "ssr";
  const key = "kpq_participant_id";
  let id = window.localStorage.getItem(key);
  if (!id) {
    id = `u_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    window.localStorage.setItem(key, id);
  }
  return id;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function QuizClient({ initialQuiz }: QuizClientProps) {
  const [quiz, setQuiz] = useState<PublicQuizView>(initialQuiz);
  const [claimedPrize, setClaimedPrize] = useState<ClaimedPrizePayload | null>(null);

  // Form states
  const [nickname, setNickname] = useState("");
  const [answer, setAnswer] = useState("");
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Fun feedback states
  const [wrongBanner, setWrongBanner] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [localAttempts, setLocalAttempts] = useState(0);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [revealedHints, setRevealedHints] = useState<number>(0);

  // Winner note states
  const [winnerNote, setWinnerNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  // Countdown for scheduled open + waiting room alarm
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [waitAlarmEnabled, setWaitAlarmEnabled] = useState(false);
  const [waitAlertBanner, setWaitAlertBanner] = useState<string | null>(null);
  const oneMinFiredRef = useRef(false);
  const openFanfareFiredRef = useRef(false);
  const lastTickSecRef = useRef<number | null>(null);
  const confettiFiredRef = useRef(false);

  const theme = QUIZ_THEMES[quiz.themeId] ?? QUIZ_THEMES.kakao;
  const claimStorageKey = `kpq_claim_${quiz.id}`;
  const attemptStorageKey = `kpq_attempts_${quiz.id}`;

  const openAtMs = useMemo(
    () => (quiz.openAt ? new Date(quiz.openAt).getTime() : 0),
    [quiz.openAt]
  );
  const isWaitingForOpen = openAtMs > nowMs;

  // Restore saved nickname, attempts, and previous win token
  useEffect(() => {
    const savedNick = window.localStorage.getItem("kpq_nickname");
    if (savedNick) setNickname(savedNick);

    const savedAttempts = Number(
      window.localStorage.getItem(attemptStorageKey) || "0"
    );
    if (!Number.isNaN(savedAttempts)) setLocalAttempts(savedAttempts);

    const savedToken = window.localStorage.getItem(claimStorageKey);
    if (savedToken) {
      fetch(`/api/quizzes/${quiz.id}?token=${encodeURIComponent(savedToken)}`, {
        cache: "no-store",
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.quiz) setQuiz(data.quiz as PublicQuizView);
          if (data.claimedPrize) {
            const p = data.claimedPrize as ClaimedPrizePayload;
            setClaimedPrize(p);
            if (p.winnerNote) {
              setWinnerNote(p.winnerNote);
              setNoteSaved(true);
            }
          }
        })
        .catch(() => {});
    }
  }, [attemptStorageKey, claimStorageKey, quiz.id]);

  // Scheduled open countdown ticker + 1-min & 10-sec & open alerts
  useEffect(() => {
    if (!openAtMs) return;
    if (openAtMs <= Date.now()) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);

      const diffMs = openAtMs - current;
      const secsLeft = Math.ceil(diffMs / 1000);

      // 1-minute warning
      if (diffMs <= 60_000 && diffMs > 0 && !oneMinFiredRef.current) {
        oneMinFiredRef.current = true;
        setWaitAlertBanner("🔥 오픈 1분 전! 손가락 풀고 준비하세요!");
        if (waitAlarmEnabled) {
          playChime("oneMinute");
          triggerVibrate([200, 100, 200]);
          showBrowserNotification(
            "🔥 1분 뒤 퀴즈 오픈!",
            `"${quiz.title}" 곧 시작됩니다! 준비하세요!`
          );
        }
      }

      // Final 10 seconds tick
      if (
        waitAlarmEnabled &&
        secsLeft <= 10 &&
        secsLeft >= 1 &&
        lastTickSecRef.current !== secsLeft
      ) {
        lastTickSecRef.current = secsLeft;
        playChime("countdownTick");
        if (secsLeft <= 3) {
          triggerVibrate(80);
        }
      }

      // Exact open time
      if (diffMs <= 0 && !openFanfareFiredRef.current) {
        openFanfareFiredRef.current = true;
        if (waitAlarmEnabled) {
          playChime("openFanfare");
          triggerVibrate([150, 80, 150, 80, 300]);
          showBrowserNotification(
            "🎉 퀴즈가 오픈되었어요!",
            `"${quiz.title}" 지금 바로 정답에 도전하세요!`
          );
        }
      }
    }, 300);
    return () => clearInterval(timer);
  }, [openAtMs, quiz.title, waitAlarmEnabled]);

  // Once scheduled openAt has passed, fetch the real unredacted question from server!
  const unlockedFetchRef = useRef(false);
  useEffect(() => {
    if (!isWaitingForOpen && quiz.isScheduledLocked && !unlockedFetchRef.current) {
      unlockedFetchRef.current = true;
      fetch(`/api/quizzes/${quiz.id}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((data) => {
          if (data.quiz) {
            setQuiz(data.quiz as PublicQuizView);
          }
        })
        .catch(() => {
          unlockedFetchRef.current = false;
        });
    }
  }, [isWaitingForOpen, quiz.id, quiz.isScheduledLocked]);

  // Cooldown ticker
  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = setInterval(() => {
      setCooldownLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownLeft]);

  // Fire confetti when user wins
  const fireConfetti = () => {
    if (confettiFiredRef.current) return;
    confettiFiredRef.current = true;
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
    });
    setTimeout(() => {
      confetti({
        particleCount: 60,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
      });
      confetti({
        particleCount: 60,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
      });
    }, 260);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || cooldownLeft > 0) return;

    const trimmedNick = nickname.trim();
    if (!trimmedNick) {
      setWrongBanner("먼저 닉네임(카톡 이름)을 입력해 주세요! ✍️");
      setShakeKey((k) => k + 1);
      return;
    }

    if (quiz.quizType === "choice" && selectedChoice === null) {
      setWrongBanner("보기를 하나 선택해 주세요! ☑️");
      setShakeKey((k) => k + 1);
      return;
    }

    if (quiz.quizType !== "choice" && !answer.trim()) {
      setWrongBanner("정답을 입력하고 제출해 주세요! ✍️");
      setShakeKey((k) => k + 1);
      return;
    }

    if (quiz.maxAttemptsPerUser > 0 && localAttempts >= quiz.maxAttemptsPerUser) {
      return;
    }

    window.localStorage.setItem("kpq_nickname", trimmedNick);
    setSubmitting(true);
    setWrongBanner(null);

    try {
      const res = await fetch(`/api/quizzes/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: getOrCreateParticipantId(),
          nickname: trimmedNick,
          answer: answer.trim(),
          choiceIndex: quiz.quizType === "choice" ? selectedChoice : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setWrongBanner(data.error || "제출 중 오류가 발생했습니다.");
        return;
      }

      if (data.quiz) {
        setQuiz(data.quiz as PublicQuizView);
      }

      if (data.status === "WON" || data.status === "ALREADY_WON") {
        const prize = data.prize as ClaimedPrizePayload;
        window.localStorage.setItem(claimStorageKey, prize.claimToken);
        setClaimedPrize(prize);
        if (prize.winnerNote) {
          setWinnerNote(prize.winnerNote);
          setNoteSaved(true);
        }
        fireConfetti();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (data.status === "WRONG") {
        const nextAttempts = localAttempts + 1;
        setLocalAttempts(nextAttempts);
        window.localStorage.setItem(attemptStorageKey, String(nextAttempts));
        setWrongBanner(data.reactionMessage || "땡! 아깝네요. 다시 도전해 보세요! 😜");
        setShakeKey((k) => k + 1);
        if (quiz.cooldownSeconds > 0) {
          setCooldownLeft(quiz.cooldownSeconds);
        }
      } else if (data.status === "CLOSED") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setWrongBanner("네트워크 오류가 발생했어요. 다시 시도해 주세요!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveWinnerNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimedPrize || !winnerNote.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}/winner-note`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimToken: claimedPrize.claimToken,
          note: winnerNote.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.quiz) {
        setQuiz(data.quiz as PublicQuizView);
        setNoteSaved(true);
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const attemptsExhausted =
    quiz.maxAttemptsPerUser > 0 && localAttempts >= quiz.maxAttemptsPerUser;

  const canRevealHint =
    quiz.hints.length > 0 && (!quiz.unlockHintOnWrong || localAttempts > 0);

  // =========================================================================
  // 1. 🎉 WINNER CELEBRATION VIEW
  // =========================================================================
  if (claimedPrize) {
    const prizeImageUrl = `/api/quizzes/${quiz.id}/prize?prizeId=${encodeURIComponent(
      claimedPrize.prizeId
    )}&token=${encodeURIComponent(claimedPrize.claimToken)}`;

    return (
      <main className="min-h-screen bg-gradient-to-b from-amber-50 via-white to-[#F8F9FB] px-4 py-8">
        <div className="mx-auto max-w-md animate-pop-in space-y-5">
          <div className="overflow-hidden rounded-[2rem] border border-amber-200 bg-white shadow-xl">
            <div
              className={`bg-gradient-to-br ${theme.gradient} px-6 py-7 text-center`}
              style={{ color: theme.ogText }}
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 text-amber-500 shadow-md animate-float-slow">
                <PartyPopper className="h-8 w-8" />
              </div>
              <span className="mt-3 inline-block rounded-full bg-black/20 px-3 py-1 text-xs font-black text-white">
                🏆 {claimedPrize.rank}등 정답 당첨! ({claimedPrize.rankLabel})
              </span>
              <h1 className="mt-2 text-2xl font-black">
                축하합니다, {claimedPrize.nickname}님! 🎉
              </h1>
              <p className="mt-1 text-xs opacity-90">
                {quiz.hostName}님이 준비한 선물이 공개되었어요!
              </p>
            </div>

            <div className="p-6 space-y-5">
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 text-center">
                <p className="text-xs font-bold text-amber-800">🎁 획득한 선물</p>
                <p className="mt-1 text-lg font-black text-zinc-900">
                  {claimedPrize.title}
                </p>
                {claimedPrize.message ? (
                  <p className="mt-2 rounded-xl bg-white px-3 py-2 text-xs font-medium text-zinc-700 border border-amber-100">
                    💌 &ldquo;{claimedPrize.message}&rdquo; — {quiz.hostName}
                  </p>
                ) : null}
              </div>

              {claimedPrize.hasImage ? (
                <div className="space-y-2.5">
                  <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50">
                    <img
                      src={prizeImageUrl}
                      alt={claimedPrize.title}
                      className="w-full object-contain max-h-[420px]"
                    />
                  </div>
                  <a
                    href={prizeImageUrl}
                    download={`gifticon_${quiz.id}_${claimedPrize.rank}.png`}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-4 py-3 text-sm font-bold text-white hover:bg-zinc-800"
                  >
                    <Download className="h-4 w-4 text-[#FEE500]" />
                    기프티콘 이미지 저장하기
                  </a>
                </div>
              ) : null}

              {claimedPrize.code ? (
                <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                  <p className="text-[11px] font-bold text-zinc-500">
                    교환 코드 / 바코드 번호
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <code className="text-base font-black tracking-wider text-zinc-900 break-all">
                      {claimedPrize.code}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyCode(claimedPrize.code!)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-white border border-zinc-200 px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      {codeCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          복사됨
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          복사
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Winner Taunt / Celebration Note */}
              <form
                onSubmit={handleSaveWinnerNote}
                className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-2.5"
              >
                <p className="text-xs font-extrabold text-zinc-800">
                  😎 늦게 들어올 친구들에게 승리 한마디 남기기!
                </p>
                <p className="text-[11px] text-zinc-500">
                  남겨주신 멘트는 퀴즈 종료 화면(명예의 전당)에 공개됩니다.
                </p>
                <div className="flex flex-wrap gap-1">
                  {WINNER_NOTE_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setWinnerNote(s);
                        setNoteSaved(false);
                      }}
                      className="rounded-full bg-white border border-zinc-200 px-2.5 py-1 text-[10px] font-medium text-zinc-600 hover:border-zinc-400 cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={80}
                    value={winnerNote}
                    onChange={(e) => {
                      setWinnerNote(e.target.value);
                      setNoteSaved(false);
                    }}
                    placeholder="예: 잘 마실게요 감사합니다 ㅋㅋ"
                    className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs focus:border-zinc-900 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={savingNote || !winnerNote.trim()}
                    className="shrink-0 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-[#FEE500] hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                  >
                    {noteSaved ? "저장됨 ✓" : savingNote ? "..." : "등록"}
                  </button>
                </div>
              </form>

              <p className="text-center text-[11px] text-zinc-400">
                💡 이 기기에서는 링크를 다시 열어도 당첨 기프티콘을 재확인할 수
                있어요.
              </p>
            </div>
          </div>

          <div className="text-center">
            <Link
              href="/create"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-500 hover:text-zinc-900"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              나도 퀴즈 만들어서 단톡방에 뿌리기
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // =========================================================================
  // 2. 🏁 QUIZ CLOSED VIEW (ALL PRIZES CLAIMED OR MANUALLY CLOSED)
  // =========================================================================
  if (quiz.status === "CLOSED" || quiz.remainingPrizes === 0) {
    return (
      <main className="min-h-screen bg-[#F8F9FB] px-4 py-8">
        <div className="mx-auto max-w-md animate-pop-in space-y-5">
          <div className="overflow-hidden rounded-[2rem] border border-zinc-200 bg-white shadow-xl">
            <div className="bg-zinc-900 px-6 py-8 text-center text-white">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-3xl">
                🏃‍♂️💨
              </div>
              <span className="mt-3 inline-block rounded-full bg-rose-500 px-3 py-1 text-[11px] font-black text-white">
                퀴즈 종료 · 마감 완료
              </span>
              <h1 className="mt-3 text-2xl font-black">
                앗, 한 발 늦었어요!
              </h1>
              <p className="mt-1.5 text-sm text-zinc-300">
                준비된 선물 {quiz.totalPrizes}개가 모두 주인을 찾았습니다.
              </p>
            </div>

            <div className="p-6 space-y-5">
              {/* Hall of Fame */}
              <div className="space-y-3">
                <h2 className="flex items-center gap-1.5 text-sm font-black text-zinc-900">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  명예의 전당 (선착순 당첨자)
                </h2>

                {quiz.winners.length === 0 ? (
                  <p className="rounded-2xl bg-zinc-50 p-4 text-center text-xs text-zinc-500">
                    출제자에 의해 퀴즈가 마감되었습니다.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {quiz.winners.map((w) => (
                      <div
                        key={`${w.rank}-${w.nickname}`}
                        className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FEE500] text-xs font-black text-[#191919]">
                              {w.rank}등
                            </span>
                            <div>
                              <p className="text-sm font-black text-zinc-900">
                                {w.nickname}
                              </p>
                              <p className="text-[11px] font-semibold text-amber-800">
                                🎁 {w.prizeTitle}
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] text-zinc-400">
                            {new Date(w.claimedAt).toLocaleTimeString("ko-KR", {
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })}
                          </span>
                        </div>
                        {w.winnerNote ? (
                          <div className="mt-2.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-700 border border-amber-100">
                            💬 &ldquo;{w.winnerNote}&rdquo;
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Fun Stats */}
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-2xl bg-zinc-50 p-3 border border-zinc-100">
                  <p className="text-[11px] font-bold text-zinc-500">
                    총 오답 도전
                  </p>
                  <p className="mt-0.5 text-lg font-black text-rose-600">
                    {quiz.wrongAttemptCount}회
                  </p>
                </div>
                <div className="rounded-2xl bg-zinc-50 p-3 border border-zinc-100">
                  <p className="text-[11px] font-bold text-zinc-500">
                    퀴즈 조회수
                  </p>
                  <p className="mt-0.5 text-lg font-black text-zinc-900">
                    {quiz.viewCount}회
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-zinc-50 p-4 text-center border border-zinc-200/70">
                <p className="text-xs font-bold text-zinc-600">
                  출제된 문제: {quiz.question}
                </p>
                <p className="mt-1 text-[11px] text-zinc-400">
                  출제자: {quiz.hostName}
                </p>
              </div>

              <Link
                href="/create"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FEE500] px-5 py-3.5 text-sm font-black text-[#191919] shadow-sm hover:bg-[#F5DC00]"
              >
                <Sparkles className="h-4 w-4" />
                나도 경품 퀴즈 만들어서 공유하기
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // =========================================================================
  // 3. ⏳ SCHEDULED OPEN COUNTDOWN VIEW (WAITING ROOM + 1-MIN ALARM)
  // =========================================================================
  if (isWaitingForOpen) {
    const remainingMs = Math.max(0, openAtMs - nowMs);
    const remainingSec = Math.ceil(remainingMs / 1000);
    const isFinalMinute = remainingSec <= 60;
    const isFinalTen = remainingSec <= 10;

    const handleToggleWaitAlarm = async () => {
      if (!waitAlarmEnabled) {
        unlockAudio();
        await requestBrowserNotificationPermission();
        playChime("oneMinute");
        setWaitAlarmEnabled(true);
      } else {
        setWaitAlarmEnabled(false);
      }
    };

    return (
      <main className="min-h-screen bg-[#F8F9FB] px-4 py-8">
        <div className="mx-auto max-w-md space-y-4">
          <div className="overflow-hidden rounded-[2rem] border border-zinc-200 bg-white shadow-xl text-center">
            <div
              className={`bg-gradient-to-br ${theme.gradient} px-6 py-8`}
              style={{ color: theme.ogText }}
            >
              <span className="inline-block rounded-full bg-black/20 px-3 py-1 text-xs font-bold text-white">
                {quiz.ogBadge}
              </span>
              <h1 className="mt-3 text-2xl font-black">{quiz.title}</h1>
              <p className="mt-1 text-xs opacity-90">
                출제자: {quiz.hostName} · 선착순 선물 {quiz.totalPrizes}개
              </p>
            </div>
            <div className="p-7 space-y-4">
              <div
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
                  isFinalMinute
                    ? "bg-rose-100 text-rose-600 animate-pulse"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                <Clock className="h-6 w-6" />
              </div>

              {waitAlertBanner || isFinalMinute ? (
                <div className="animate-pop-in rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-black text-rose-700">
                  {isFinalTen
                    ? `⚡ ${remainingSec}초 뒤 바로 시작합니다!! 집중!!`
                    : waitAlertBanner || "🔥 오픈 1분 전! 손가락 풀고 준비하세요!"}
                </div>
              ) : null}

              <p className="text-sm font-bold text-zinc-700">
                퀴즈 오픈까지 남은 시간
              </p>
              <p
                className={`font-black tracking-wider tabular-nums transition-all ${
                  isFinalTen
                    ? "text-6xl text-rose-600 scale-110"
                    : isFinalMinute
                    ? "text-5xl text-rose-600"
                    : "text-4xl text-zinc-900"
                }`}
              >
                {formatCountdown(remainingMs)}
              </p>

              {/* 1-Minute & Open Alarm Toggle */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => void handleToggleWaitAlarm()}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-black transition cursor-pointer ${
                    waitAlarmEnabled
                      ? "bg-zinc-900 text-[#FEE500] hover:bg-zinc-800"
                      : "bg-[#FEE500] text-[#191919] shadow-sm hover:bg-[#F5DC00]"
                  }`}
                >
                  {waitAlarmEnabled ? (
                    <>
                      <BellRing className="h-4 w-4" />
                      1분 전 & 정각 알림 켜짐 ✓
                    </>
                  ) : (
                    <>
                      <Bell className="h-4 w-4" />
                      오픈 1분 전 & 정각 알림 켜기
                    </>
                  )}
                </button>
                <p className="mt-2 text-[11px] text-zinc-500">
                  {waitAlarmEnabled
                    ? "🔔 1분 전 알림음 + 마지막 10초 카운트다운 + 정각 팡파르가 울립니다!"
                    : "켜두시면 오픈 1분 전과 정각에 소리와 알림으로 바로 알려드려요."}
                </p>
              </div>

              <p className="text-xs text-zinc-400 pt-1">
                {new Date(openAtMs).toLocaleString("ko-KR")} 정각에 자동으로
                문제가 열립니다!
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-zinc-200/80 bg-white p-4 shadow-sm">
            <p className="mb-2.5 text-center text-xs font-bold text-zinc-500">
              기다리는 동안 친구들도 불러오기
            </p>
            <KakaoShareButtons
              quizId={quiz.id}
              ogTitle={quiz.ogTitle}
              ogDescription={quiz.ogDescription}
              compact
            />
          </div>
        </div>
      </main>
    );
  }

  // =========================================================================
  // 4. 🎯 ACTIVE QUIZ PLAY VIEW
  // =========================================================================
  return (
    <main className="min-h-screen bg-[#F8F9FB] px-4 py-6 pb-16">
      <div className="mx-auto max-w-md space-y-4">
        {/* Top Hero Card */}
        <div
          key={shakeKey}
          className={`overflow-hidden rounded-[2rem] border border-zinc-200/80 bg-white shadow-xl ${
            shakeKey > 0 ? "animate-shake" : ""
          }`}
        >
          <div
            className={`bg-gradient-to-br ${theme.gradient} px-6 py-6`}
            style={{ color: theme.ogText }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-black/20 px-3 py-1 text-[11px] font-bold text-white">
                {quiz.ogBadge}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-black text-zinc-900 shadow-sm">
                <Gift className="h-3.5 w-3.5 text-rose-500" />
                남은 선물 {quiz.remainingPrizes} / {quiz.totalPrizes}
              </span>
            </div>

            <h1 className="mt-3.5 text-2xl font-black leading-snug">
              {quiz.title}
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-bold opacity-90">
              <span>출제자: {quiz.hostName}</span>
              <span>·</span>
              {quiz.totalPrizes > 1 ? (
                <span className="inline-flex items-center gap-1">
                  {quiz.distributionMode === "random" ? (
                    <>
                      <Shuffle className="h-3 w-3" /> 랜덤 뽑기
                    </>
                  ) : (
                    <>
                      <Trophy className="h-3 w-3" /> 선착순 순위별
                    </>
                  )}
                </span>
              ) : (
                <span>⚡ 선착순 1명 독식</span>
              )}
              {quiz.wrongAttemptCount > 0 ? (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5">
                    <Flame className="h-3 w-3" /> 오답 {quiz.wrongAttemptCount}회
                    발생 중
                  </span>
                </>
              ) : null}
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Blurred Gift Teaser */}
            {quiz.blurPrizeTeaser ? (
              <div className="relative overflow-hidden rounded-2xl border border-amber-200/70 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 p-4">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
                    <Gift className="h-6 w-6 text-rose-500 blur-[1.5px]" />
                    <Lock className="absolute h-4 w-4 text-zinc-900" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-zinc-900">
                      정답을 맞추면 선물 모자이크가 풀립니다!
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {quiz.prizePreviews.map((p) => (
                        <span
                          key={p.id}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            p.claimed
                              ? "bg-zinc-200 text-zinc-400 line-through"
                              : "bg-white text-amber-900 border border-amber-200"
                          }`}
                        >
                          {p.rankLabel}: {p.title}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Question Box */}
            <div className="rounded-2xl bg-zinc-50 p-5 border border-zinc-200/70 space-y-3">
              <span className="inline-block rounded-lg bg-zinc-900 px-2.5 py-0.5 text-[11px] font-black text-[#FEE500]">
                Q. 문제
              </span>
              <p className="text-base font-extrabold leading-relaxed text-zinc-900 whitespace-pre-line">
                {quiz.question}
              </p>

              {quiz.quizType === "chosung" && quiz.chosungPrompt ? (
                <div className="pt-1">
                  <p className="text-[11px] font-bold text-zinc-500 mb-1.5">
                    초성 힌트
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(quiz.chosungPrompt).map((ch, i) =>
                      ch === " " ? (
                        <span key={i} className="w-2.5" />
                      ) : (
                        <span
                          key={i}
                          className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border-2 border-zinc-900 text-lg font-black text-zinc-900 shadow-sm"
                        >
                          {ch}
                        </span>
                      )
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Hints */}
            {quiz.hints.length > 0 ? (
              <div className="space-y-2">
                {canRevealHint ? (
                  <>
                    {revealedHints < quiz.hints.length ? (
                      <button
                        type="button"
                        onClick={() => setRevealedHints((prev) => prev + 1)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                        힌트 {revealedHints + 1} 보기 ({revealedHints}/
                        {quiz.hints.length})
                      </button>
                    ) : null}
                    {quiz.hints.slice(0, revealedHints).map((h, i) => (
                      <div
                        key={i}
                        className="rounded-xl bg-amber-50/80 border border-amber-200 px-3.5 py-2 text-xs font-semibold text-amber-950"
                      >
                        💡 힌트 {i + 1}: {h}
                      </div>
                    ))}
                  </>
                ) : (
                  <p className="text-[11px] text-zinc-400">
                    💡 1회 도전 후 힌트 버튼이 열립니다!
                  </p>
                )}
              </div>
            ) : null}

            {/* Wrong Answer Fun Banner */}
            {wrongBanner ? (
              <div className="animate-pop-in flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-rose-800">
                <XCircle className="h-5 w-5 shrink-0 text-rose-500 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-sm font-black">{wrongBanner}</p>
                  {cooldownLeft > 0 ? (
                    <p className="text-xs font-semibold text-rose-600">
                      ⏳ {cooldownLeft}초 뒤에 다시 도전할 수 있어요!
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Answer Form */}
            {attemptsExhausted ? (
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 text-center space-y-2">
                <p className="text-2xl">😭</p>
                <p className="text-sm font-black text-zinc-900">
                  도전 기회({quiz.maxAttemptsPerUser}회)를 모두 사용했어요!
                </p>
                <p className="text-xs text-zinc-500">
                  아쉽지만 다음 퀴즈를 노려보세요.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                    닉네임 (당첨 시 명예의 전당에 표시돼요)
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="예: 민수 (카톡 이름)"
                    className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-semibold focus:border-zinc-900 focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                {quiz.quizType === "choice" && quiz.choices ? (
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-zinc-700">
                      정답 보기 선택
                    </label>
                    {quiz.choices.map((choice, idx) => {
                      const active = selectedChoice === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedChoice(idx)}
                          className={`w-full flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-sm font-bold transition cursor-pointer ${
                            active
                              ? "border-zinc-900 bg-zinc-900 text-[#FEE500] shadow-sm"
                              : "border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50"
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                              active
                                ? "bg-[#FEE500] text-zinc-900"
                                : "bg-zinc-100 text-zinc-500"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span>{choice}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                      정답 입력
                    </label>
                    <input
                      type="text"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="정답을 빠르게 입력하세요!"
                      className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3.5 text-base font-bold focus:border-zinc-900 focus:bg-white focus:outline-none"
                      required
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || cooldownLeft > 0}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-black shadow-md transition active:scale-[0.99] disabled:opacity-60 cursor-pointer ${theme.buttonBg} ${theme.buttonHover} ${theme.buttonText}`}
                >
                  <Send className="h-4 w-4" />
                  {submitting
                    ? "정답 확인 중..."
                    : cooldownLeft > 0
                    ? `재도전 대기 중 (${cooldownLeft}초)`
                    : "정답 제출하고 선물 받기!"}
                </button>

                {quiz.maxAttemptsPerUser > 0 ? (
                  <p className="text-center text-[11px] font-semibold text-zinc-400">
                    남은 도전 기회:{" "}
                    {Math.max(0, quiz.maxAttemptsPerUser - localAttempts)} /{" "}
                    {quiz.maxAttemptsPerUser}회
                  </p>
                ) : null}
              </form>
            )}

            {/* Current partial winners (when multi-prize and some already won!) */}
            {quiz.winners.length > 0 ? (
              <div className="border-t border-zinc-100 pt-4 space-y-2">
                <p className="text-xs font-extrabold text-zinc-700">
                  ⚡ 벌써 당첨된 친구 ({quiz.winners.length}/{quiz.totalPrizes})
                </p>
                <div className="space-y-1.5">
                  {quiz.winners.map((w) => (
                    <div
                      key={`${w.rank}-${w.nickname}`}
                      className="flex items-center justify-between rounded-xl bg-amber-50/70 px-3 py-2 text-xs"
                    >
                      <span className="font-bold text-zinc-800">
                        🏆 {w.rank}등 {w.nickname} · {w.prizeTitle}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {new Date(w.claimedAt).toLocaleTimeString("ko-KR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Share bar */}
        <div className="rounded-3xl border border-zinc-200/80 bg-white p-4 shadow-sm">
          <p className="mb-2.5 text-center text-xs font-bold text-zinc-500">
            친구들에게 이 퀴즈 공유하기
          </p>
          <KakaoShareButtons
            quizId={quiz.id}
            ogTitle={quiz.ogTitle}
            ogDescription={quiz.ogDescription}
            compact
          />
        </div>
      </div>
    </main>
  );
}
