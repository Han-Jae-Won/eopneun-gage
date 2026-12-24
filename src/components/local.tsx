import { poolOf } from "@/lib/data";
import { sidoLabel } from "@/lib/regions";
import { placeOf, shopLink } from "@/lib/text";
import type { Shop } from "@/lib/types";

/** 이 시도에서 확인한 수와, 여러 AI가 추천했고 영업 중인 카페. 오늘 판에 나온 가게는 답이 되므로 뺀다. */
export function Local({ sido, place, hidden }: { sido: string; place: string; hidden: Shop[] }) {
  const pool = poolOf(sido), name = sidoLabel(sido);
  const closed = pool.filter((s) => s.answer === "closed").length;
  const known = new Set(hidden.map((s) => s.id));
  const good = pool.filter((s) => s.answer === "open" && !known.has(s.id)).sort((a, b) => b.week.localeCompare(a.week) || b.ais.length - a.ais.length || a.name.localeCompare(b.name, "ko")).slice(0, 7);
  return (
    <section className="mt-9">
      <h2 className="font-sign text-2xl">AI가 추천한 {name} 카페</h2>
      <p className="mt-1 leading-7">기록을 확인한 {pool.length.toLocaleString()}곳 중 {closed > 0 ? `${closed}곳이 폐업 신고된 곳이었습니다.` : "폐업 신고된 곳은 없었습니다."}{place !== name && ` 폐업한 곳이 적어 위의 판은 ${place || "전국"} 카페로 만듭니다.`}</p>
      <h3 className="mt-4 font-semibold">여러 AI가 추천했고 영업 중인 곳</h3>
      <ul className="mt-2 border-t-2 border-ink">
        {good.map((s) => (
          <li key={s.id} className="border-b border-line">
            <a href={shopLink(s.slug)} target="_blank" rel="noreferrer" className="flex min-h-14 items-center justify-between gap-3 py-2">
              <span className="min-w-0"><span className="block font-semibold">{s.name}</span><span className="block text-sm text-sub">{placeOf(s) === name ? s.licence.address.split(/\s+/).slice(1, 3).join(" ") : placeOf(s)}</span></span>
              <span className="shrink-0 text-sm">AI {s.ais.length}곳 추천</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
