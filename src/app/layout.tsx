import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { data } from "@/lib/data";
import { date, NAME, SITE, span } from "@/lib/text";
import "@fontsource/do-hyeon/400.css";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

const description = "내일 만날 카페를 AI에게 물어본 사람이 약속 전날 밤에 하는 60초 게임입니다. 폐업한 곳을 골라내고, 정부 인허가 기록에 영업 중인 카페로 약속을 잡아 친구에게 보냅니다.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `${NAME}: AI가 추천한 카페, 아직 있을까요?`, template: `%s | ${NAME}` },
  description,
  openGraph: { siteName: NAME, locale: "ko_KR", type: "website", title: NAME, description, images: [{ url: "/api/card", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#cfe3ec" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <header className="mx-auto flex w-full max-w-lg items-center justify-between px-4 pt-1">
          <Link href="/" className="inline-flex min-h-11 items-center font-sign text-xl">{NAME}</Link>
          <Link href="/rules" className="inline-flex min-h-11 items-center underline underline-offset-4">판정 기준</Link>
        </header>
        <main className="mx-auto w-full max-w-lg flex-1 overflow-x-clip px-4 pb-10">{children}</main>
        <footer className="bg-road px-4 py-6 text-sm leading-6 text-white">
          <div className="mx-auto max-w-lg">
            <p>AI 추천 자료: <a className="underline underline-offset-4" href="https://www.genrank.com/ko-kr">GenRank.com</a></p>
            <p>영업과 폐업 기록: 행정안전부 지방행정 인허가 자료(공공데이터포털)</p>
            {data.shops.length > 0 && <p>자료 기준: AI 답변은 {span(data.weeks)}, 인허가 기록은 {date(data.checkedOn)}에 받은 파일</p>}
            <p>대조와 판정은 이 게임이 한 것이며, 두 기관의 발표가 아닙니다.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
