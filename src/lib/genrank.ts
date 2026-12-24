import "server-only";

export const CATEGORY = "places-cafes";
interface Result {
  week_start: string;
  models: { model_id: string; name: string }[];
  responses: { model_id: string; status: string; entities: { id: string; slug: string; name: string }[] }[];
}
export interface Said { id: string; slug: string; name: string; ais: string[] }

/** 지역 질문 하나에 AI들이 말한 카페. 지난 주의 답은 바뀌지 않아 오래 저장하고, 주를 적지 않으면 가장 새 주를 하루에 한 번 다시 읽는다. */
export async function cafesIn(region: string, week?: string): Promise<{ week: string; cafes: Said[] }> {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new Error("GENRANK_API_KEY가 없습니다.");
  const res = await fetch(`https://www.genrank.com/api/v2/questions/${CATEGORY}--${region}/results?language=ko${week ? `&week=${week}` : ""}`, {
    headers: { Authorization: `Bearer ${key}` }, next: { revalidate: week ? 14 * 86_400 : 86_400 }, signal: AbortSignal.timeout(week ? 15_000 : 6_000),
  });
  if (!res.ok) throw new Error(`GenRank 응답 ${res.status}`);
  return readCafes((await res.json()) as Result);
}

export function readCafes(raw: Result): { week: string; cafes: Said[] } {
  const label = new Map(raw.models.map((m) => [m.model_id, m.name]));
  const found = new Map<string, Said>();
  for (const r of raw.responses) {
    const ai = label.get(r.model_id);
    if (!ai || r.status !== "ok") continue;
    for (const e of r.entities) {
      const cafe = found.get(e.id) ?? { id: e.id, slug: e.slug, name: e.name, ais: [] };
      if (!cafe.ais.includes(ai)) cafe.ais.push(ai);
      found.set(e.id, cafe);
    }
  }
  return { week: raw.week_start, cafes: [...found.values()] };
}
