export interface Region { slug: string; sido: string; /** 시군구 이름. 시도 전체면 null */ name: string | null; label: string }

/** 인허가 자료에 적힌 값 그대로 */
export interface Licence { name: string; address: string; licensedOn: string; closedOn: string; service: string; /** 업태. 카페, 커피숍, 한식 등 */ kind: string }

/** AI 답변에 나온 카페 한 곳과 인허가 대조 결과 */
export interface Shop {
  id: string;
  slug: string;
  name: string;
  region: string;
  /** 이번 측정 주에 이 가게를 말한 AI 이름 */
  ais: string[];
  answer: "open" | "closed";
  licence: Licence;
}

/** 지역 하나를 대조한 결과. asked는 AI가 말한 이름 수, 나머지는 판정을 보류한 곳이다. */
export interface RegionCheck { region: string; week: string; asked: number; shops: Shop[] }

export interface Dataset { week: string; checkedOn: string; asked: number; shops: Shop[] }
