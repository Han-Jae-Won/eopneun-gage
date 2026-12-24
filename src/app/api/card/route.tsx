import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { boardDay, readMarks, readScore } from "@/lib/board";
import { playOf, stillOf } from "@/lib/data";
import { readMeet, when as whenOf } from "@/lib/meet";
import { regionOf, SIDOS } from "@/lib/regions";
import { date, NAME, SITE } from "@/lib/text";

let bold: Promise<Buffer> | undefined;
const RED = "#c4321f", PAPER = "#fffdf6", INK = "#1d2225";
const SHUTTER = "repeating-linear-gradient(#a3afb2 0px, #a3afb2 4px, #8f9c9f 4px, #8f9c9f 24px)";

function Awning({ width, stripes, height }: { width: number; stripes: number; height: number }) {
  return <div style={{ display: "flex", height }}>{Array.from({ length: stripes }, (_, i) => <div key={i} style={{ width: width / stripes, height, background: i % 2 ? PAPER : RED }} />)}</div>;
}

/** 공유 그림. c는 점수, n은 판 번호, r은 시도. m(맞힘 1, 틀림 0)이 있으면 직접 보내는 세로 결과 그림을 그린다. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const marks = readMarks(q.get("m"));
  const score = marks ? marks.filter(Boolean).length : readScore(q.get("c") ?? undefined);
  const r = q.get("r") ?? "";
  const place = SIDOS.includes(r) ? `${playOf(r).place} `.trimStart() : "";
  const n = /^[1-9]\d{0,3}$/.test(q.get("n") ?? "") ? Number(q.get("n")) : null;
  const day = n && boardDay(n, Date.now());
  const when = n === null ? "" : `${day ? `${date(day)}, ` : ""}${n}번째 판`;
  bold ??= readFile(join(process.cwd(), "assets/fonts/Pretendard-Bold.otf"));
  const options = { fonts: [{ name: "P", data: await bold, weight: 700 as const }], headers: { "Cache-Control": "public, max-age=86400" } };

  // 동네 페이지와 약속장의 그림
  const town = regionOf(q.get("q") ?? ""), meet = readMeet((k) => q.get(k)), shop = meet && stillOf(meet.q, meet.s);
  const lines = shop && meet?.d && meet.t ? ["인허가 기록으로 영업 중 확인", `${whenOf(meet.d, meet.t)},`, shop.name.length > 14 ? `${shop.name.slice(0, 13)}…` : shop.name]
    : town ? ["", `AI가 추천한 ${town.label} 카페,`, "지금 영업하는 곳만"]
    : [when && score !== null ? when : "", `AI가 추천한 ${place}카페 10곳,`, score === null ? "진짜 있는 곳은 몇 곳?" : `나는 ${score}점, 너는?`];

  if (marks) return new ImageResponse(
    <div style={{ width: 1080, height: 1350, display: "flex", flexDirection: "column", background: "#cfe3ec", padding: "70px 70px 0", fontFamily: "P", color: INK }}>
      <div style={{ display: "flex", background: RED, color: PAPER, fontSize: 84, justifyContent: "center", padding: "36px 0", borderRadius: "14px 14px 0 0" }}>{NAME}</div>
      <Awning width={940} stripes={20} height={44} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: PAPER, flex: 1, paddingTop: 20 }}>
        <div style={{ display: "flex", fontSize: 38, color: "#4d585c" }}>{when}</div>
        <div style={{ display: "flex", fontSize: 230, lineHeight: 1.15 }}>{`${score}점`}</div>
        <div style={{ display: "flex", fontSize: 44 }}>{`AI가 추천한 ${place}카페 10곳`}</div>
        <div style={{ display: "flex", flexWrap: "wrap", width: 800, marginTop: 44 }}>
          {marks.map((ok, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", width: 144, margin: "0 8px 24px" }}>
              <div style={{ height: 26, background: ok ? "#0f6b4a" : RED, borderRadius: "6px 6px 0 0" }} />
              <div style={{ display: "flex", height: 104, alignItems: "center", justifyContent: "center", fontSize: 34, color: ok ? INK : PAPER, background: ok ? "#ffe6ae" : "#6f7b7e" }}>{ok ? "맞힘" : "틀림"}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: 130, margin: "0 -70px", background: "#3b4146", color: PAPER, fontSize: 40 }}>{`너는 몇 점? ${new URL(SITE).host}`}</div>
    </div>,
    { width: 1080, height: 1350, ...options },
  );
  return new ImageResponse(
    <div style={{ width: 1200, height: 630, display: "flex", flexDirection: "column", background: "#cfe3ec", padding: "44px 60px 0", fontFamily: "P", color: INK }}>
      <div style={{ display: "flex", background: RED, color: PAPER, fontSize: 72, justifyContent: "center", padding: "26px 0", borderRadius: "10px 10px 0 0" }}>{NAME}</div>
      <Awning width={1080} stripes={24} height={34} />
      <div style={{ display: "flex", flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", background: shop || town ? "#ffe6ae" : SHUTTER, borderBottom: "24px solid #3b4146" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", background: PAPER, padding: "26px 56px" }}>
          {lines[0] && <div style={{ display: "flex", fontSize: 32, color: "#4d585c", marginBottom: 6 }}>{lines[0]}</div>}
          <div style={{ display: "flex", fontSize: 44 }}>{lines[1]}</div>
          <div style={{ display: "flex", fontSize: score === null ? 60 : 84, marginTop: 8, color: shop || town ? "#0c6a4b" : "#b3261e" }}>{lines[2]}</div>
        </div>
      </div>
    </div>,
    { width: 1200, height: 630, ...options },
  );
}
