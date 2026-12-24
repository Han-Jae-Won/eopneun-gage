import { cafesIn } from "@/lib/genrank";
import { regionOf } from "@/lib/regions";
import { WEEKS } from "@/lib/weeks";

/** GET /api/named?region=busan&week=2026-12-20: 이 지역 질문에 AI들이 말한 카페 이름과, 그 이름을 말한 AI */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const region = regionOf(query.get("region") ?? "");
  const week = query.get("week") ?? WEEKS[0];
  // 아무 주나 물으면 GenRank 하루 한도가 금세 차서 문제에 쓰는 주만 받는다.
  if (!WEEKS.includes(week)) return Response.json({ error: "문제에 쓰지 않는 주입니다." }, { status: 404 });
  if (!region) return Response.json({ error: "없는 지역입니다." }, { status: 404 });
  try {
    return Response.json({ region: region.slug, ...(await cafesIn(region.slug, week)) }, { headers: { "Cache-Control": "public, s-maxage=86400" } });
  } catch (e) {
    console.error(e instanceof Error ? e.message : "GenRank 조회 실패");
    return Response.json({ error: "지금은 GenRank에 물어볼 수 없습니다. 잠시 뒤 다시 시도해 주세요." }, { status: 503 });
  }
}
