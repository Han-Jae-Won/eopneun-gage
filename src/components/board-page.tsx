import Link from "next/link";
import { board, boardNo, playable, readScore } from "@/lib/board";
import { closedCount, data, openSidos, poolOf } from "@/lib/data";
import { sidoLabel } from "@/lib/regions";
import { ByAi } from "./by-ai";
import { Game } from "./game";

type Query = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function BoardPage({ sido, query }: { sido: string | null; query: Query }) {
  const shops = sido ? poolOf(sido) : data.shops;
  if (!playable(shops)) return (
    <div className="pt-6"><h1 className="font-sign text-3xl">문제를 준비하고 있습니다.</h1><p className="mt-3 leading-7">AI가 추천한 카페를 인허가 기록과 대조하는 중입니다. 끝나면 이 자리에 첫 판이 열립니다.</p></div>
  );
  // eslint-disable-next-line react-hooks/purity -- 요청마다 그리는 서버 화면이라 오늘 날짜를 읽어도 된다.
  const today = boardNo(Date.now());
  const asked = Number(one(query.n));
  const no = Number.isInteger(asked) && asked >= 1 && asked <= 9999 ? asked : today;
  const path = sido ? `/r/${sido}` : "";
  return (
    <>
      <Game key={`${path}:${no}`} shops={board(shops, no, `${data.weeks[0]}|${sido ?? "all"}`)} no={no} weeks={data.weeks} checkedOn={data.checkedOn}
        place={sido ? sidoLabel(sido) : ""} path={path} challenge={one(query.n) ? readScore(one(query.c)) : null} total={{ checked: data.shops.length, closed: closedCount }} />
      {openSidos.length > 0 && (
        <nav aria-label="지역별 판" className="mt-6">
          <h2 className="font-sign text-2xl">아는 동네로 하기</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {sido && <li><Link href="/" className="inline-flex min-h-11 items-center rounded-md border-2 border-ink bg-paper px-4 font-semibold">전국</Link></li>}
            {openSidos.filter((s) => s !== sido).map((s) => <li key={s}><Link href={`/r/${s}`} className="inline-flex min-h-11 items-center rounded-md border-2 border-ink bg-paper px-4 font-semibold">{sidoLabel(s)}</Link></li>)}
          </ul>
        </nav>
      )}
      {!sido && <ByAi />}
    </>
  );
}
