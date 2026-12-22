import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "카톡 경품 퀴즈 — 선착순 기프티콘 쟁탈전 🎁",
  description:
    "카카오톡에 링크를 공유하고 가장 먼저 정답을 맞춘 친구에게 기프티콘을 자동으로 선물해 보세요!",
  openGraph: {
    title: "카톡 경품 퀴즈 — 선착순 기프티콘 쟁탈전 🎁",
    description:
      "단톡방에 퀴즈를 올리고 선착순 정답자에게 기프티콘을 쏴보세요!",
    type: "website",
    locale: "ko_KR",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const kakaoJsKey = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;

  return (
    <html lang="ko">
      <body className="min-h-screen antialiased selection:bg-amber-200 selection:text-zinc-900">
        {children}
        {kakaoJsKey ? (
          <Script
            src="https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js"
            strategy="afterInteractive"
          />
        ) : null}
      </body>
    </html>
  );
}
