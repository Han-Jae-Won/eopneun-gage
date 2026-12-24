import { readKey } from "@/lib/licence";

/** 임시: 새 조회 서비스가 받는 조건 모양을 확인한다. */
export async function GET() {
  const key = readKey(process.env.DATAGOKR_KEY);
  const tries: Record<string, string>[] = [
    {}, { "cond[BPLC_NM::LIKE]": "스타벅스" }, { "cond[BPLC_NM::LIKE]": "%스타벅스%" }, { "cond[bplc_nm::LIKE]": "스타벅스" }, { BPLC_NM: "스타벅스" }, { bplcNm: "스타벅스" }, { "cond[BPLC_NM::EQ]": "스타벅스" },
    { "cond[ROAD_NM_ADDR::LIKE]": "부산광역시" }, { "cond[OPN_ATMY_GRP_CD::EQ]": "3410000" }, { "cond[SALS_STTS_CD::EQ]": "03" },
  ];
  const out = [];
  for (const path of ["rest_cafes_v2/info_v2", "general_restaurants_v2/info_v2"]) for (const t of tries) {
    const q = new URLSearchParams({ serviceKey: key, pageNo: "1", numOfRows: "1", returnType: "json", ...t });
    try {
      const r = await fetch(`https://apis.data.go.kr/1741000/${path}?${q}`, { cache: "no-store", signal: AbortSignal.timeout(9000) });
      out.push([path, Object.entries(t).flat().join("="), r.status, (await r.text()).replaceAll(key, "").slice(0, Object.keys(t).length ? 420 : 1900)]);
    } catch { out.push([path, Object.entries(t).flat().join("="), "끊김"]); }
  }
  return Response.json(out);
}
