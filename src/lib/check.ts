import "server-only";
import { cafesIn, type Said } from "./genrank.ts";
import { closedAt, judge, type Call } from "./judge.ts";
import { findBakery, findByAddress, findByName } from "./licence.ts";
import { searchTerm } from "./names.ts";
import { councilsOf, neighbourCouncils } from "./regions.ts";
import type { Region, RegionCheck, Shop } from "./types.ts";

const AT_ONCE = 8;

async function checkOne(cafe: Said, region: Region, week: string): Promise<Shop | "waiting" | null> {
  const term = searchTerm(cafe.name);
  if (term.length < 2) return null;
  const rows = await findByName(term, councilsOf(region));
  if (!rows) return null;
  const done = (call: Call) => (call.answer === "unknown" ? null : { ...cafe, region: region.slug, answer: call.answer, licence: call.licence });
  const call = judge(cafe.name, region, rows, week);
  const address = closedAt(call);
  if (!address) return done(call);

  // 폐업 후보만 더 확인한다. 같은 시도의 다른 시군구로 옮겼는지, 같은 자리에 이름만 바꿔 다시 냈는지 본다.
  const councils = councilsOf(region).filter((c) => rows.some((r) => r.council === c && r.address.startsWith(address)));
  const [around, neighbours] = await Promise.all([findByName(term, neighbourCouncils(region)), findByAddress(address, councils)]);
  if (!around || !neighbours) return null;
  const second = judge(cafe.name, region, [...rows, ...around], week, neighbours);
  if (second.answer !== "closed") return done(second);

  // 끝으로 빵집으로 등록돼 영업 중인지 본다.
  const [named, there] = await Promise.all([findBakery("BPLC_NM", term), findBakery("ROAD_NM_ADDR", address)]);
  if (named === "limited" || there === "limited") return "waiting";
  if (!named || !there) return null;
  return done(judge(cafe.name, region, [...rows, ...around, ...named], week, [...neighbours, ...there]));
}

/** 한 곳이라도 조회에 실패하면 전체를 실패로 둔다. 반쪽 결과로 비율을 말하지 않기 위해서다. */
export async function checkRegion(region: Region): Promise<RegionCheck> {
  const { week, cafes } = await cafesIn(region.slug);
  const shops: Awaited<ReturnType<typeof checkOne>>[] = [];
  for (let i = 0; i < cafes.length; i += AT_ONCE) shops.push(...await Promise.all(cafes.slice(i, i + AT_ONCE).map((c) => checkOne(c, region, week))));
  return { region: region.slug, week, asked: cafes.length, waiting: shops.filter((s) => s === "waiting").length, shops: shops.filter((s) => s !== null && s !== "waiting") };
}
