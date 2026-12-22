"use client";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Call inside a user click handler so browsers allow subsequent audio playback.
 */
export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.02);
  } catch {
    // ignore
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume = 0.16,
  type: OscillatorType = "sine"
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playChime(
  kind: "oneMinute" | "countdownTick" | "openFanfare"
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (kind === "oneMinute") {
      // Pleasant 2-note alert chime (C5 -> G5)
      playTone(ctx, 523.25, 0, 0.22, 0.18, "triangle");
      playTone(ctx, 783.99, 0.2, 0.35, 0.2, "triangle");
    } else if (kind === "countdownTick") {
      // Short crisp countdown tick
      playTone(ctx, 880, 0, 0.09, 0.12, "sine");
    } else if (kind === "openFanfare") {
      // Cheerful open fanfare (C5 -> E5 -> G5 -> C6)
      playTone(ctx, 523.25, 0, 0.16, 0.18, "triangle");
      playTone(ctx, 659.25, 0.12, 0.16, 0.18, "triangle");
      playTone(ctx, 783.99, 0.24, 0.18, 0.2, "triangle");
      playTone(ctx, 1046.5, 0.36, 0.42, 0.22, "triangle");
    }
  } catch {
    // ignore audio failure
  }
}

export function triggerVibrate(pattern: number | number[]): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore
    }
  }
}

export async function requestBrowserNotificationPermission(): Promise<
  "granted" | "denied" | "unsupported"
> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    const result = await Notification.requestPermission();
    return result === "granted" ? "granted" : "denied";
  } catch {
    return "unsupported";
  }
}

export function showBrowserNotification(title: string, body: string): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification(title, { body });
  } catch {
    // ignore in restricted webviews
  }
}

export function buildOneMinuteTeaserText(
  title: string,
  shareUrl: string,
  totalPrizes: number,
  openAt?: string
): string {
  const timeText = openAt
    ? new Date(openAt).toLocaleTimeString("ko-KR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "잠시 후";
  return [
    `🔥 [곧 퀴즈 오픈! ${timeText} 시작]`,
    `"${title}"`,
    `선착순 ${totalPrizes}명에게 선물이 쏟아집니다! 🎁`,
    `다들 손가락 풀고 미리 입장해서 대기하세요 👇`,
    shareUrl,
  ].join("\n");
}
