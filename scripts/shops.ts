/**
 * 문제로 쓸 가게(src/data/shops.json)를 만든다. AI가 말한 카페(data/named.json)를 인허가 기록(data/licences.json)과 대조한다.
 *   npm run shops
 */
import { readFileSync, writeFileSync } from "node:fs";
import { judge, type Row } from "../src/lib/judge.ts";
import { inSido, regionOf, SIDOS } from "../src/lib/regions.ts";
import type { Dataset, Named, Shop } from "../src/lib/types.ts";

const read = <T>(file: string) => JSON.parse(readFileSync(file, "utf8")) as T;
const named = read<Named[]>("data/named.json");
const { madeOn, rows, neighbours } = read<{ madeOn: string; rows: Row[]; neighbours: Row[] }>("data/licences.json");
const week = named[0].week;
if (named.some((n) => n.week !== week)) throw new Error("측정 주가 섞여 있어 저장하지 않았습니다.");

const bySido = new Map(SIDOS.map((s) => [s, rows.filter((r) => inSido(r.address, s))]));
const asked = new Map<string, Shop | null>();
const reasons: Record<string, number> = {};
for (const { region: slug, cafes } of named) {
  const region = regionOf(slug)!;
  for (const cafe of cafes) {
    const call = judge(cafe.name, region, bySido.get(region.sido)!, week, neighbours);
    if (call.answer === "unknown") { reasons[call.reason] = (reasons[call.reason] ?? 0) + 1; asked.set(`${slug}|${cafe.id}`, null); continue; }
    // 광역시 질문과 구 질문에 같은 가게가 함께 나올 수 있어 허가 이름과 주소로 하나만 남긴다.
    const key = `${call.licence.name}|${call.licence.address}`;
    const before = asked.get(key);
    asked.set(key, { ...cafe, ais: [...new Set([...(before?.ais ?? []), ...cafe.ais])], region: before?.region ?? slug, answer: call.answer, licence: call.licence });
  }
}
const shops = [...asked.values()].filter((s) => s !== null);
const closed = shops.filter((s) => s.answer === "closed");
const data: Dataset = { week, checkedOn: madeOn, regions: named.length, asked: asked.size, shops };
writeFileSync("src/data/shops.json", `${JSON.stringify(data, null, 1)}\n`);
for (const s of closed) console.log([s.region, s.name, s.licence.name, s.licence.kind, s.licence.licensedOn, s.licence.closedOn, s.licence.address, s.ais.join("/")].join(" | "));
console.log("문제로 쓰지 않은 까닭", reasons);
console.log(`저장: ${named.length}개 지역, AI가 말한 카페 ${asked.size}곳, 확인한 가게 ${shops.length}곳, 폐업 ${closed.length}곳`);
