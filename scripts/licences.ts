/**
 * 행정안전부 인허가 전국 파일 3개에서 대조에 필요한 기록만 골라 data/licences.json에 적는다.
 * 파일은 브라우저로 받는다: https://www.data.go.kr/data/{15006730,15045016,15044973}/fileData.do
 *   node scripts/licences.ts 받은파일이있는폴더
 */
import { createReadStream, openSync, readdirSync, readFileSync, readSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { building, CLOSED_SINCE, type Row } from "../src/lib/judge.ts";
import { plain, squash, variants } from "../src/lib/names.ts";
import { inSido, regionOf, SIDOS } from "../src/lib/regions.ts";
import type { Named } from "../src/lib/types.ts";

const dir = process.argv[2];
if (!dir) throw new Error("인허가 파일이 있는 폴더를 적어 주세요.");
const SERVICES = ["휴게음식점", "일반음식점", "제과점영업"];
const files = SERVICES.map((service) => {
  const found = readdirSync(dir).filter((f) => f.endsWith(".csv") && f.normalize("NFC").replace(/\s/g, "").includes(service.replace("영업", "")));
  if (found.length !== 1) throw new Error(`${service} CSV가 ${found.length}개입니다. 폴더에 있는 파일: ${readdirSync(dir).join(", ")}`);
  return { service, path: join(dir, found[0]) };
});

/** 따옴표 안의 쉼표와 줄바꿈을 지키며 한 줄씩 읽는다. */
async function* records(path: string): AsyncGenerator<string[]> {
  const head = Buffer.alloc(65_536);
  const size = readSync(openSync(path, "r"), head);
  let encoding = "utf-8";
  try { new TextDecoder("utf-8", { fatal: true }).decode(head.subarray(0, size), { stream: true }); } catch { encoding = "euc-kr"; }
  const decoder = new TextDecoder(encoding);
  let field = "", row: string[] = [], quoted = false, closing = false;
  for await (const chunk of createReadStream(path, { highWaterMark: 1 << 20 })) {
    for (const c of decoder.decode(chunk as Buffer, { stream: true })) {
      if (closing) {
        closing = false;
        if (c === '"') { field += c; continue; }
        quoted = false;
      }
      if (quoted) { if (c === '"') closing = true; else field += c; }
      else if (c === '"' && field === "") quoted = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field.replace(/\r$/, "")); yield row; row = []; field = ""; }
      else field += c;
    }
  }
  if (field || row.length) { row.push(field); yield row; }
}

const COLUMNS = { name: ["사업장명"], road: ["도로명주소", "도로명전체주소"], lot: ["지번주소", "소재지전체주소"], state: ["영업상태명"], closed: ["폐업일자"], licensed: ["인허가일자"], kind: ["업태구분명"], council: ["개방자치단체코드"] };
type Raw = Record<keyof typeof COLUMNS, string>;
const date = (v: string) => v.trim().replace(/^(\d{4})(\d{2})(\d{2})/, "$1-$2-$3").slice(0, 10);
const toRow = (r: Raw, service: string, address = r.road || r.lot): Row => ({
  name: r.name, address, service, kind: r.kind, council: r.council, licensedOn: date(r.licensed), closedOn: date(r.closed),
  open: /영업|정상|휴업/.test(r.state) && !/폐업|취소|말소|삭제|전출/.test(r.state),
});
async function each(visit: (raw: Raw, service: string) => void) {
  for (const { service, path } of files) {
    let at: Record<string, number> | null = null, count = 0, broken = 0, width = 0;
    const states: Record<string, number> = {};
    for await (const cells of records(path)) {
      if (!at) {
        const heads = cells.map((c) => c.replace(/^\uFEFF/, "").trim());
        width = heads.length;
        at = Object.fromEntries(Object.entries(COLUMNS).map(([k, names]) => [k, heads.findIndex((h) => names.includes(h))]));
        const missing = Object.keys(at).filter((k) => at![k] < 0);
        if (missing.length) throw new Error(`${service} 파일에 없는 열: ${missing.join(", ")}. 실제 열: ${heads.join(" | ")}`);
        continue;
      }
      if (cells.length !== width) { broken++; continue; }
      const raw = Object.fromEntries(Object.entries(at).map(([k, i]) => [k, cells[i].trim()])) as Raw;
      count++; states[raw.state] = (states[raw.state] ?? 0) + 1;
      visit(raw, service);
    }
    console.log(`${service}: ${count}건, 칸 수가 다른 줄 ${broken}건, 상태 ${JSON.stringify(states)}`);
    // 버린 줄이 많으면 영업 중인 가게를 놓칠 수 있다.
    if (broken > count / 10_000) throw new Error(`${service} 파일을 제대로 읽지 못했습니다.`);
  }
}

// 이름을 시도별로 묶는다. 이름이 겹치거나 서로 들어 있는 기록만 남긴다.
const named = JSON.parse(readFileSync("data/named.json", "utf8")) as Named[];
const wanted = new Map(SIDOS.map((s) => [s, { whole: new Set<string>(), parts: new Set<string>(), same: new Set<string>() }]));
for (const { region, cafes } of named) {
  const w = wanted.get(regionOf(region)!.sido)!;
  for (const v of cafes.map((c) => variants(c.name)).filter((vs) => vs.some((v) => v.length >= 3)).flat()) {
    w.whole.add(v); w.same.add(v);
    for (let i = 0; i < v.length; i++) for (let j = i + 3; j <= v.length; j++) w.parts.add(v.slice(i, j));
  }
}
const relevant = (name: string, w: { whole: Set<string>; parts: Set<string> }) => {
  if (w.parts.has(plain(name))) return true;
  const full = squash(name);
  for (const p of new Set([plain(name), full])) for (let i = 0; i < p.length; i++) for (let j = i + 2; j <= p.length; j++) if (w.whole.has(p.slice(i, j))) return true;
  return false;
};

const rows: Row[] = [];
const addresses = new Set<string>();
await each((raw, service) => {
  const row = toRow(raw, service);
  const sidos = SIDOS.filter((s) => inSido(row.address, s) && relevant(raw.name, wanted.get(s)!));
  if (!sidos.length) return;
  rows.push(row);
  if (!row.open && row.closedOn >= CLOSED_SINCE && variants(raw.name).some((v) => sidos.some((s) => wanted.get(s)!.same.has(v)))) addresses.add(building(row.address));
});
// 폐업한 자리에 새로 난 허가를 찾으려고 한 번 더 읽는다.
const neighbours: Row[] = [];
await each((raw, service) => {
  for (const address of new Set([raw.road, raw.lot])) if (address && addresses.has(building(address))) neighbours.push(toRow(raw, service, address));
});
const line = (r: Row) => JSON.stringify(r);
const madeOn = new Date(Math.min(...files.map((f) => statSync(f.path).mtimeMs)) + 9 * 3_600_000).toISOString().slice(0, 10);
writeFileSync("data/licences.json", `{"madeOn":"${madeOn}","rows":[\n${rows.map(line).join(",\n")}\n],"neighbours":[\n${neighbours.map(line).join(",\n")}\n]}\n`);
console.log(`저장: 이름이 비슷한 기록 ${rows.length}건, 폐업한 자리의 기록 ${neighbours.length}건`);
