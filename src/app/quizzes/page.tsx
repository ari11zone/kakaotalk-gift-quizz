"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Clock,
  CopyPlus,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Gift,
  LayoutDashboard,
  Link2,
  Lock,
  LockOpen,
  LogOut,
  Megaphone,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { ScheduledReminderBar } from "@/components/ScheduledReminderBar";
import { buildOneMinuteTeaserText } from "@/lib/notify";
import { QUIZ_THEMES } from "@/lib/presets";
import { QuizListItem } from "@/lib/types";

type FilterTab = "all" | "scheduled" | "open" | "closed" | "pinned";
type ProtectedActionType = "edit" | "copy" | "manage" | "pin" | "delete";

interface PendingAction {
  item: QuizListItem;
  action: ProtectedActionType;
}

const ACTION_LABEL: Record<ProtectedActionType, string> = {
  edit: "퀴즈 편집",
  copy: "퀴즈 복사",
  manage: "관전/관리 대시보드 열기",
  pin: "고정/해제",
  delete: "퀴즈 삭제",
};

function isScheduledQuiz(item: QuizListItem): boolean {
  return Boolean(
    item.status === "OPEN" &&
      item.openAt &&
      new Date(item.openAt).getTime() > Date.now()
  );
}

const QUIZ_TYPE_LABEL: Record<string, string> = {
  text: "주관식",
  choice: "객관식",
  chosung: "초성 퀴즈",
};

export default function QuizListPage() {
  const [quizzes, setQuizzes] = useState<QuizListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Per-quiz password modal
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [modalPassword, setModalPassword] = useState("");
  const [showModalPassword, setShowModalPassword] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSubmitting, setModalSubmitting] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const fetchList = useCallback(async () => {
    try {
      const res = await fetch("/api/quizzes", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && Array.isArray(data.quizzes)) {
        setQuizzes(data.quizzes as QuizListItem[]);
        setHasSession(Boolean(data.hasSession));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const executeTogglePin = async (item: QuizListItem) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/quizzes/${item.id}/pin`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(
          data.pinned
            ? `"${item.title}" 퀴즈를 상단에 고정했어요 📌`
            : `"${item.title}" 고정을 해제했어요`
        );
        await fetchList();
      } else {
        showToast(data.error || "고정 변경에 실패했습니다.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const executeDelete = async (item: QuizListItem) => {
    if (item.pinned) {
      showToast("📌 고정된 퀴즈는 삭제할 수 없어요! 먼저 고정을 해제해 주세요.");
      return;
    }
    if (
      !window.confirm(
        `"${item.title}" 퀴즈와 업로드된 기프티콘을 영구 삭제할까요?`
      )
    ) {
      return;
    }
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/quizzes/${item.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setQuizzes((prev) => prev.filter((q) => q.id !== item.id));
        showToast(`"${item.title}" 퀴즈가 삭제되었어요 🗑️`);
      } else {
        showToast(data.error || "삭제할 수 없습니다.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const runActionWithToken = async (
    item: QuizListItem,
    action: ProtectedActionType,
    adminToken?: string
  ) => {
    if (action === "edit" && adminToken) {
      window.open(
        `/create?edit=${encodeURIComponent(adminToken)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }
    if (action === "copy" && adminToken) {
      window.open(
        `/create?copyFrom=${encodeURIComponent(adminToken)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }
    if (action === "manage" && adminToken) {
      window.open(
        `/manage/${encodeURIComponent(adminToken)}`,
        "_blank",
        "noopener,noreferrer"
      );
      return;
    }
    if (action === "pin") {
      await executeTogglePin(item);
      return;
    }
    if (action === "delete") {
      await executeDelete(item);
    }
  };

  const handleProtectedAction = (
    item: QuizListItem,
    action: ProtectedActionType
  ) => {
    if (action === "delete" && item.pinned) {
      showToast("📌 고정된 퀴즈는 삭제할 수 없어요! 먼저 고정을 해제해 주세요.");
      return;
    }
    if (item.isUnlocked && item.adminToken) {
      void runActionWithToken(item, action, item.adminToken);
      return;
    }
    setModalPassword("");
    setModalError(null);
    setShowModalPassword(false);
    setPendingAction({ item, action });
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingAction) return;
    setModalError(null);
    if (!modalPassword.trim()) {
      setModalError("출제자 비밀번호를 입력해 주세요.");
      return;
    }

    setModalSubmitting(true);
    try {
      const { item, action } = pendingAction;
      const res = await fetch(`/api/quizzes/${item.id}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: modalPassword.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setModalError(data.error || "비밀번호가 일치하지 않습니다.");
        return;
      }

      setPendingAction(null);
      setModalPassword("");
      await fetchList();
      await runActionWithToken(item, action, data.adminToken as string);
    } catch {
      setModalError("네트워크 오류가 발생했습니다.");
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleLockAll = async () => {
    await fetch("/api/auth/host", { method: "DELETE" });
    await fetchList();
    showToast("🔒 이 브라우저의 모든 출제자 인증을 잠갔습니다.");
  };

  const handleCopyShareLink = async (item: QuizListItem) => {
    const url = `${window.location.origin}/q/${item.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(item.id);
      showToast("참여자 공유 링크가 복사되었어요! 카톡방에 붙여넣으세요 🔗");
      setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 2000);
    } catch {
      showToast(`링크: ${url}`);
    }
  };

  const handleCopyTeaser = async (item: QuizListItem) => {
    const shareUrl = `${window.location.origin}/q/${item.id}`;
    const text = buildOneMinuteTeaserText(
      item.title,
      shareUrl,
      item.totalPrizes,
      item.openAt
    );
    try {
      await navigator.clipboard.writeText(text);
      showToast("📢 카톡방 1분 전 예고 멘트와 링크가 복사되었어요!");
    } catch {
      showToast(text);
    }
  };

  const scheduledTargets = useMemo(() => {
    return quizzes
      .filter((q) => isScheduledQuiz(q) && q.openAt && q.isUnlocked)
      .map((q) => ({
        id: q.id,
        title: q.title,
        openAt: q.openAt!,
        totalPrizes: q.totalPrizes,
      }));
  }, [quizzes]);

  const counts = useMemo(() => {
    return {
      all: quizzes.length,
      scheduled: quizzes.filter((q) => isScheduledQuiz(q)).length,
      open: quizzes.filter((q) => q.status === "OPEN" && !isScheduledQuiz(q))
        .length,
      closed: quizzes.filter((q) => q.status === "CLOSED").length,
      pinned: quizzes.filter((q) => q.pinned).length,
    };
  }, [quizzes]);

  const filteredQuizzes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quizzes.filter((item) => {
      if (filter === "scheduled" && !isScheduledQuiz(item)) return false;
      if (filter === "open" && (item.status !== "OPEN" || isScheduledQuiz(item)))
        return false;
      if (filter === "closed" && item.status !== "CLOSED") return false;
      if (filter === "pinned" && !item.pinned) return false;
      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          item.question.toLowerCase().includes(q) ||
          item.hostName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filter, quizzes, search]);

  return (
    <main className="min-h-screen bg-[#F8F9FB] pb-20">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-zinc-600 hover:text-zinc-900"
          >
            <ArrowLeft className="h-4 w-4" />
            홈
          </Link>
          <h1 className="text-sm font-black text-zinc-900">
            📋 전체 퀴즈 목록
          </h1>
          <div className="flex items-center gap-2">
            {hasSession ? (
              <button
                type="button"
                onClick={() => void handleLockAll()}
                title="이 브라우저의 출제자 인증 잠그기"
                className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-600 hover:bg-zinc-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                인증 잠금
              </button>
            ) : null}
            <Link
              href="/create"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-[#FEE500] px-3.5 py-1.5 text-xs font-black text-[#191919] shadow-sm hover:bg-[#F5DC00]"
            >
              <Plus className="h-3.5 w-3.5" />
              새 퀴즈
            </Link>
          </div>
        </div>
      </header>

      {/* Per-Quiz Password Modal */}
      {pendingAction ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm animate-pop-in rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-zinc-900">
                    출제자 비밀번호 확인
                  </h2>
                  <p className="text-[11px] text-zinc-500">
                    {ACTION_LABEL[pendingAction.action]}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-zinc-50 px-3.5 py-2.5 text-xs">
              <p className="font-black text-zinc-900 truncate">
                {pendingAction.item.title}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                출제자: {pendingAction.item.hostName}
              </p>
            </div>

            {modalError ? (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">
                ⚠️ {modalError}
              </p>
            ) : null}

            <form onSubmit={handleUnlockSubmit} className="space-y-3">
              <div className="relative">
                <input
                  type={showModalPassword ? "text" : "password"}
                  value={modalPassword}
                  onChange={(e) => setModalPassword(e.target.value)}
                  placeholder="이 퀴즈를 만들 때 설정한 비밀번호"
                  className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 pr-10 text-sm font-bold focus:border-zinc-900 focus:bg-white focus:outline-none"
                  autoFocus
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowModalPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                >
                  {showModalPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <button
                type="submit"
                disabled={modalSubmitting}
                className="w-full rounded-2xl bg-[#FEE500] py-3 text-sm font-black text-[#191919] shadow-sm hover:bg-[#F5DC00] disabled:opacity-60 cursor-pointer"
              >
                {modalSubmitting ? "확인 중..." : "확인하고 계속하기 🔓"}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {/* Toast */}
      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-pop-in">
          <div className="rounded-full bg-zinc-900 px-5 py-3 text-xs font-bold text-white shadow-xl">
            {toast}
          </div>
        </div>
      ) : null}

      <div className="mx-auto mt-6 max-w-4xl space-y-5 px-4">
        {/* Host 1-Minute Reminder Bar for Unlocked Scheduled Quizzes */}
        <ScheduledReminderBar items={scheduledTargets} onCopied={showToast} />

        {/* Filter & Search Bar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: `전체 (${counts.all})` },
                { id: "scheduled", label: `⏰ 예약됨 (${counts.scheduled})` },
                { id: "open", label: `진행 중 (${counts.open})` },
                { id: "closed", label: `마감됨 (${counts.closed})` },
                { id: "pinned", label: `📌 고정됨 (${counts.pinned})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  filter === tab.id
                    ? "bg-zinc-900 text-[#FEE500]"
                    : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="제목, 출제자 검색..."
              className="w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 py-2 text-xs focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        {/* List Content */}
        {loading ? (
          <div className="rounded-3xl border border-zinc-200 bg-white py-16 text-center text-sm font-semibold text-zinc-400">
            퀴즈 목록을 불러오는 중...
          </div>
        ) : quizzes.length === 0 ? (
          <div className="rounded-3xl border border-zinc-200 bg-white px-6 py-16 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
              <Gift className="h-7 w-7" />
            </div>
            <div>
              <p className="text-base font-black text-zinc-900">
                아직 만든 퀴즈가 없어요!
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                첫 번째 선착순 경품 퀴즈를 만들어 단톡방에 공유해 보세요.
              </p>
            </div>
            <Link
              href="/create"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#FEE500] px-6 py-3 text-sm font-black text-[#191919] shadow-sm hover:bg-[#F5DC00]"
            >
              <Sparkles className="h-4 w-4" />
              첫 퀴즈 만들기
            </Link>
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="rounded-3xl border border-zinc-200 bg-white py-14 text-center text-sm font-semibold text-zinc-400">
            조건에 맞는 퀴즈가 없습니다.
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredQuizzes.map((item) => {
              const theme = QUIZ_THEMES[item.themeId] ?? QUIZ_THEMES.kakao;
              const isBusy = busyId === item.id;
              const scheduled = isScheduledQuiz(item);
              const canEdit = item.status === "OPEN";

              return (
                <article
                  key={item.id}
                  className={`overflow-hidden rounded-3xl border bg-white shadow-sm transition ${
                    item.pinned
                      ? "border-amber-300 ring-2 ring-amber-200/60"
                      : "border-zinc-200/80"
                  }`}
                >
                  {/* Top theme bar */}
                  <div className={`h-2 w-full bg-gradient-to-r ${theme.gradient}`} />

                  <div className="p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.pinned ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-900">
                              <Pin className="h-3 w-3 fill-amber-700" />
                              고정됨
                            </span>
                          ) : null}
                          {scheduled ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-black text-sky-800">
                              <Clock className="h-3 w-3" />
                              예약됨 (
                              {new Date(item.openAt!).toLocaleString("ko-KR", {
                                month: "numeric",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                              )
                            </span>
                          ) : (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                                item.status === "OPEN"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-zinc-900 text-white"
                              }`}
                            >
                              {item.status === "OPEN" ? "● 진행 중" : "🏁 마감됨"}
                            </span>
                          )}
                          <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-600">
                            {QUIZ_TYPE_LABEL[item.quizType] ?? item.quizType}
                          </span>
                          <span className="text-[11px] font-bold text-zinc-500">
                            by {item.hostName}
                          </span>
                          {item.hasPassword ? (
                            <span
                              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                item.isUnlocked
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-zinc-100 text-zinc-500"
                              }`}
                            >
                              {item.isUnlocked ? (
                                <>
                                  <LockOpen className="h-2.5 w-2.5" />내 퀴즈
                                </>
                              ) : (
                                <>
                                  <Lock className="h-2.5 w-2.5" />
                                  관리 잠김
                                </>
                              )}
                            </span>
                          ) : null}
                          <span className="text-[11px] text-zinc-400">
                            {new Date(item.createdAt).toLocaleString("ko-KR", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <h2 className="text-lg font-black text-zinc-900 truncate">
                          {item.title}
                        </h2>
                        <p className="text-xs text-zinc-500 line-clamp-1">
                          Q. {item.question}
                        </p>
                      </div>

                      {/* Quick Icon Actions: Pin / Edit / Copy / Delete (all password-protected!) */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleProtectedAction(item, "pin")}
                          title={item.pinned ? "고정 해제" : "상단에 고정"}
                          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                            item.pinned
                              ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                              : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                          }`}
                        >
                          {item.pinned ? (
                            <>
                              <PinOff className="h-3.5 w-3.5" />
                              해제
                            </>
                          ) : (
                            <>
                              <Pin className="h-3.5 w-3.5" />
                              고정
                            </>
                          )}
                        </button>

                        {canEdit ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleProtectedAction(item, "edit")}
                            title={
                              scheduled
                                ? "예약된 퀴즈 내용 편집하기"
                                : "퀴즈 내용 편집하기 (기존 링크 유지)"
                            }
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50 ${
                              scheduled
                                ? "border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100"
                                : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                            }`}
                          >
                            <Pencil className="h-3.5 w-3.5 text-sky-600" />
                            편집
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              showToast(
                                "마감된 퀴즈는 편집할 수 없어요. '복사' 버튼으로 새 퀴즈를 만들어 보세요!"
                              )
                            }
                            title="마감된 퀴즈는 편집 불가 (복사 버튼 이용)"
                            className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-100 px-2.5 py-1.5 text-xs font-bold text-zinc-400 cursor-not-allowed"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            편집
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleProtectedAction(item, "copy")}
                          title="이 퀴즈를 복사해서 새로운 퀴즈 만들기"
                          className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 transition cursor-pointer disabled:opacity-50"
                        >
                          <CopyPlus className="h-3.5 w-3.5 text-violet-600" />
                          복사
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleProtectedAction(item, "delete")}
                          title={
                            item.pinned
                              ? "고정된 퀴즈는 삭제할 수 없습니다 (먼저 고정 해제)"
                              : "퀴즈 삭제"
                          }
                          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                            item.pinned
                              ? "border-zinc-200 bg-zinc-100 text-zinc-400 cursor-not-allowed"
                              : "border-zinc-200 bg-white text-rose-600 hover:border-rose-200 hover:bg-rose-50 cursor-pointer"
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {item.pinned ? "삭제 보호" : "삭제"}
                        </button>
                      </div>
                    </div>

                    {/* Stats + Navigation Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3.5">
                      <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-zinc-600">
                        <span className="inline-flex items-center gap-1 text-amber-800">
                          <Gift className="h-3.5 w-3.5 text-amber-500" />
                          남은 선물 {item.remainingPrizes}/{item.totalPrizes}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5 text-zinc-400" />
                          조회 {item.viewCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-rose-600">
                          <Flame className="h-3.5 w-3.5" />
                          오답 {item.wrongAttemptCount}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {scheduled ? (
                          <button
                            type="button"
                            onClick={() => void handleCopyTeaser(item)}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-black text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <Megaphone className="h-3.5 w-3.5" />
                            예고 멘트 복사
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => void handleCopyShareLink(item)}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#FEE500] px-3 py-1.5 text-xs font-black text-[#191919] hover:bg-[#F5DC00] cursor-pointer"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-700" />
                              복사됨!
                            </>
                          ) : (
                            <>
                              <Link2 className="h-3.5 w-3.5" />
                              공유 링크 복사
                            </>
                          )}
                        </button>
                        <Link
                          href={`/q/${item.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
                        >
                          열기
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleProtectedAction(item, "manage")}
                          className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-zinc-800 cursor-pointer"
                        >
                          <LayoutDashboard className="h-3.5 w-3.5 text-[#FEE500]" />
                          관전/관리
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
