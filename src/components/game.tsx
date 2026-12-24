"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { grade, SECONDS, type Pick } from "@/lib/board";
import { meetPath } from "@/lib/meet";
import { read, save, serverPast, subscribe } from "@/lib/past";
import { askedLink, date, NAME, placeOf, shopLink, sinceClosed } from "@/lib/text";
import type { Shop } from "@/lib/types";
import { Shopfront } from "./shopfront";

export interface GameProps {
  shops: Shop[]; no: number;
  /** 페이지의 시도. 전국이면 null */
  sido: string | null;
  /** 판 이름과 주소. 전국 판은 "", 시도 판은 "/r/busan" */
  place: string; path: string;
  challenge: number | null;
  total: { checked: number; closed: number };
}
type Phase = "ready" | "ask" | "answer" | "done";
const primary = "min-h-14 w-full rounded-md bg-ink px-4 font-sign text-2xl text-white active:translate-y-0.5";
const second = "flex min-h-12 items-center justify-center rounded-md border-2 border-ink bg-paper px-3 text-center font-semibold active:translate-y-0.5";

export function Game(p: GameProps) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [picks, setPicks] = useState<(Pick | null)[]>([]);
  const [left, setLeft] = useState(SECONDS * 1000);
  const top = useRef<HTMLDivElement>(null);
  const past = useSyncExternalStore(subscribe, read, serverPast);
  const key = `${p.path || "all"}:${p.no}`;
  const at = phase === "answer" ? picks.length - 1 : picks.length;
  const shop = p.shops[Math.min(at, p.shops.length - 1)];

  function finish(all: (Pick | null)[]) {
    setPhase("done");
    save(key, grade(p.shops, all).right);
  }
  // 정답을 읽는 동안에는 시계를 세운다.
  const tick = useEffectEvent((ms: number) => {
    const next = Math.max(0, left - ms);
    setLeft(next);
    if (next === 0) finish(picks);
  });
  useEffect(() => {
    if (phase !== "ask") return;
    let last = performance.now();
    const id = setInterval(() => { const now = performance.now(); tick(now - last); last = now; }, 100);
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => { if (phase !== "ready") top.current?.scrollIntoView({ block: "start" }); }, [phase, at]);

  function start() { setPicks([]); setLeft(SECONDS * 1000); setPhase("ask"); }
  function pick(v: Pick) { setPicks([...picks, v]); setPhase("answer"); }
  function next() { if (picks.length === p.shops.length) finish(picks); else setPhase("ask"); }

  if (phase === "ready") return <Ready {...p} played={past[key]} onStart={start} />;
  if (phase === "done") return <div ref={top}><Done {...p} picks={picks} used={SECONDS - Math.ceil(left / 1000)} onRetry={start} /></div>;

  const right = phase === "answer" && picks[at] === shop.answer;
  const secs = Math.ceil(left / 1000);
  return (
    <div ref={top} data-playing className="scroll-mt-2 pt-1">
      <div className="flex items-end justify-between">
        <p className="font-semibold tabular-nums">{at + 1}번째 가게 <span className="text-sub">/ {p.shops.length}</span></p>
        <p className={`font-sign text-3xl leading-none tabular-nums ${secs <= 10 ? "text-gone" : ""}`} role="timer" aria-label={`남은 시간 ${secs}초`}>{secs}초</p>
      </div>
      <div className="mb-4 mt-2 h-2 bg-paper" aria-hidden><div className={secs <= 10 ? "h-full bg-gone" : "h-full bg-ink"} style={{ width: `${left / SECONDS / 10}%` }} /></div>
      <Shopfront key={at} name={shop.name} tone={at} shown={phase === "answer" ? shop.answer : null} closedOn={shop.licence.closedOn} />
      {phase === "ask" ? (
        <div className="pt-4">
          <p className="text-center text-lg leading-7">{placeOf(shop)} 카페, <strong>AI {shop.ais.length}곳</strong>이 추천했습니다.<br />지금도 있을까요?</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => pick("closed")} className="min-h-20 rounded-md bg-gone font-sign text-3xl text-white active:translate-y-0.5">없어요</button>
            <button type="button" onClick={() => pick("open")} className="min-h-20 rounded-md bg-here font-sign text-3xl text-white active:translate-y-0.5">있어요</button>
          </div>
        </div>
      ) : (
        <div className="pt-4" aria-live="polite">
          <p className={`font-sign text-2xl ${right ? "text-here" : "text-gone"}`}>{right ? "맞혔습니다." : shop.answer === "closed" ? "속았습니다. 없는 가게입니다." : "아깝습니다. 있는 가게입니다."}</p>
          <p className="mt-1 leading-7">
            {shop.answer === "closed"
              ? <>폐업 신고 뒤 <strong>{sinceClosed(shop.licence.closedOn, shop.week)}</strong>이 지났는데도 AI가 추천했습니다. ({shop.ais.join(", ")}, {date(shop.week)} 주)</>
              : <>{date(shop.licence.licensedOn)}에 허가를 받아 영업 중으로 적혀 있습니다.</>}
          </p>
          <p className="mt-1 text-sm leading-6 text-sub">인허가 기록: {shop.licence.name}, {shop.licence.address} ({shop.licence.service})</p>
          <p className="flex flex-wrap gap-x-5 text-sm">
            <a href={shopLink(shop.slug)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">GenRank의 이 가게</a>
            <a href={askedLink(shop.region)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">AI 답변 보기</a>
          </p>
          <button type="button" onClick={next} autoFocus className={primary}>{picks.length === p.shops.length ? "결과 보기" : "다음 가게"}</button>
        </div>
      )}
    </div>
  );
}

function Ready(p: GameProps & { played?: number; onStart: () => void }) {
  return (
    <div className="pt-3">
      {p.challenge !== null && <p className="mb-3 bg-lamp px-4 py-3 font-semibold leading-6">친구는 이 판에서 10곳 중 {p.challenge}곳을 맞혔습니다. 같은 가게로 겨뤄 보세요.</p>}
      <h1 className="font-sign text-[1.75rem] leading-[1.25] min-[400px]:text-[2.1rem]">AI가 추천한 {p.place && `${p.place} `}카페 10곳,<br />진짜 있는 곳은 몇 곳일까요?</h1>
      <p className="mt-2 leading-7">내일 만날 카페를 AI에게 물어봤다면, 약속 전날 밤에 해 보세요.</p>
      <div className="mt-3"><Shopfront name="여기, 아직 있어요?" tone={(p.no - 1) % 5} /></div>
      <button type="button" onClick={p.onStart} className={`${primary} mt-5`}>{p.played === undefined ? "60초 시작" : "한 번 더 하기"}</button>
      <p className="mt-3 text-center leading-7">
        {p.played === undefined ? `${p.no}번째 판입니다. 내일은 다른 10곳이 나옵니다.` : `이 판의 최고 기록은 ${p.played}점입니다. 내일은 다른 10곳이 나옵니다.`}
      </p>
      <Mixed {...p} />
    </div>
  );
}

function Mixed({ total }: GameProps) {
  return (
    <p className="mt-6 border-t border-line pt-4 text-sm leading-6 text-sub">
      실제로는 확인한 {total.checked.toLocaleString()}곳 중 {total.closed}곳이 폐업한 곳이고, 게임에는 3~5곳씩 일부러 섞었습니다. <Link href="/rules" className="text-ink underline underline-offset-4">어떻게 판정했나요?</Link>
    </p>
  );
}

function Done(p: GameProps & { picks: (Pick | null)[]; used: number; onRetry: () => void }) {
  const [notice, setNotice] = useState("");
  const g = grade(p.shops, p.picks);
  const query = `n=${p.no}&c=${g.right}`;
  const url = () => `${location.origin}${p.path || "/"}?${query}`;
  const text = `AI가 추천한 카페 10곳 중 ${g.closed}곳은 폐업한 곳이었어. 나는 ${g.right}점, 너는 몇 점?`;
  async function copy() {
    try { await navigator.clipboard.writeText(`${text}\n${url()}`); setNotice("글과 링크를 복사했습니다."); }
    catch { setNotice("복사가 막혀 있습니다. 주소창의 주소를 보내 주세요."); }
  }
  async function picture() {
    const card = new URLSearchParams({ n: String(p.no), m: p.shops.map((s, i) => (p.picks[i] === s.answer ? "1" : "0")).join(""), ...(p.sido && { r: p.sido }) });
    try {
      const res = await fetch(`/api/card?${card}`);
      if (!res.ok) throw new Error();
      const file = new File([await res.blob()], `${NAME} ${p.no}번째 판.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file] });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      setNotice("결과 그림을 저장했습니다.");
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setNotice("그림을 만들지 못했습니다. 잠시 뒤 다시 눌러 주세요.");
    }
  }
  async function share() {
    if (!navigator.share) return copy();
    try { await navigator.share({ title: NAME, text, url: url() }); }
    catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) await copy(); }
  }
  return (
    <div className="pt-3">
      <p className="text-lg">{p.used >= SECONDS ? "60초가 끝났습니다." : `${p.used}초 만에 끝냈습니다.`}</p>
      <h1 className="font-sign text-7xl leading-none">{g.right}점</h1>
      <p className="mt-3 text-xl font-semibold leading-8">AI 추천 10곳 중 {g.closed}곳은 폐업 신고된 곳이었습니다. {g.fooled === 0 ? "하나도 속지 않았습니다." : `당신은 그중 ${g.caught}곳을 알아봤습니다.`}{g.wronged > 0 && ` 대신 영업 중인 ${g.wronged}곳을 없다고 했습니다.`}</p>
      {p.challenge !== null && <p className="mt-3 bg-lamp px-4 py-3 font-semibold">친구는 {p.challenge}점입니다. {g.right > p.challenge ? "당신이 이겼습니다." : g.right === p.challenge ? "비겼습니다." : "이번에는 졌습니다."}</p>}
      <section className="mt-5 bg-paper px-4 py-4">
        <h2 className="font-sign text-2xl">이제 진짜 있는 곳으로 약속을 잡으세요</h2>
        <p className="mt-1 leading-7">만날 동네를 고르면 영업 중인 카페만 보여 드립니다. 날짜를 정해 친구에게 보내면 됩니다.</p>
        <a href="#towns" className={`${primary} mt-3 flex items-center justify-center`}>만날 동네 고르기</a>
      </section>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={share} className={second}>같은 판 친구에게 보내기</button>
        <button type="button" onClick={picture} className={second}>결과 그림 보내기</button>
        <button type="button" onClick={p.onRetry} className={second}>다시 하기</button>
        <a href={`${p.path || "/"}?n=${p.no + 1}`} className={second}>다음 판 하기</a>
      </div>
      <p role="status" className={notice ? "mt-2 text-center font-semibold" : "sr-only"}>{notice}</p>
      <h2 className="mt-8 font-sign text-2xl">이 판에 나온 가게</h2>
      <ul className="mt-2 border-t-2 border-ink">
        {p.shops.map((s, i) => (
          <li key={s.id} className="border-b border-line">
            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="min-w-0"><span className={`block font-semibold ${s.answer === "closed" ? "line-through decoration-gone decoration-2" : ""}`}>{s.name}</span>
                <span className="block text-sm text-sub">{placeOf(s)}, {s.answer === "closed" ? `${date(s.licence.closedOn)} 폐업 신고` : "영업 중"}</span></span>
              <span className={`shrink-0 font-semibold ${p.picks[i] === s.answer ? "text-here" : "text-gone"}`}>{p.picks[i] == null ? "시간 초과" : p.picks[i] === s.answer ? "맞힘" : "틀림"}</span>
            </div>
            <p className="flex flex-wrap gap-x-5 text-sm">
              {s.answer === "open" && <Link href={meetPath({ q: s.region, s: s.id })} className="inline-flex min-h-11 items-center font-semibold text-here underline underline-offset-4">여기로 약속 잡기</Link>}
              <a href={askedLink(s.region)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">GenRank의 AI 답변</a>
            </p>
          </li>
        ))}
      </ul>
      <Mixed {...p} />
    </div>
  );
}
