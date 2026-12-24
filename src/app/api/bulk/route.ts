export const maxDuration = 300;
export const dynamic = "force-dynamic";
const FILES = ["rest_cafes", "general_restaurants", "bakeries"];

/** 임시 확인용: 전체 파일이 열리는지 앞부분만 본다. */
export async function GET() {
  const out = await Promise.all(FILES.map(async (slug) => {
    try {
      const res = await fetch(`https://file.localdata.go.kr/file/${slug}/info`, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
      const reader = res.body!.getReader();
      const { value } = await reader.read();
      await reader.cancel();
      return { slug, status: res.status, headers: Object.fromEntries(res.headers), utf8: new TextDecoder().decode(value?.slice(0, 900)), euckr: new TextDecoder("euc-kr").decode(value?.slice(0, 900)) };
    } catch (e) {
      return { slug, error: String(e), cause: String((e as Error).cause ?? "") };
    }
  }));
  return Response.json(out);
}
