import type { Metadata } from "next";
import { BoardPage } from "@/components/board-page";
import { readScore } from "@/lib/board";
import { NAME } from "@/lib/text";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = await searchParams;
  const score = q.n ? readScore(String(q.c ?? "")) : null;
  if (score === null) return { alternates: { canonical: "/" } };
  const title = `나는 ${score}점, 너는 몇 점?`;
  return { title, alternates: { canonical: "/" }, openGraph: { title: `${title} ${NAME}`, images: [{ url: `/api/card?c=${score}&n=${encodeURIComponent(String(q.n))}`, width: 1200, height: 630 }] } };
}
export default async function Page({ searchParams }: Props) {
  return <BoardPage sido={null} query={await searchParams} />;
}
