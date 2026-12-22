import type { Metadata } from "next";
import Link from "next/link";
import { QuizClient } from "@/components/QuizClient";
import { quizStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const quiz = await quizStore.getPublicQuiz(id, false);

  if (!quiz) {
    return {
      title: "퀴즈를 찾을 수 없습니다 | 카톡 경품 퀴즈",
      description: "존재하지 않거나 삭제된 퀴즈입니다.",
    };
  }

  const isClosed = quiz.status === "CLOSED";
  const title = isClosed ? `[마감] ${quiz.ogTitle}` : quiz.ogTitle;
  const description = isClosed
    ? `선물 ${quiz.totalPrizes}개가 모두 주인을 찾았습니다! 누가 당첨됐는지 확인해 보세요.`
    : quiz.ogDescription;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ko_KR",
      images: [
        {
          url: `/q/${quiz.id}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/q/${quiz.id}/opengraph-image`],
    },
  };
}

export default async function QuizParticipantPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const quiz = await quizStore.getPublicQuiz(id, true);

  if (!quiz) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FB] px-4 text-center">
        <div className="max-w-sm rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm">
          <p className="text-4xl">🕵️‍♂️</p>
          <h1 className="mt-3 text-xl font-black text-zinc-900">
            퀴즈를 찾을 수 없어요
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            링크가 잘못되었거나 삭제된 퀴즈입니다.
          </p>
          <Link
            href="/create"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-block rounded-2xl bg-[#FEE500] px-6 py-3 text-sm font-black text-[#191919]"
          >
            새 퀴즈 직접 만들기 🎁
          </Link>
        </div>
      </main>
    );
  }

  return <QuizClient initialQuiz={quiz} />;
}
