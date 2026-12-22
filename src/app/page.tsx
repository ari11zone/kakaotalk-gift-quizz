import Link from "next/link";
import {
  Flame,
  Gift,
  Lock,
  MessageCircle,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-[#FFFBEA] via-[#F8F9FB] to-white">
      {/* Top Nav */}
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FEE500] shadow-sm">
            <Gift className="h-5 w-5 text-[#3C1E1E]" />
          </div>
          <div>
            <span className="text-base font-black tracking-tight text-zinc-900">
              카톡 경품 퀴즈
            </span>
            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
              BETA
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/quizzes"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-bold text-zinc-700 transition hover:bg-zinc-50"
          >
            내 퀴즈 목록
          </Link>
          <Link
            href="/create"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-zinc-800"
          >
            <Sparkles className="h-4 w-4 text-[#FEE500]" />
            퀴즈 만들기
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-5 pt-10 pb-16 sm:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white px-3.5 py-1.5 text-xs font-bold text-amber-800 shadow-sm">
              <Flame className="h-4 w-4 text-orange-500" />
              단톡방 분위기 200% 끌어올리는 선착순 기프티콘 쟁탈전
            </div>

            <h1 className="text-4xl font-black leading-[1.18] tracking-tight text-zinc-900 sm:text-5xl">
              카톡에 링크 하나 툭,
              <br />
              <span className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 bg-clip-text text-transparent">
                가장 먼저 맞춘 친구가
              </span>
              <br />
              기프티콘을 가져가요 🎁
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg">
              내가 가진 기프티콘을 1개부터 여러 개까지 걸고, 직접 만든 퀴즈를
              카카오톡에 공유해 보세요. 예쁜 미리보기 카드와 함께 선착순
              정답자에게만 선물이 공개되고, 다 소진되면 자동으로 마감됩니다!
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/create"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FEE500] px-7 py-4 text-base font-black text-[#191919] shadow-md shadow-amber-200/70 transition hover:bg-[#F5DC00] active:scale-[0.99]"
              >
                <MessageCircle className="h-5 w-5 fill-[#191919]" />
                지금 바로 퀴즈 만들기
              </Link>
              <Link
                href="/quizzes"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-6 py-4 text-base font-bold text-zinc-700 transition hover:bg-zinc-50"
              >
                📋 내가 만든 퀴즈 목록
              </Link>
            </div>
          </div>

          {/* Visual Mockup */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-sm rounded-[2rem] border border-zinc-200/80 bg-[#BACEE0] p-5 shadow-xl">
              <div className="mb-3 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>💬 우리 단톡방 (8)</span>
                <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[10px]">
                  실시간 미리보기
                </span>
              </div>

              <div className="space-y-3">
                <div className="ml-auto max-w-[240px] rounded-2xl rounded-tr-sm bg-[#FEE500] px-3.5 py-2.5 text-xs font-semibold text-zinc-900 shadow-sm">
                  다들 집중!! 선착순 3명 스벅 쏩니다 ☕🔥
                </div>

                <div className="ml-auto max-w-[260px] overflow-hidden rounded-2xl bg-white shadow-lg">
                  <div className="bg-gradient-to-br from-rose-500 via-orange-400 to-amber-300 p-4 text-white">
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span className="rounded-full bg-black/20 px-2 py-0.5">
                        🔥 선착순 3명
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-zinc-900">
                        남은 선물 3/3
                      </span>
                    </div>
                    <p className="mt-2.5 text-base font-black leading-snug">
                      내 최애 커피 메뉴 맞추기 퀴즈!
                    </p>
                    <p className="mt-1 text-[11px] opacity-90">
                      정답 맞추면 모자이크가 풀립니다 👀
                    </p>
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-bold text-zinc-900">
                      눌러서 바로 도전하기 →
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      1등 치킨 · 2등 커피 · 3등 아이스크림
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs shadow-sm">
                    😱
                  </div>
                  <div className="rounded-2xl rounded-tl-sm bg-white px-3 py-2 text-xs text-zinc-800 shadow-sm">
                    헐 오답 멘트 뭔데 약올라요 ㅋㅋㅋ 다시 도전함!!
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-5xl px-5 pb-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <Gift className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-zinc-900">
              선물 1개부터 여러 개까지
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              선착순 1명 독식부터 1~N등 차등 선물, 정답자 랜덤 복불복 뽑기까지
              자유롭게 설정할 수 있어요.
            </p>
          </div>

          <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <Zap className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-zinc-900">
              유쾌한 오답 리액션
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              틀릴 때마다 흔들리는 카드와 찰진 놀림 멘트, 쿨타임 타이머, 실시간
              오답 구경 대시보드를 제공해요.
            </p>
          </div>

          <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-zinc-900">
              철통 기프티콘 보안
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              정답 전에는 기프티콘이 절대 노출되지 않으며, 1인 1당첨 제한과
              자동 마감으로 공정하게 지급돼요.
            </p>
          </div>

          <div className="rounded-3xl border border-zinc-200/80 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <Trophy className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-extrabold text-zinc-900">
              명예의 전당 & 승리 한마디
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              당첨자가 약올리기 한마디를 남기면, 늦게 들어온 친구들에게 마감
              화면과 함께 공개됩니다!
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
