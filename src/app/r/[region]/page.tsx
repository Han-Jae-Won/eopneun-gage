import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BoardPage } from "@/components/board-page";
import { readScore } from "@/lib/board";
import { openSidos, playOf } from "@/lib/data";
import { sidoLabel } from "@/lib/regions";

type Props = { params: Promise<{ region: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { region } = await params;
  if (!openSidos.includes(region)) return {};
  const place = sidoLabel(region), q = await searchParams, score = q.n ? readScore(String(q.c ?? "")) : null;
  const title = score === null ? `AI가 추천한 ${place} 카페, 아직 있을까요?` : `${playOf(region).place || "전국"} 카페로 ${score}점, 너는 몇 점?`;
  const description = `AI가 추천한 ${place} 카페를 정부 인허가 기록과 대조했습니다. 폐업 신고된 곳을 60초 안에 골라내 보세요.`;
  const card = new URLSearchParams({ r: region, ...(score === null ? {} : { c: String(score), n: String(q.n) }) });
  return { title, description, alternates: { canonical: `/r/${region}` }, openGraph: { title, description, images: [{ url: `/api/card?${card}`, width: 1200, height: 630 }] } };
}
export default async function Page({ params, searchParams }: Props) {
  const { region } = await params;
  if (!openSidos.includes(region)) notFound();
  return <BoardPage sido={region} query={await searchParams} />;
}
