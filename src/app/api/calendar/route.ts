import { stillOf } from "@/lib/data";
import { calendar, meetPath, readMeet } from "@/lib/meet";
import { SITE } from "@/lib/text";

/** GET /api/calendar?q&s&d&t: 약속을 달력에 넣는 파일. 세 시간 전에 다시 확인하라고 알린다. */
export function GET(request: Request) {
  const q = new URL(request.url).searchParams, m = readMeet((k) => q.get(k)), shop = m && stillOf(m.q, m.s);
  if (!m?.d || !m.t || !shop) return Response.json({ error: "없는 약속입니다." }, { status: 404 });
  const meet = { q: m.q, s: m.s, d: m.d, t: m.t };
  return new Response(calendar(meet, shop.name, shop.licence.address, SITE + meetPath(meet), Date.now()), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="meet.ics"' } });
}
