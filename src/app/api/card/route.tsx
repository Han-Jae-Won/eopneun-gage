import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { readScore } from "@/lib/board";
import { sidoLabel, SIDOS } from "@/lib/regions";
import { NAME } from "@/lib/text";

let bold: Promise<Buffer> | undefined;

/** 링크 미리보기 그림. c는 점수, r은 시도 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const score = readScore(q.get("c") ?? undefined);
  const r = q.get("r") ?? "";
  const place = SIDOS.includes(r) ? `${sidoLabel(r)} ` : "";
  bold ??= readFile(join(process.cwd(), "assets/fonts/Pretendard-Bold.otf"));
  return new ImageResponse(
    <div style={{ width: 1200, height: 630, display: "flex", flexDirection: "column", background: "#cfe3ec", padding: "44px 60px 0", fontFamily: "P", color: "#1d2225" }}>
      <div style={{ display: "flex", background: "#c4321f", color: "#fffdf6", fontSize: 72, justifyContent: "center", padding: "26px 0", borderRadius: "10px 10px 0 0" }}>{NAME}</div>
      <div style={{ display: "flex", height: 34 }}>{Array.from({ length: 24 }, (_, i) => <div key={i} style={{ width: 45, height: 34, background: i % 2 ? "#fffdf6" : "#c4321f" }} />)}</div>
      <div style={{ display: "flex", flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", background: "repeating-linear-gradient(#a3afb2 0px, #a3afb2 4px, #8f9c9f 4px, #8f9c9f 24px)", borderBottom: "24px solid #3b4146" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "#fffdf6", padding: "30px 56px" }}>
          <div style={{ display: "flex", fontSize: 44 }}>{`AI가 추천한 ${place}카페 10곳,`}</div>
          <div style={{ display: "flex", fontSize: score === null ? 60 : 84, marginTop: 8, color: "#b3261e" }}>{score === null ? "진짜 있는 곳은 몇 곳?" : `나는 ${score}점, 너는?`}</div>
        </div>
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: "P", data: await bold, weight: 700 }], headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
