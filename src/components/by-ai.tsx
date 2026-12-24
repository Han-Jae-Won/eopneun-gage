import { data } from "@/lib/data";
import { categoryLink } from "@/lib/text";

/** AI마다 폐업 신고된 카페를 몇 곳 추천했는지. 막대는 비율, 숫자는 실제 가게 수다. */
export function ByAi() {
  const top = Math.max(...data.ais.map((a) => a.closed / a.checked));
  return (
    <section className="mt-9">
      <h2 className="font-sign text-2xl">어느 AI가 없는 가게를 말했을까요?</h2>
      <p className="mt-1 leading-7">AI가 추천한 카페 중 기록을 확인한 곳과, 그중 폐업 신고된 곳입니다. 막대는 비율이고, 가장 긴 막대가 {(top * 100).toFixed(1)}%입니다.</p>
      <ul className="mt-3 border-t-2 border-ink">
        {data.ais.map((a) => (
          <li key={a.name} className="border-b border-line py-2.5">
            <p className="flex justify-between gap-3"><span className="font-semibold">{a.name}</span><span className="shrink-0 tabular-nums">{a.checked.toLocaleString()}곳 중 <strong className={a.closed ? "text-gone" : "text-here"}>{a.closed}곳</strong></span></p>
            <div className="mt-1.5 h-2 bg-paper" aria-hidden><div className="h-full bg-gone" style={{ width: `${(a.closed / a.checked / top) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
      <p className="text-sm"><a href={categoryLink} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">GenRank의 카페 카테고리에서 원래 자료 보기</a></p>
    </section>
  );
}
