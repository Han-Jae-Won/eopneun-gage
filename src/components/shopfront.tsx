import type { Pick } from "@/lib/board";
import { date } from "@/lib/text";

const SIGNS = [["#c4321f", "#fffdf6"], ["#1e4f9c", "#fffdf6"], ["#0c6a4b", "#fffdf6"], ["#f2b705", "#1d2225"], ["#5a3522", "#fffdf6"]];

/** 간판을 단 가게 앞. 폐업이면 셔터가 내려오고 안내문이 붙는다. */
export function Shopfront({ name, tone = 0, shown, closedOn }: { name: string; tone?: number; shown?: Pick | null; closedOn?: string }) {
  const [back, front] = SIGNS[tone % SIGNS.length];
  const size = name.length > 16 ? "text-2xl" : name.length > 9 ? "text-3xl" : "text-[2.6rem]";
  return (
    <div className="border-b-8 border-road">
      <div className="flex min-h-24 items-center justify-center rounded-t-md px-4 py-3" style={{ background: back, color: front }}>
        <h2 className={`text-center font-sign leading-tight ${size}`}>{name}</h2>
      </div>
      <div className="awning -mx-1 h-6" style={{ "--stripe": back } as React.CSSProperties} aria-hidden />
      <div className="relative h-40 overflow-hidden bg-[#5b4a3c]" aria-hidden>
        <div className="absolute inset-y-3 left-3 right-[38%] border-4 border-[#3c3027] bg-[#ffe7ad]">
          <span className="absolute bottom-0 left-3 h-9 w-10 rounded-t bg-[#8a6a4c]" />
          <span className="absolute bottom-0 right-4 h-14 w-7 rounded-t-full bg-[#4f7a56]" />
          <span className="absolute left-1/2 top-0 h-6 w-0.5 bg-[#3c3027]" /><span className="absolute left-1/2 top-6 h-4 w-7 -translate-x-1/2 rounded-t-full bg-lamp" />
        </div>
        <div className="absolute bottom-0 right-3 top-3 w-[31%] border-4 border-b-0 border-[#3c3027] bg-[#f3dca6]"><span className="absolute left-1.5 top-1/2 h-8 w-1.5 rounded bg-[#3c3027]" /></div>
        {shown === "open" && <span className="absolute right-[7%] top-8 origin-top animate-swing rounded bg-here px-2 py-1 font-sign text-lg text-white">영업 중</span>}
        {shown === "closed" && (
          <div className="slats absolute inset-0 animate-shut">
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"><p className="w-52 animate-pin bg-paper px-3 py-3 text-center shadow-[0_2px_0_#0003]"><span className="block font-sign text-3xl leading-none text-gone">폐업 신고</span><span className="mt-1.5 block font-semibold">{closedOn && date(closedOn)}</span></p></div>
          </div>
        )}
      </div>
    </div>
  );
}
