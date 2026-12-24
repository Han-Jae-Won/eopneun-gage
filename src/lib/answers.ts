import "server-only";
import { data, stillOf } from "./data.ts";
import { cafesIn, type Said } from "./genrank.ts";
import type { Region, Shop } from "./types.ts";

export interface Answered { said: Said; shop: Shop | undefined }
/** fresh는 이번에 읽은 가장 새 주, stored는 응답이 없어 저장해 둔 자료로 대신한 것이다. */
export type Answers = { from: "fresh" | "stored"; week: string; cafes: Answered[] };

/** 지역 질문에 AI들이 말한 카페를 GenRank에서 읽고, 가게마다 대조 결과를 붙인다. 새 측정 주가 나오면 하루 안에 바뀐다. */
export async function answersIn(region: Region): Promise<Answers> {
  try {
    const { week, cafes } = await cafesIn(region.slug);
    return { from: "fresh", week, cafes: cafes.map((said) => ({ said, shop: stillOf(region.slug, said.id) })).sort(order) };
  } catch (e) {
    console.error(e instanceof Error ? e.message : "GenRank 조회 실패");
    const week = data.weeks[0];
    return { from: "stored", week, cafes: data.shops.filter((s) => s.region === region.slug && s.week === week).map((shop) => ({ said: shop, shop })).sort(order) };
  }
}
const order = (a: Answered, b: Answered) => b.said.ais.length - a.said.ais.length || a.said.name.localeCompare(b.said.name, "ko");
