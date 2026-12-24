"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { kstDay } from "@/lib/board";
import { meetPath, when, type Meet } from "@/lib/meet";
import { keepMeet, dropMeet, readMeets, serverMeets, subscribeMeets, type Kept } from "@/lib/meets";
import { date } from "@/lib/text";

const primary = "flex min-h-14 w-full items-center justify-center rounded-md bg-ink px-4 font-sign text-2xl text-white active:translate-y-0.5";
const second = "flex min-h-12 items-center justify-center rounded-md border-2 border-ink bg-paper px-3 text-center font-semibold active:translate-y-0.5";
const field = "mt-1 block min-h-12 w-full rounded-md border-2 border-ink bg-paper px-3 text-lg";

export function MeetForm({ q, s, today, first }: { q: string; s: string; today: string; first: string }) {
  const router = useRouter();
  const [d, setD] = useState(first), [t, setT] = useState("14:00");
  return (
    <form className="mt-4" onSubmit={(e) => { e.preventDefault(); router.push(meetPath({ q, s, d, t })); }}>
      <div className="grid grid-cols-2 gap-3">
        <label className="min-w-0 font-semibold">날짜<input type="date" required min={today} value={d} onChange={(e) => setD(e.target.value)} className={field} /></label>
        <label className="min-w-0 font-semibold">시간<input type="time" required value={t} onChange={(e) => setT(e.target.value)} className={field} /></label>
      </div>
      <button type="submit" className={`${primary} mt-3`}>약속장 만들기</button>
    </form>
  );
}

export function MeetTools(m: Kept & { address: string }) {
  const [notice, setNotice] = useState("");
  const kept = useSyncExternalStore(subscribeMeets, readMeets, serverMeets).some((k) => meetPath(k) === meetPath(m));
  async function send() {
    const url = location.origin + meetPath(m), text = `${when(m.d, m.t)}, ${m.name}에서 만나요. 인허가 기록으로 영업 중인 걸 확인했어요.`;
    try {
      if (navigator.share) return await navigator.share({ title: `${m.name}에서 만나요`, text, url });
    } catch (e) { if (e instanceof DOMException && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setNotice("약속 글과 링크를 복사했습니다."); }
    catch { setNotice("복사가 막혀 있습니다. 주소창의 주소를 보내 주세요."); }
  }
  return (
    <div className="mt-4">
      <button type="button" onClick={send} className={primary}>친구에게 약속 보내기</button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <a href={`/api/calendar?${new URLSearchParams({ q: m.q, s: m.s, d: m.d, t: m.t })}`} className={second}>달력에 넣기</a>
        <a href={`https://map.naver.com/p/search/${encodeURIComponent(`${m.name} ${m.address.replace(/\s*[,(].*$/, "")}`)}`} target="_blank" rel="noreferrer" className={second}>지도에서 보기</a>
      </div>
      <button type="button" onClick={() => (kept ? dropMeet(m) : keepMeet({ q: m.q, s: m.s, d: m.d, t: m.t, name: m.name }))} className={`${second} mt-2 w-full`}>{kept ? "내 약속에서 빼기" : "내 약속에 담고 폐업하면 알기"}</button>
      <p role="status" className={notice || kept ? "mt-2 text-center leading-7" : "sr-only"}>{notice || (kept ? "첫 화면을 열 때마다 새 기록으로 다시 확인해 드립니다." : "")}</p>
    </div>
  );
}

type Still = { answer: "open" | "closed" | null; closedOn: string; checkedOn: string };
/** 담아 둔 약속을 첫 화면 맨 위에서 다시 확인한다. */
export function MyMeets() {
  const kept = useSyncExternalStore(subscribeMeets, readMeets, serverMeets);
  // eslint-disable-next-line react-hooks/purity -- 담은 약속은 브라우저에서만 읽혀 서버 화면과 어긋나지 않는다.
  const coming = kept.filter((m) => m.d >= kstDay(Date.now()));
  if (!coming.length) return null;
  return (
    <section className="mb-5 mt-2 bg-paper px-4 py-3">
      <h2 className="font-sign text-xl">내 약속, 아직 있는 가게일까요?</h2>
      <ul>{coming.map((m) => <Mine key={meetPath(m)} m={m} />)}</ul>
    </section>
  );
}
function Mine({ m }: { m: Meet & { name: string } }) {
  const [still, setStill] = useState<Still | "error" | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    fetch(`/api/still?${new URLSearchParams({ q: m.q, s: m.s })}`, { signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Still>) : Promise.reject(new Error())))
      .then(setStill, () => { if (!stop.signal.aborted) setStill("error"); });
    return () => stop.abort();
  }, [m.q, m.s]);
  const line = still === null ? "인허가 기록을 확인하는 중입니다." : still === "error" ? "지금은 확인하지 못했습니다. 잠시 뒤 다시 열어 주세요." : still.answer === "closed" ? `${date(still.closedOn)}에 폐업 신고됐습니다. 다른 곳을 고르세요.` : still.answer === "open" ? `영업 중, ${date(still.checkedOn)}에 받은 기록` : "새 기록에서는 분명하지 않습니다. 전화로 확인해 주세요.";
  const gone = still !== null && still !== "error" && still.answer === "closed";
  return (
    <li className="border-t border-line first:border-t-0">
      <Link href={gone ? `/q/${m.q}` : meetPath(m)} className="block py-2 leading-6"><span className="font-semibold">{when(m.d, m.t)}, {m.name}</span><span className={`block text-sm ${gone ? "font-semibold text-gone" : "text-sub"}`}>{line}</span></Link>
    </li>
  );
}
