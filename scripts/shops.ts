/**
 * 문제로 쓸 가게(src/data/shops.json)를 다시 만든다. 키는 배포된 서버만 가지고 있고, 이 스크립트는 /api/shops의 결과만 모은다.
 *   npm run shops -- https://배포주소 [이어받을 폴더]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { COLLECTED } from "../src/lib/regions.ts";
import type { Dataset, RegionCheck } from "../src/lib/types.ts";

const [site, dir = ".shops"] = process.argv.slice(2);
if (!site) throw new Error("배포 주소를 적어 주세요.");
mkdirSync(dir, { recursive: true });
const load = (file: string) => (existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as RegionCheck) : null);
const checks: RegionCheck[] = [];
let blocked = false;
// 폐업 확인만 남은 지역부터 받는다. 하루 한도가 차면 멈추고, 다음에 이어서 받는다.
const order = [...COLLECTED].sort((a, b) => Number(!load(`${dir}/${a.slug}.json`)) - Number(!load(`${dir}/${b.slug}.json`)));
for (const { slug } of order) {
  const file = `${dir}/${slug}.json`;
  if (!blocked && (load(file)?.waiting ?? 1) > 0) {
    const res = await fetch(`${site}/api/shops?region=${slug}`);
    if (res.ok) writeFileSync(file, await res.text());
    else { console.log(`${slug}: ${res.status}`); blocked = true; }
  }
  const c = load(file);
  if (!c) continue;
  console.log(`${slug}: ${c.asked}곳 중 영업 ${c.shops.filter((s) => s.answer === "open").length}, 폐업 ${c.shops.filter((s) => s.answer === "closed").length}, 확인 남음 ${c.waiting}`);
  if (c.waiting === 0) checks.push(c);
}
const week = checks[0]?.week;
if (!week || checks.some((c) => c.week !== week)) throw new Error("끝난 지역이 없거나 측정 주가 섞여 있어 저장하지 않았습니다.");
// 이웃한 지역에서 같은 가게가 두 번 나올 수 있어 허가 이름과 주소로 하나만 남긴다.
const shops = [...new Map(checks.flatMap((c) => c.shops).map((s) => [`${s.licence.name}|${s.licence.address}`, s])).values()];
const data: Dataset = { week, checkedOn: new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10), regions: checks.length, asked: checks.reduce((n, c) => n + c.asked, 0), shops };
writeFileSync("src/data/shops.json", `${JSON.stringify(data, null, 1)}\n`);
console.log(`저장: ${COLLECTED.length}개 지역 중 ${checks.length}개, 가게 ${shops.length}곳, 폐업 ${shops.filter((s) => s.answer === "closed").length}곳`);
