import list from "../data/regions.json" with { type: "json" };
import councils from "../data/councils.json" with { type: "json" };
import type { Region } from "./types.ts";

export const REGIONS = list as Region[];
export const regionOf = (slug: string) => REGIONS.find((r) => r.slug === slug);

/** 인허가 주소가 쓰는 시도 이름. 행정구역 이름이 바뀐 곳은 옛 이름도 함께 둔다. */
const SIDO: Record<string, { short: string; heads: string[]; districts?: string[] }> = {
  seoul: { short: "서울", heads: ["서울특별시"] },
  busan: { short: "부산", heads: ["부산광역시"] },
  daegu: { short: "대구", heads: ["대구광역시"] },
  incheon: { short: "인천", heads: ["인천광역시"] },
  // 전남과 합친 뒤의 주소에는 옛 전남 시군도 섞여 있어 광주 다섯 구만 본다.
  gwangju: { short: "광주", heads: ["광주광역시", "전남광주통합특별시"], districts: ["동구", "서구", "남구", "북구", "광산구"] },
  daejeon: { short: "대전", heads: ["대전광역시"] },
  ulsan: { short: "울산", heads: ["울산광역시"] },
  sejong: { short: "세종", heads: ["세종특별자치시"] },
  gyeonggi: { short: "경기", heads: ["경기도"] },
  gangwon: { short: "강원", heads: ["강원특별자치도", "강원도"] },
  chungbuk: { short: "충북", heads: ["충청북도"] },
  chungnam: { short: "충남", heads: ["충청남도"] },
  jeonbuk: { short: "전북", heads: ["전북특별자치도", "전라북도"] },
  jeonnam: { short: "전남", heads: ["전라남도", "전남광주통합특별시"] },
  gyeongbuk: { short: "경북", heads: ["경상북도"] },
  gyeongnam: { short: "경남", heads: ["경상남도"] },
  jeju: { short: "제주", heads: ["제주특별자치도"] },
};

export const SIDOS = Object.keys(SIDO);
export const sidoLabel = (sido: string) => SIDO[sido]?.short ?? sido;

/** 주소가 이 지역 안인가. 시군구는 시도 바로 뒤 낱말이 똑같을 때만 맞다고 본다. */
export function inRegion(address: string, region: Region): boolean {
  const words = address.trim().split(/\s+/);
  const rule = SIDO[region.sido];
  if (!rule?.heads.includes(words[0])) return false;
  if (region.name) return region.name.split(" ").every((w, i) => words[i + 1] === w);
  return !rule.districts || rule.districts.includes(words[1]);
}

/** 주소가 이 시도 안인가 */
export const inSido = (address: string, sido: string) => SIDO[sido].heads.includes(address.trim().split(/\s+/)[0]);

/** 인허가 자료의 자치단체 코드. 새 조회 서비스는 시군구 코드 없이는 결과를 주지 않는다. */
const CODES = councils as Record<string, Record<string, string>>;
export function councilsOf(region: Region): string[] {
  const all = CODES[region.sido];
  return region.name ? [all[region.name.split(" ")[0]]] : Object.values(all);
}
export const neighbourCouncils = (region: Region) => { const own = councilsOf(region); return Object.values(CODES[region.sido]).filter((c) => !own.includes(c)); };
/** 문제를 모으는 지역. 광역시 전체 질문은 구마다 따로 조회해야 해서 하루 한도를 많이 써, 구 단위 질문으로 대신한다. */
export const COLLECTED = REGIONS.filter((r) => councilsOf(r).length <= 2);
