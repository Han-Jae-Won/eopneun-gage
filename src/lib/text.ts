import type { Shop } from "./types.ts";
import { regionOf } from "./regions.ts";

export const NAME = "없는 가게 찾기";
export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
export const date = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${y}년 ${m}월 ${d}일`; };
export const placeOf = (s: Shop) => regionOf(s.region)?.label ?? s.region;
const GENRANK = "https://www.genrank.com/ko-kr";
export const askedLink = (region: string) => `${GENRANK}/q/places-cafes--${region}`;
export const shopLink = (slug: string) => `${GENRANK}/e/${encodeURIComponent(slug)}`;
export const categoryLink = `${GENRANK}/c/places-cafes`;
/** 측정 주는 최근 주부터 적혀 있다. */
export const span = (weeks: string[]) => (weeks.length > 1 ? `${date(weeks[weeks.length - 1])} 주부터 ${date(weeks[0])} 주까지` : `${date(weeks[0])} 주`);
/** 폐업한 날부터 AI가 답한 주까지 */
export function sinceClosed(closedOn: string, week: string): string {
  const d = Math.round((Date.parse(week) - Date.parse(closedOn)) / 86_400_000);
  return d < 60 ? `${d}일` : d < 730 ? `${Math.floor(d / 30.4)}개월` : `${Math.floor(d / 365.25)}년`;
}
