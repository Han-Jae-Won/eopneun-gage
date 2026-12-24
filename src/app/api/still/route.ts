import { data, stillOf } from "@/lib/data";
import { readMeet } from "@/lib/meet";

/** GET /api/still?q=busan&s=가게: 담아 둔 가게가 새 기록에서도 영업 중인지 */
export function GET(request: Request) {
  const q = new URL(request.url).searchParams, m = readMeet((k) => q.get(k));
  if (!m) return Response.json({ error: "없는 가게입니다." }, { status: 404 });
  const shop = stillOf(m.q, m.s);
  return Response.json({ answer: shop?.answer ?? null, closedOn: shop?.licence.closedOn ?? "", checkedOn: data.checkedOn }, { headers: { "Cache-Control": "public, max-age=600" } });
}
