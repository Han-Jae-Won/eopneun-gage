import { shown } from "@/lib/data";
import { askedLink, date, placeOf, shopLink, sinceClosed } from "@/lib/text";

/** 답까지 보여 주는 실제 사례. 게임 문제에는 나오지 않는 곳들이다. */
export function Proof() {
  return (
    <section className="mt-9">
      <h2 className="font-sign text-2xl">폐업했는데 여러 AI가 추천한 카페</h2>
      <ul className="mt-2 border-t-2 border-ink">
        {shown.map((s) => (
          <li key={s.id} className="border-b border-line py-3">
            <p className="text-lg leading-7"><strong className="line-through decoration-gone decoration-2">{s.name}</strong> <span className="text-sm text-sub">{placeOf(s)}</span></p>
            <p className="leading-7"><span className="font-semibold text-gone">{date(s.licence.closedOn)} 폐업 신고.</span> {sinceClosed(s.licence.closedOn, s.week)} 뒤인 {date(s.week)} 주에도 AI {s.ais.length}곳이 추천했습니다. ({s.ais.join(", ")})</p>
            <p className="flex flex-wrap gap-x-5 text-sm">
              <a href={askedLink(s.region)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">GenRank의 {placeOf(s)} 카페 질문</a>
              <a href={shopLink(s.slug)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">GenRank의 이 가게</a>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
