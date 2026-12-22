import "server-only";
import { readFileSync } from "node:fs";
import stored from "@/data/shops.json";
import { playable } from "./board.ts";
import { regionOf, SIDOS } from "./regions.ts";
import type { Dataset } from "./types.ts";

/** SHOPS_FILE은 화면을 시험할 때만 쓴다. 배포본에는 넣지 않는다. */
const file = process.env.VERCEL ? undefined : process.env.SHOPS_FILE;
export const data: Dataset = file ? (JSON.parse(readFileSync(/* turbopackIgnore: true */ file, "utf8")) as Dataset) : (stored as Dataset);
export const closedCount = data.shops.filter((s) => s.answer === "closed").length;
/** 판을 만들 만큼 폐업이 모인 시도 */
export const poolOf = (sido: string) => data.shops.filter((s) => regionOf(s.region)?.sido === sido);
export const openSidos = SIDOS.filter((s) => playable(poolOf(s)));
