import "server-only";
import { cafesIn, type Said } from "./genrank.ts";
import { closedAt, judge } from "./judge.ts";
import { findByAddress, findByName } from "./licence.ts";
import { searchTerm } from "./names.ts";
import type { Region, RegionCheck, Shop } from "./types.ts";

const AT_ONCE = 5;

async function checkOne(cafe: Said, region: Region, week: string): Promise<Shop | null> {
  const term = searchTerm(cafe.name);
  if (term.length < 2) return null;
  const rows = await findByName(term);
  if (!rows) return null;
  let call = judge(cafe.name, region, rows, week);
  const address = closedAt(call);
  if (address) {
    const neighbours = await findByAddress(address);
    if (!neighbours) return null;
    call = judge(cafe.name, region, rows, week, neighbours);
  }
  return call.answer === "unknown" ? null : { ...cafe, region: region.slug, answer: call.answer, licence: call.licence };
}

/** 한 곳이라도 조회에 실패하면 전체를 실패로 둔다. 반쪽 결과로 비율을 말하지 않기 위해서다. */
export async function checkRegion(region: Region): Promise<RegionCheck> {
  const { week, cafes } = await cafesIn(region.slug);
  const shops: (Shop | null)[] = [];
  for (let i = 0; i < cafes.length; i += AT_ONCE) shops.push(...await Promise.all(cafes.slice(i, i + AT_ONCE).map((c) => checkOne(c, region, week))));
  return { region: region.slug, week, asked: cafes.length, shops: shops.filter((s) => s !== null) };
}
