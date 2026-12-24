import Link from "next/link";
import { REGIONS, sidoLabel, SIDOS } from "@/lib/regions";

/** 만날 동네 고르기. sido를 주면 그 시도만 보인다. */
export function Towns({ sido }: { sido: string | null }) {
  const groups = (sido ? [sido] : SIDOS).map((s) => ({ s, list: REGIONS.filter((r) => r.sido === s) })).filter((g) => g.list.length);
  return (
    <section id="towns" className="mt-9 scroll-mt-3">
      <h2 className="font-sign text-2xl">어디서 만나요?</h2>
      <p className="mt-1 leading-7">동네를 고르면 AI가 추천한 카페 중 영업 중인 곳만 골라 약속을 잡을 수 있습니다.</p>
      {sido ? <div className="mt-2"><Chips list={groups[0].list} /></div> : (
        <div className="mt-2 border-t-2 border-ink">
          {groups.map(({ s, list }) => (
            <details key={s} className="border-b border-line" name="towns">
              <summary className="flex min-h-12 cursor-pointer items-center justify-between font-semibold">{sidoLabel(s)}<span className="text-sm font-normal text-sub">{list.length === 1 ? "1곳" : `동네 ${list.length}곳`}</span></summary>
              <div className="pb-3"><Chips list={list} /></div>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
function Chips({ list }: { list: typeof REGIONS }) {
  return <ul className="flex flex-wrap gap-2">{list.map((r) => <li key={r.slug}><Link prefetch={false} href={`/q/${r.slug}`} className="inline-flex min-h-11 items-center rounded-md border-2 border-ink bg-paper px-3 font-semibold">{r.name ?? `${r.label} 전체`}</Link></li>)}</ul>;
}
