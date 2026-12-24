import "server-only";
import { readFileSync } from "node:fs";
import stored from "@/data/shops.json";
import { playable } from "./board.ts";
import { BLOCKS, regionOf, sidoLabel, SIDOS } from "./regions.ts";
import type { Dataset, Shop } from "./types.ts";

/** SHOPS_FILE은 화면을 시험할 때만 쓴다. 배포본에는 넣지 않는다. */
const file = process.env.VERCEL ? undefined : process.env.SHOPS_FILE;
export const data: Dataset = file ? (JSON.parse(readFileSync(/* turbopackIgnore: true */ file, "utf8")) as Dataset) : (stored as Dataset);
export const closedCount = data.shops.filter((s) => s.answer === "closed").length;
export const poolOf = (...sidos: string[]) => data.shops.filter((s) => sidos.includes(regionOf(s.region)?.sido ?? ""));
/** 기록을 확인한 카페가 있는 시도. 모두 자기 페이지를 가진다. */
export const openSidos = playable(data.shops) ? SIDOS.filter((s) => poolOf(s).length > 0) : [];

/** 이 페이지에서 할 판. 그 시도만으로 모자라면 이웃까지, 그래도 모자라면 전국에서 뽑는다. */
export function playOf(sido: string | null): { place: string; seed: string; shops: Shop[] } {
  if (sido) {
    if (playable(poolOf(sido))) return { place: sidoLabel(sido), seed: sido, shops: poolOf(sido) };
    const block = BLOCKS.find((b) => b.sidos.includes(sido));
    if (block && playable(poolOf(...block.sidos))) return { place: block.label, seed: block.label, shops: poolOf(...block.sidos) };
  }
  return { place: "", seed: "all", shops: data.shops };
}
