/**
 * AI가 말한 카페 이름을 지역마다 모아 data/named.json에 적는다. GenRank 키는 배포된 서버만 가지고 있어 /api/named에 묻는다.
 *   node scripts/named.ts https://배포주소
 */
import { writeFileSync } from "node:fs";
import { WEEKS } from "../src/lib/weeks.ts";
import { REGIONS } from "../src/lib/regions.ts";
import type { Named } from "../src/lib/types.ts";

const site = process.argv[2];
if (!site) throw new Error("배포 주소를 적어 주세요.");
const all: Named[] = [];
for (const week of WEEKS) for (const { slug } of REGIONS) {
  const res = await fetch(`${site}/api/named?region=${slug}&week=${week}`);
  if (!res.ok) throw new Error(`${week} ${slug}: ${res.status}. 저장하지 않았습니다.`);
  all.push((await res.json()) as Named);
  // GenRank는 1분에 30번까지 답한다.
  await new Promise((r) => setTimeout(r, 2_200));
}
writeFileSync("data/named.json", `[\n${all.map((n) => JSON.stringify(n)).join(",\n")}\n]\n`);
console.log(`저장: 지역 질문 ${all.length}개, 카페 ${all.reduce((n, x) => n + x.cafes.length, 0)}곳`);
