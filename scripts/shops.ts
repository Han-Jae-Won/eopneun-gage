/**
 * 문제로 쓸 가게(src/data/shops.json)를 만든다. AI가 말한 카페(data/named.json)를 인허가 기록(data/licences.json)과 대조한다.
 *   npm run shops
 */
import { readFileSync, writeFileSync } from "node:fs";
import { WEEKS } from "../src/lib/weeks.ts";
import { judge, type Row } from "../src/lib/judge.ts";
import { inSido, REGIONS, regionOf, SIDOS } from "../src/lib/regions.ts";
import type { Dataset, Named, Shop } from "../src/lib/types.ts";

const read = <T>(file: string) => JSON.parse(readFileSync(file, "utf8")) as T;
const named = read<Named[]>("data/named.json");
const { madeOn, rows, neighbours } = read<{ madeOn: string; rows: Row[]; neighbours: Row[] }>("data/licences.json");
if (named.length !== WEEKS.length * REGIONS.length || named.some((n) => !WEEKS.includes(n.week))) throw new Error("빠진 지역이나 다른 주가 있어 저장하지 않았습니다. scripts/named.ts를 먼저 돌려 주세요.");
// 최근 주부터 본다. 같은 가게는 AI가 마지막으로 말한 주의 답만 남긴다.
named.sort((a, b) => b.week.localeCompare(a.week));

const bySido = new Map(SIDOS.map((s) => [s, rows.filter((r) => inSido(r.address, s))]));
const asked = new Map<string, Shop | null>();
const seen = new Set<string>();
const reasons: Record<string, number> = {};
/** AI마다 측정 주 내내 말한 가게. 어느 주의 답이든 모두 센다. */
const said = new Map<string, Set<string>>();
for (const { region: slug, cafes } of named) for (const { id, ais } of cafes) for (const ai of ais) said.set(ai, (said.get(ai) ?? new Set()).add(`${slug}|${id}`));
const licenceOf = new Map<string, string>();
for (const { region: slug, week, cafes } of named) {
  const region = regionOf(slug)!;
  for (const cafe of cafes) {
    if (seen.has(`${slug}|${cafe.id}`)) continue;
    seen.add(`${slug}|${cafe.id}`);
    const call = judge(cafe.name, region, bySido.get(region.sido)!, week, neighbours);
    if (call.answer === "unknown") { reasons[call.reason] = (reasons[call.reason] ?? 0) + 1; asked.set(`${slug}|${cafe.id}`, null); continue; }
    // 광역시 질문과 구 질문에 같은 가게가 함께 나올 수 있어 허가 이름과 주소로 하나만 남긴다.
    const key = `${call.licence.name}|${call.licence.address}`;
    const before = asked.get(key);
    licenceOf.set(`${slug}|${cafe.id}`, key);
    if (before && before.week > week) continue;
    asked.set(key, before ? { ...before, ais: [...new Set([...before.ais, ...cafe.ais])] } : { ...cafe, region: slug, week, answer: call.answer, licence: call.licence });
  }
}
const shops = [...asked.values()].filter((s) => s !== null);
const closed = shops.filter((s) => s.answer === "closed");
const ais = [...said].map(([name, cafes]) => {
  const keys = new Set([...cafes].flatMap((c) => licenceOf.get(c) ?? []));
  return { name, checked: keys.size, closed: [...keys].filter((k) => asked.get(k)?.answer === "closed").length };
}).sort((a, b) => b.closed / b.checked - a.closed / a.checked || b.checked - a.checked);
const data: Dataset = { weeks: WEEKS, checkedOn: madeOn, regions: REGIONS.length, asked: asked.size, ais, shops };
writeFileSync("src/data/shops.json", `${JSON.stringify(data, null, 1)}\n`);
// 지역 질문의 답을 그때그때 읽어 판정을 붙일 때 쓴다. 값은 shops의 순서다.
const place = new Map(shops.map((s, i) => [`${s.licence.name}|${s.licence.address}`, i]));
writeFileSync("src/data/known.json", `${JSON.stringify(Object.fromEntries([...licenceOf].map(([id, key]) => [id, place.get(key)])))}\n`);
for (const s of closed) console.log([s.region, s.week, s.name, s.licence.name, s.licence.kind, s.licence.licensedOn, s.licence.closedOn, s.licence.address, s.ais.join("/")].join(" | "));
console.table(ais);
console.log("문제로 쓰지 않은 까닭", reasons);
console.log(`저장: ${WEEKS.length}주, ${REGIONS.length}개 지역, AI가 말한 카페 ${asked.size}곳, 확인한 가게 ${shops.length}곳, 폐업 ${closed.length}곳`);
