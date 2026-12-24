import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MeetForm, MeetTools } from "@/components/meet";
import { Shopfront } from "@/components/shopfront";
import { kstDay } from "@/lib/board";
import { data, stillOf } from "@/lib/data";
import { meetPath, nextSaturday, readMeet, when } from "@/lib/meet";
import { regionOf } from "@/lib/regions";
import { askedLink, date, shopLink } from "@/lib/text";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
async function find(searchParams: Props["searchParams"]) {
  const q = await searchParams;
  const m = readMeet((k) => (typeof q[k] === "string" ? q[k] : null));
  const shop = m ? stillOf(m.q, m.s) : undefined;
  return m && shop ? { ...m, shop } : null;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const m = await find(searchParams);
  if (!m?.d || !m.t) return { title: "약속 잡기", robots: { index: false } };
  const title = `${when(m.d, m.t)}, ${m.shop.name}에서 만나요`, description = `인허가 기록으로 영업 중인지 확인한 카페입니다. ${m.shop.licence.address}`;
  return { title, description, robots: { index: false }, openGraph: { title, description, images: [{ url: `/api/card?${new URLSearchParams({ q: m.q, s: m.s, d: m.d, t: m.t })}`, width: 1200, height: 630 }] } };
}

export default async function MeetPage({ searchParams }: Props) {
  const m = await find(searchParams);
  if (!m) redirect("/");
  const { shop, q, s, d, t } = m, open = shop.answer === "open", region = regionOf(q)!;
  // eslint-disable-next-line react-hooks/purity -- 요청마다 그리는 서버 화면이라 오늘 날짜를 읽어도 된다.
  const today = kstDay(Date.now());
  return (
    <article className="pt-3">
      <h1 className="mb-4 font-sign text-3xl leading-tight">{d && t ? <>{when(d, t)},<br />여기서 만나요</> : "언제 만날까요?"}</h1>
      <Shopfront name={shop.name} tone={2} shown={shop.answer} closedOn={shop.licence.closedOn} />
      <p className={`mt-4 text-lg font-semibold leading-7 ${open ? "text-here" : "text-gone"}`}>{open ? `${date(data.checkedOn)}에 받은 인허가 기록에 영업 중으로 적혀 있습니다.` : `${date(shop.licence.closedOn)}에 폐업 신고된 곳입니다. 다른 곳을 골라 주세요.`}</p>
      <p className="mt-1 leading-7">{shop.licence.address}</p>
      <p className="flex flex-wrap items-center gap-x-4 text-sm text-sub">
        <span>AI {shop.ais.length}곳이 추천 ({shop.ais.join(", ")}, {date(shop.week)} 주)</span>
        <a className="inline-flex min-h-11 items-center text-ink underline underline-offset-4" href={shopLink(shop.slug)} target="_blank" rel="noreferrer">GenRank의 이 가게</a>
        <a className="inline-flex min-h-11 items-center text-ink underline underline-offset-4" href={askedLink(q)} target="_blank" rel="noreferrer">AI 답변 보기</a>
      </p>
      {open && (d && t
        ? <MeetTools q={q} s={s} d={d} t={t} name={shop.name} address={shop.licence.address} />
        : <MeetForm q={q} s={s} today={today} first={nextSaturday(today)} />)}
      <p className="mt-6 border-t border-line pt-4 text-sm leading-6 text-sub">쉬는 날과 영업시간은 기록에 없습니다. 출발 전에 지도나 전화로 확인해 주세요. {d && <Link href={meetPath({ q, s })} className="inline-flex min-h-11 items-center text-ink underline underline-offset-4">날짜 바꾸기</Link>}</p>
      <div className="mt-3 grid gap-2">
        <Link href={`/q/${q}`} className="flex min-h-12 items-center justify-center rounded-md border-2 border-ink bg-paper px-3 font-semibold">{region.label}의 다른 카페 보기</Link>
        <Link href={`/r/${region.sido}`} className="flex min-h-12 items-center justify-center rounded-md border-2 border-ink bg-paper px-3 font-semibold">만나기 전에 60초 게임으로 겨루기</Link>
      </div>
    </article>
  );
}
