export interface Region { slug: string; sido: string; /** 시군구 이름. 시도 전체면 null */ name: string | null; label: string }

/** 인허가 자료에 적힌 값 그대로 */
export interface Licence { name: string; address: string; licensedOn: string; closedOn: string; service: string; /** 업태. 카페, 커피숍, 한식 등 */ kind: string }

/** AI 답변에 나온 카페 한 곳과 인허가 대조 결과 */
export interface Shop {
  id: string;
  slug: string;
  name: string;
  region: string;
  /** AI가 이 가게를 마지막으로 말한 측정 주 */
  week: string;
  /** 그 주에 이 가게를 말한 AI 이름 */
  ais: string[];
  answer: "open" | "closed";
  licence: Licence;
}

export interface Dataset { /** 측정 주, 최근 주부터 */ weeks: string[]; checkedOn: string; /** AI에 물은 지역 수 */ regions: number; asked: number; /** AI별로 기록을 확인한 가게와 그중 폐업 신고된 가게 수 */ ais: { name: string; checked: number; closed: number }[]; shops: Shop[] }

/** 지역 질문 하나에 AI들이 말한 카페 이름 */
export interface Named { region: string; week: string; cafes: { id: string; slug: string; name: string; ais: string[] }[] }
