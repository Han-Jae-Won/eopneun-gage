/**
 * 문제로 쓸 가게(src/data/shops.json)를 다시 만든다. 키는 배포된 서버만 가지고 있고, 이 스크립트는 /api/shops의 결과만 모은다.
 *   npm run shops -- https://배포주소 [이어받을 폴더]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { REGIONS } from "../src/lib/regions.ts";
import type { Dataset, RegionCheck } from "../src/lib/types.ts";

const [site, dir = ".shops"] = process.argv.slice(2);
if (!site) throw new Error("배포 주소를 적어 주세요.");
mkdirSync(dir, { recursive: true });
const checks: RegionCheck[] = [];
// 시군구 지역이 호출을 덜 쓰므로 먼저 받는다.
for (const { slug } of [...REGIONS].sort((a, b) => Number(!a.name) - Number(!b.name))) {
  const file = `${dir}/${slug}.json`;
  // 폐업 확인을 못 마친 지역은 다시 받는다.
  if (!existsSync(file) || (JSON.parse(readFileSync(file, "utf8")) as RegionCheck).waiting > 0) {
    const res = await fetch(`${site}/api/shops?region=${slug}`);
    if (!res.ok) { console.log(`${slug}: ${res.status}, 다음에 다시 받습니다.`); continue; }
    writeFileSync(file, await res.text());
  }
  const c = JSON.parse(readFileSync(file, "utf8")) as RegionCheck;
  checks.push(c);
  console.log(`${slug}: ${c.asked}곳 중 영업 ${c.shops.filter((s) => s.answer === "open").length}, 폐업 ${c.shops.filter((s) => s.answer === "closed").length}, 확인 남음 ${c.waiting}`);
}
const week = checks[0]?.week;
if (checks.length !== REGIONS.length || checks.some((c) => c.week !== week || c.waiting > 0)) throw new Error("빠진 지역이나 확인이 남은 가게가 있거나 측정 주가 섞여 있어 저장하지 않았습니다.");
// 시와 그 안의 구에서 같은 가게가 두 번 나올 수 있어 허가 이름과 주소로 하나만 남긴다.
const shops = [...new Map(checks.flatMap((c) => c.shops).map((s) => [`${s.licence.name}|${s.licence.address}`, s])).values()];
const data: Dataset = { week, checkedOn: new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10), asked: checks.reduce((n, c) => n + c.asked, 0), shops };
writeFileSync("src/data/shops.json", `${JSON.stringify(data, null, 1)}\n`);
console.log(`저장: ${shops.length}곳, 폐업 ${shops.filter((s) => s.answer === "closed").length}곳`);
