import "server-only";
import { readFileSync } from "node:fs";
import stored from "@/data/shops.json";
import knownJson from "@/data/known.json";
import { playable } from "./board.ts";
import { BLOCKS, regionOf, sidoLabel, SIDOS } from "./regions.ts";
import type { Dataset, Shop } from "./types.ts";

/** SHOPS_FILE은 화면을 시험할 때만 쓴다. 배포본에는 넣지 않는다. */
const file = process.env.VERCEL ? undefined : process.env.SHOPS_FILE;
export const data: Dataset = file ? (JSON.parse(readFileSync(/* turbopackIgnore: true */ file, "utf8")) as Dataset) : (stored as Dataset);
export const closedCount = data.shops.filter((s) => s.answer === "closed").length;
/** 첫 화면에 답까지 보여 주는 폐업 사례. 여러 AI가 함께 말한 곳부터 고르고, 게임 문제에서는 뺀다. */
const sinceDays = (s: Shop) => Date.parse(s.week) - Date.parse(s.licence.closedOn);
export const shown = data.shops.filter((s) => s.answer === "closed" && s.ais.length > 1).sort((a, b) => b.ais.length - a.ais.length || sinceDays(b) - sinceDays(a)).slice(0, 4);
const quiz = data.shops.filter((s) => !shown.includes(s));

/** 지역 질문의 답에 나온 가게를 대조 결과에서 찾는다. 기록이 분명하지 않거나 새로 나온 이름이면 없다. */
const known = knownJson as Record<string, number>;
export const stillOf = (region: string, id: string): Shop | undefined => (Object.hasOwn(known, `${region}|${id}`) ? data.shops[known[`${region}|${id}`]] : undefined);

export const poolOf = (...sidos: string[]) => data.shops.filter((s) => sidos.includes(regionOf(s.region)?.sido ?? ""));
/** 기록을 확인한 카페가 있는 시도. 모두 자기 페이지를 가진다. */
export const openSidos = playable(data.shops) ? SIDOS.filter((s) => poolOf(s).length > 0) : [];

/** 이 페이지에서 할 판. 그 시도만으로 모자라면 이웃까지, 그래도 모자라면 전국에서 뽑는다. */
export function playOf(sido: string | null): { place: string; seed: string; shops: Shop[] } {
  if (sido) {
    const own = poolOf(sido).filter((s) => quiz.includes(s));
    if (playable(own)) return { place: sidoLabel(sido), seed: sido, shops: own };
    const block = BLOCKS.find((b) => b.sidos.includes(sido));
    const near = block ? poolOf(...block.sidos).filter((s) => quiz.includes(s)) : [];
    if (block && playable(near)) return { place: block.label, seed: block.label, shops: near };
  }
  return { place: "", seed: "all", shops: quiz };
}
