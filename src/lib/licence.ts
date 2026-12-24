import "server-only";
import type { Row } from "./judge.ts";

/** 카페는 세 가지 허가로 나뉘어 등록된다. 하나라도 빠뜨리면 영업 중인 곳을 폐업으로 잘못 볼 수 있다. */
const SERVICES = [["rest_cafes_v2/info_v2", "휴게음식점"], ["general_restaurants_v2/info_v2", "일반음식점"]] as const;
/** 제과점영업은 하루 한도가 작지만 전국을 한 번에 찾아 준다. 그래서 폐업 후보를 마지막으로 확인할 때만 부른다. */
const BAKERIES = ["bakeries/info", "제과점영업"] as const;
const ROWS = 100;
type Item = Record<string, string | null>;
interface Body { response?: { header?: { resultCode?: string }; body?: { totalCount?: number | string; items?: { item?: Item | Item[] } | "" } } }

const date = (v: string | null | undefined) => (v ?? "").replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3").slice(0, 10);

export function readRows(json: Body, service: string): { rows: Row[]; total: number } {
  if (!["0", "00"].includes(json.response?.header?.resultCode ?? "")) throw new Error(`인허가 조회 결과 ${json.response?.header?.resultCode ?? "없음"}`);
  const item = (json.response?.body?.items || {}).item ?? [];
  const items = Array.isArray(item) ? item : [item];
  const rows = items.map((x): Row => ({
    name: x.BPLC_NM ?? "", address: x.ROAD_NM_ADDR || x.LOTNO_ADDR || "", service, kind: x.BZSTAT_SE_NM ?? "", council: x.OPN_ATMY_GRP_CD ?? "",
    licensedOn: date(x.LCPMT_YMD), closedOn: date(x.CLSBIZ_YMD),
    open: /영업|정상|휴업/.test(x.SALS_STTS_NM ?? "") && !/폐업|취소|말소/.test(x.SALS_STTS_NM ?? ""),
  }));
  return { rows, total: Number(json.response?.body?.totalCount ?? rows.length) };
}

/** 포털은 같은 키를 두 모양으로 준다. 주소용으로 바뀐 Encoding 키를 넣었으면 원래 모양으로 되돌린다. */
export function readKey(raw = ""): string {
  const key = raw.trim();
  return key.includes("%") ? decodeURIComponent(key) : key;
}

async function ask(path: string, label: string, council: string | null, field: string, value: string) {
  const key = readKey(process.env.DATAGOKR_KEY);
  if (!key) throw new Error("DATAGOKR_KEY가 없습니다.");
  const q = new URLSearchParams({ serviceKey: key, pageNo: "1", numOfRows: String(ROWS), returnType: "json", ...(council && { "cond[OPN_ATMY_GRP_CD::EQ]": council }), [`cond[${field}::LIKE]`]: value });
  let last: unknown;
  // 이 서비스는 연결이 가끔 끊겨 세 번까지 다시 부른다.
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(`https://apis.data.go.kr/1741000/${path}?${q}`, { next: { revalidate: 3 * 86_400 }, signal: AbortSignal.timeout(8_000) });
      if (res.ok) return readRows((await res.json()) as Body, label);
      last = new Error(`인허가 조회 응답 ${res.status} (${label}): ${(await res.text()).replaceAll(key, "").match(/[A-Z_]{12,}/)?.[0] ?? "이유 없음"}`);
      if (res.status === 429 || res.status === 401 || res.status === 403) break;
    } catch (e) { last = e; }
    await new Promise((r) => setTimeout(r, 400 * (i + 1)));
  }
  // 요청 주소에 키가 들어 있어 원래 오류 대신 짧은 설명만 남긴다.
  throw new Error(last instanceof Error && last.message.startsWith("인허가") ? last.message : "인허가 조회에 연결하지 못했습니다.");
}

/** 한꺼번에 너무 많이 부르면 연결이 끊겨 동시에 부르는 수를 묶어 둔다. */
const AT_ONCE = 16;
let running = 0;
const waiting: (() => void)[] = [];
async function inTurn<T>(job: () => Promise<T>): Promise<T> {
  if (running >= AT_ONCE) await new Promise<void>((go) => waiting.push(go));
  else running++;
  try { return await job(); } finally { const next = waiting.shift(); if (next) next(); else running--; }
}

/** 두 허가를 시군구마다 모두 찾는다. 결과가 100건을 넘어 잘리면 판정할 수 없으므로 null을 준다. */
async function find(councils: string[], field: string, value: string): Promise<Row[] | null> {
  const tried = await Promise.allSettled(councils.flatMap((c) => SERVICES.map(([path, label]) => inTurn(() => ask(path, label, c, field, value)))));
  const failed = new Set(tried.filter((t) => t.status === "rejected").map((t) => (t.reason as Error).message));
  if (failed.size) throw new Error([...failed].join(" / "));
  const got = tried.flatMap((t) => (t.status === "fulfilled" ? [t.value] : []));
  return got.some((g) => g.total > g.rows.length) ? null : got.flatMap((g) => g.rows);
}
export const findByName = (name: string, councils: string[]) => find(councils, "BPLC_NM", name);
export const findByAddress = (address: string, councils: string[]) => find(councils, "ROAD_NM_ADDR", address);
/** 오늘 한도를 다 썼으면 "limited"를 준다. 그때는 폐업이라고 하지 않고 다음에 다시 확인한다. */
export async function findBakery(field: "BPLC_NM" | "ROAD_NM_ADDR", value: string): Promise<Row[] | null | "limited"> {
  try {
    const got = await inTurn(() => ask(BAKERIES[0], BAKERIES[1], null, field, value));
    return got.total > got.rows.length ? null : got.rows;
  } catch (e) {
    if (e instanceof Error && e.message.includes("LIMITED_NUMBER")) return "limited";
    throw e;
  }
}
