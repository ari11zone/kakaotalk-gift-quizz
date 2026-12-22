"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, BellRing, Check, Clock, Megaphone } from "lucide-react";
import {
  buildOneMinuteTeaserText,
  playChime,
  requestBrowserNotificationPermission,
  showBrowserNotification,
  triggerVibrate,
  unlockAudio,
} from "@/lib/notify";

export interface ScheduledQuizTarget {
  id: string;
  title: string;
  openAt: string;
  totalPrizes: number;
}

interface ScheduledReminderBarProps {
  items: ScheduledQuizTarget[];
  onCopied?: (msg: string) => void;
}

function formatShortCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function ScheduledReminderBar({
  items,
  onCopied,
}: ScheduledReminderBarProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [alarmEnabled, setAlarmEnabled] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const notifiedOneMinRef = useRef<Set<string>>(new Set());
  const notifiedOpenRef = useRef<Set<string>>(new Set());

  const upcoming = useMemo(() => {
    return items
      .filter((item) => new Date(item.openAt).getTime() > nowMs - 5000)
      .sort(
        (a, b) => new Date(a.openAt).getTime() - new Date(b.openAt).getTime()
      );
  }, [items, nowMs]);

  useEffect(() => {
    if (items.length === 0) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [items.length]);

  useEffect(() => {
    if (!alarmEnabled) return;

    for (const item of items) {
      const diffMs = new Date(item.openAt).getTime() - nowMs;

      if (
        diffMs <= 60_000 &&
        diffMs > 0 &&
        !notifiedOneMinRef.current.has(item.id)
      ) {
        notifiedOneMinRef.current.add(item.id);
        playChime("oneMinute");
        triggerVibrate([200, 100, 200]);
        showBrowserNotification(
          "🔥 1분 뒤 경품 퀴즈 오픈!",
          `"${item.title}" 카톡방에 예고 멘트를 지금 공유해 보세요!`
        );
      }

      if (
        diffMs <= 0 &&
        diffMs > -5_000 &&
        !notifiedOpenRef.current.has(item.id)
      ) {
        notifiedOpenRef.current.add(item.id);
        playChime("openFanfare");
        triggerVibrate([150, 80, 150, 80, 300]);
        showBrowserNotification(
          "🎉 퀴즈가 방금 오픈되었습니다!",
          `"${item.title}" 지금부터 참여할 수 있어요!`
        );
      }
    }
  }, [alarmEnabled, items, nowMs]);

  if (upcoming.length === 0) return null;

  const next = upcoming[0];
  const diffMs = new Date(next.openAt).getTime() - nowMs;
  const isWithinOneMinute = diffMs <= 60_000 && diffMs > 0;
  const isJustOpened = diffMs <= 0;

  const handleToggleAlarm = async () => {
    if (!alarmEnabled) {
      unlockAudio();
      await requestBrowserNotificationPermission();
      playChime("oneMinute");
      setAlarmEnabled(true);
    } else {
      setAlarmEnabled(false);
    }
  };

  const handleCopyTeaser = async (target: ScheduledQuizTarget) => {
    const shareUrl = `${window.location.origin}/q/${target.id}`;
    const text = buildOneMinuteTeaserText(
      target.title,
      shareUrl,
      target.totalPrizes,
      target.openAt
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(target.id);
      onCopied?.("📢 카톡방 예고 멘트와 링크가 복사되었어요! 바로 붙여넣으세요.");
      setTimeout(() => {
        setCopiedId((prev) => (prev === target.id ? null : prev));
      }, 2200);
    } catch {
      onCopied?.(text);
    }
  };

  return (
    <div
      className={`rounded-3xl border p-4 shadow-sm transition ${
        isWithinOneMinute
          ? "border-rose-300 bg-rose-50 ring-2 ring-rose-200"
          : isJustOpened
          ? "border-emerald-300 bg-emerald-50"
          : "border-sky-200 bg-sky-50/80"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                isWithinOneMinute
                  ? "bg-rose-600 text-white animate-pulse"
                  : isJustOpened
                  ? "bg-emerald-600 text-white"
                  : "bg-sky-700 text-white"
              }`}
            >
              <Clock className="h-3 w-3" />
              {isJustOpened
                ? "🎉 방금 오픈!"
                : isWithinOneMinute
                ? "🔥 1분 전 카운트다운!"
                : "⏰ 예약 오픈 대기"}
            </span>
            <span className="text-xs font-black tabular-nums text-zinc-900">
              {isJustOpened ? "진행 중" : `${formatShortCountdown(diffMs)} 남음`}
            </span>
          </div>
          <p className="text-sm font-black text-zinc-900 truncate">
            {next.title}
          </p>
          <p className="text-[11px] text-zinc-600">
            {alarmEnabled
              ? "🔔 알림 켜짐 — 오픈 1분 전 & 정각에 소리와 브라우저 알림으로 알려드려요!"
              : "알림을 켜두면 오픈 1분 전에 소리와 알림으로 챙겨드려요."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleToggleAlarm()}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition cursor-pointer ${
              alarmEnabled
                ? "bg-zinc-900 text-[#FEE500] hover:bg-zinc-800"
                : "bg-white border border-sky-300 text-sky-900 hover:bg-sky-100"
            }`}
          >
            {alarmEnabled ? (
              <>
                <BellRing className="h-3.5 w-3.5" />
                1분 전 알림 켜짐
              </>
            ) : (
              <>
                <Bell className="h-3.5 w-3.5" />
                1분 전 알림 켜기
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyTeaser(next)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FEE500] px-3.5 py-2 text-xs font-black text-[#191919] shadow-sm hover:bg-[#F5DC00] cursor-pointer"
          >
            {copiedId === next.id ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                예고 멘트 복사됨!
              </>
            ) : (
              <>
                <Megaphone className="h-3.5 w-3.5" />
                카톡 예고 멘트 복사
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
