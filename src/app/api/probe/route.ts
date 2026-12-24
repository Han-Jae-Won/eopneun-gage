import { readKey } from "@/lib/licence";

export const maxDuration = 300;
/** 임시: 시군구 이름과 자치단체 코드의 짝을 제과점 기록에서 모은다. */
export async function GET(request: Request) {
  const key = readKey(process.env.DATAGOKR_KEY), u = new URL(request.url).searchParams;
  const head = u.get("head") ?? "", size = u.get("size") ?? "100";
  const page = async (p: number) => {
    const q = new URLSearchParams({ serviceKey: key, pageNo: String(p), numOfRows: size, returnType: "json", "cond[ROAD_NM_ADDR::LIKE]": head });
    for (let i = 0; i < 4; i++) try {
      const r = await fetch(`https://apis.data.go.kr/1741000/bakeries/info?${q}`, { cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (r.ok) return (await r.json()).response.body as { totalCount: number; items: { item: Record<string, string>[] } };
    } catch { /* 다시 부른다 */ }
    return null;
  };
  const first = await page(1);
  if (!first) return Response.json({ error: "끊김" });
  const got = first.items.item.length, pages = Math.ceil(first.totalCount / Math.max(got, 1));
  const all = [...first.items.item];
  let lost = 0;
  for (let p = 2; p <= Math.min(pages, 60); p += 8) for (const b of await Promise.all(Array.from({ length: Math.min(8, pages - p + 1) }, (_, i) => page(p + i)))) { if (b) all.push(...b.items.item); else lost++; }
  const map: Record<string, Record<string, number>> = {};
  for (const x of all) { const w = x.ROAD_NM_ADDR.split(" "); const n = `${w[0]} ${w[1]}`; (map[n] ??= {})[x.OPN_ATMY_GRP_CD] = (map[n][x.OPN_ATMY_GRP_CD] ?? 0) + 1; }
  return Response.json({ total: first.totalCount, got, pages, lost, map });
}
