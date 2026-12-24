import { checkRegion } from "@/lib/check";
import { regionOf } from "@/lib/regions";

export const maxDuration = 300;

/** GET /api/shops?region=busan: 이 지역 질문에 AI가 말한 카페를 인허가 기록과 대조한다. */
export async function GET(request: Request) {
  const region = regionOf(new URL(request.url).searchParams.get("region") ?? "");
  if (!region) return Response.json({ error: "없는 지역입니다." }, { status: 404 });
  try {
    const check = await checkRegion(region);
    return Response.json(check, { headers: { "Cache-Control": check.waiting ? "no-store" : "public, s-maxage=86400" } });
  } catch (e) {
    console.error(e instanceof Error ? e.message : "대조 실패");
    return Response.json({ error: "지금은 대조할 수 없습니다. 잠시 뒤 다시 시도해 주세요." }, { status: 503 });
  }
}
