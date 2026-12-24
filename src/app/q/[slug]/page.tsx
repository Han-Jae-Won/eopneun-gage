import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { answersIn, type Answered } from "@/lib/answers";
import { data, poolOf } from "@/lib/data";
import { meetPath } from "@/lib/meet";
import { REGIONS, regionOf, sidoLabel } from "@/lib/regions";
import { askedLink, date, shopLink } from "@/lib/text";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, region = regionOf(slug);
  if (!region) return {};
  const title = `${region.label} 카페, AI 추천 중 지금 영업하는 곳`;
  const description = `AI에게 ${region.label} 카페를 물었을 때 나온 곳을 정부 인허가 기록과 대조했습니다. 폐업 신고된 곳은 빼고, 영업 중인 곳으로 약속을 잡아 친구에게 보내세요.`;
  return { title, description, alternates: { canonical: `/q/${slug}` }, openGraph: { title, description, images: [{ url: `/api/card?q=${slug}`, width: 1200, height: 630 }] } };
}

export default async function Question({ params }: Props) {
  const { slug } = await params, region = regionOf(slug);
  if (!region) notFound();
  const { from, week, cafes } = await answersIn(region);
  const open = cafes.filter((c) => c.shop?.answer === "open"), closed = cafes.filter((c) => c.shop?.answer === "closed"), rest = cafes.filter((c) => !c.shop);
  const near = REGIONS.filter((r) => r.sido === region.sido && r.slug !== slug);
  return (
    <article className="pt-4">
      <h1 className="font-sign text-3xl leading-tight">{region.label}에서 만날 카페 고르기</h1>
      <p className="mt-2 leading-7">AI가 추천한 {cafes.length}곳을 인허가 기록과 대조했습니다. 고르면 친구에게 보낼 약속이 됩니다.</p>
      <p className="mt-1 text-sm leading-6 text-sub">AI 답변은 {date(week)} 주, 인허가 기록은 {date(data.checkedOn)} 기준</p>
      <p className="text-sm"><a className="inline-flex min-h-11 items-center text-ink underline underline-offset-4" href={askedLink(slug)} target="_blank" rel="noreferrer">GenRank에서 이 질문의 AI 답변 보기</a></p>
      {from === "stored" && <p role="status" className="mt-2 bg-lamp px-4 py-3 leading-6">지금 GenRank.com이 답하지 않아 저장해 둔 {date(week)} 주 자료를 보여 드립니다.</p>}
      {cafes.length === 0 && <p role="status" className="mt-4 bg-paper px-4 py-4 leading-7">이번 주에는 AI가 이 지역 카페를 하나도 말하지 않았습니다. 아래에서 가까운 동네를 골라 보세요.</p>}

      {open.length > 0 && <>
        <h2 className="mt-7 font-sign text-2xl">지금 영업 중인 {open.length}곳</h2>
        <ul className="mt-2 border-t-2 border-ink">
          {open.map((c) => (
            <li key={c.said.id} className="flex items-center justify-between gap-3 border-b border-line pb-2.5">
              <Cafe {...c} note={c.shop!.licence.address.replace(/\s*[,(].*$/, "").split(/\s+/).slice(1).join(" ")} />
              <Link href={meetPath({ q: slug, s: c.said.id })} aria-label={`${c.said.name}에서 약속 잡기`} className="inline-flex min-h-11 shrink-0 items-center rounded-md bg-here px-3 font-semibold text-white">약속 잡기</Link>
            </li>
          ))}
        </ul>
      </>}
      {cafes.length > 0 && open.length === 0 && <p role="status" className="mt-4 bg-paper px-4 py-4 leading-7">영업 중이라고 확인된 곳이 아직 없습니다. 가까운 동네를 골라 보세요.</p>}

      {closed.length > 0 && <>
        <h2 className="mt-8 font-sign text-2xl">AI는 추천했지만 폐업 신고된 {closed.length}곳</h2>
        <ul className="mt-2 border-t-2 border-ink">{closed.map((c) => <li key={c.said.id} className="border-b border-line py-2.5"><Cafe {...c} note={`${date(c.shop!.licence.closedOn)} 폐업 신고`} gone /></li>)}</ul>
      </>}
      {rest.length > 0 && (
        <details className="mt-8">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">기록이 분명하지 않은 {rest.length}곳 보기</summary>
          <p className="mt-1 text-sm leading-6 text-sub">이름이 겹치거나 기록에서 찾지 못한 곳입니다. 문을 닫았다는 뜻이 아닙니다.</p>
          <ul className="mt-2 border-t border-line">{rest.map((c) => <li key={c.said.id} className="border-b border-line py-2"><Cafe {...c} /></li>)}</ul>
        </details>
      )}

      <Link href={poolOf(region.sido).length ? `/r/${region.sido}` : "/"} className="mt-8 flex min-h-14 items-center justify-center rounded-md bg-ink px-4 text-center font-sign text-2xl text-white">{sidoLabel(region.sido)} 카페로 60초 게임하기</Link>
      {near.length > 0 && (
        <nav aria-label="가까운 동네" className="mt-8">
          <h2 className="font-sign text-2xl">가까운 동네</h2>
          <ul className="mt-2 flex flex-wrap gap-2">{near.map((r) => <li key={r.slug}><Link href={`/q/${r.slug}`} className="inline-flex min-h-11 items-center rounded-md border-2 border-ink bg-paper px-3 font-semibold">{r.name ?? r.label}</Link></li>)}</ul>
        </nav>
      )}
    </article>
  );
}

function Cafe({ said, note, gone }: Answered & { note?: string; gone?: boolean }) {
  return (
    <div className="min-w-0">
      <a href={shopLink(said.slug)} target="_blank" rel="noreferrer" className={`inline-flex min-h-11 items-center font-semibold underline decoration-line underline-offset-4 ${gone ? "line-through decoration-gone decoration-2" : ""}`}>{said.name}</a>
      {note && <p className={`text-sm leading-6 ${gone ? "text-gone" : "text-sub"}`}>{note}</p>}
      <p className="text-sm leading-6 text-sub">{said.ais.join(", ")}</p>
    </div>
  );
}
