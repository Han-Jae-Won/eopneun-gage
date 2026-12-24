import { isBranch, plain, variants } from "./names.ts";
import { inRegion } from "./regions.ts";
import type { Licence, Region } from "./types.ts";

export interface Row extends Licence { open: boolean }
export type Call =
  | { answer: "open" | "closed"; licence: Licence }
  | { answer: "unknown"; reason: string };

const unknown = (reason: string): Call => ({ answer: "unknown", reason });
const days = (a: string, b: string) => (Date.parse(a) - Date.parse(b)) / 86_400_000;
const strip = ({ name, address, licensedOn, closedOn, service, kind }: Row): Licence => ({ name, address, licensedOn, closedOn, service, kind });
/** 층과 호수, 괄호 설명을 뗀 건물 주소 */
export const building = (address: string) => address.replace(/\s*[,(].*$/, "").trim();
const shares = (a: string, b: string) => { const x = plain(a), y = plain(b); for (let i = 0; i + 2 <= x.length; i++) if (y.includes(x.slice(i, i + 2))) return true; return false; };

/** 이보다 오래된 폐업은 이름만 같은 다른 가게일 수 있어 정답으로 쓰지 않는다. */
export const CLOSED_SINCE = "2023-01-01";

/** 축제나 장터에 며칠 낸 허가도 폐업으로 남는다. 본점은 영업 중일 수 있어, 이보다 짧게 영업한 기록은 쓰지 않는다. */
const SHORT = 180;

/** 이런 업태로 허가받은 곳은 이름이 같아도 AI가 말한 카페가 아닐 수 있다. */
const NOT_CAFE = /호프|통닭|치킨|주점|정종|소주|한식|분식|중국|일식|횟집|탕류|식육|숯불|뷔페|김밥|냉면|복어|패스트푸드|외국음식|편의점/;

/**
 * AI가 말한 가게를 인허가 기록과 견준다. 영업 중인 가게를 폐업이라 하는 실수를 가장 크게 보고,
 * 조금이라도 다른 가게일 수 있으면 문제로 쓰지 않는다.
 * rows는 이름으로 찾은 같은 시도의 기록, neighbours는 폐업한 주소에 있는 기록이다.
 */
export function judge(name: string, region: Region, rows: Row[], week: string, neighbours: Row[] = []): Call {
  const names = variants(name);
  const same = (r: Row) => variants(r.name).some((v) => names.includes(v));
  const near = (r: Row) => names.some((n) => plain(r.name).includes(n) || (plain(r.name).length >= 3 && n.includes(plain(r.name))));
  const here = rows.filter((r) => inRegion(r.address, region));

  if (Math.max(0, ...names.map((n) => n.length)) < 3) return unknown("이름이 너무 짧음");
  const open = here.filter((r) => r.open && same(r));
  // 한식은 일반음식점의 기본 업태라 영업 중인 카페에도 흔히 적혀 있다.
  if (open.length === 1 && open[0].kind !== "한식" && NOT_CAFE.test(open[0].kind)) return unknown("카페가 아닌 업태로 허가받음");
  if (open.length === 1) return { answer: "open", licence: strip(open[0]) };
  if (open.length > 1) return unknown("같은 이름으로 영업 중인 곳이 여러 곳");
  if (here.some((r) => r.open && near(r))) return unknown("비슷한 이름으로 영업 중인 곳이 있음");

  const closed = here.filter((r) => !r.open && r.closedOn && same(r)).sort((a, b) => b.closedOn.localeCompare(a.closedOn));
  const last = closed[0];
  if (!last) return unknown("인허가 자료에서 같은 이름을 찾지 못함");
  if (NOT_CAFE.test(last.kind)) return unknown("카페가 아닌 업태로 허가받음");
  if (last.closedOn < CLOSED_SINCE) return unknown("폐업한 지 오래돼 다른 가게일 수 있음");
  if (last.closedOn >= week) return unknown("AI가 답한 뒤에 폐업함");
  if (!(days(last.closedOn, last.licensedOn) >= SHORT)) return unknown("행사 동안만 낸 허가일 수 있음");
  if (closed.length > 2) return unknown("같은 이름의 폐업 기록이 여러 건");
  if (isBranch(name)) return unknown("지점 이름이라 확실하지 않음");
  if (rows.some((r) => r.open && same(r))) return unknown("같은 이름이 다른 지역에서 영업 중이라 옮겼을 수 있음");
  const heir = neighbours.find((r) => r.open && building(r.address) === building(last.address)
    && (shares(r.name, last.name) || (days(r.licensedOn, last.closedOn) >= -120 && days(r.licensedOn, last.closedOn) <= 45)));
  if (heir) return unknown("폐업 무렵 같은 자리에 새 허가가 나서 이름만 바뀌었을 수 있음");
  return { answer: "closed", licence: strip(last) };
}
