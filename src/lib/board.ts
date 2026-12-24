import type { Shop } from "./types.ts";

export const SIZE = 10;
export const SECONDS = 60;
/** 첫 판을 연 날. 이날이 1번 판이다. */
const FIRST_DAY = "2026-12-24";
export type Pick = "open" | "closed";

export const kstDay = (now: number) => new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);
export const boardNo = (now: number) => Math.max(1, Math.round((Date.parse(kstDay(now)) - Date.parse(FIRST_DAY)) / 86_400_000) + 1);

/** 판 번호가 붙은 날. 아직 오지 않은 날의 판을 미리 할 때는 날짜를 붙이지 않는다. */
export const boardDay = (no: number, now: number) => (no <= boardNo(now) ? new Date(Date.parse(FIRST_DAY) + (no - 1) * 86_400_000).toISOString().slice(0, 10) : null);

function random(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0;
    const t = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(xs: T[], seed: string): T[] {
  const out = [...xs], rnd = random(seed);
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
/** 섞은 줄에서 n개씩 이어 꺼낸다. 다 쓰기 전에는 같은 가게가 다시 나오지 않는다. */
function deal<T>(xs: T[], from: number, n: number, seed: string): T[] {
  const out: T[] = [];
  for (let i = from; out.length < n; i++) {
    const x = shuffle(xs, `${seed}|${Math.floor(i / xs.length)}`)[i % xs.length];
    if (!out.includes(x)) out.push(x);
  }
  return out;
}
const closedIn = (no: number, seed: string) => 3 + Math.floor(random(`${seed}|n|${no}`)() * 3);

/** 판 하나를 만들 수 있는가. 폐업이 다섯 곳은 있어야 몇 곳인지 미리 알 수 없다. */
export const playable = (shops: Shop[]) => shops.filter((s) => s.answer === "closed").length >= 5 && shops.filter((s) => s.answer === "open").length >= SIZE;

/** 판 번호가 같으면 누구에게나 같은 10곳이 나온다. 폐업은 3~5곳을 일부러 섞는다. */
export function board(shops: Shop[], no: number, seed: string): Shop[] {
  const closed = shops.filter((s) => s.answer === "closed"), open = shops.filter((s) => s.answer === "open");
  let c = 0, o = 0;
  for (let i = 1; i < no; i++) { const k = closedIn(i, seed); c += k; o += SIZE - k; }
  const k = closedIn(no, seed);
  return shuffle([...deal(closed, c, k, `${seed}|c`), ...deal(open, o, SIZE - k, `${seed}|o`)], `${seed}|b|${no}`);
}

export function grade(set: Shop[], picks: (Pick | null)[]) {
  const right = set.filter((s, i) => picks[i] === s.answer).length;
  const closed = set.filter((s) => s.answer === "closed").length;
  const caught = set.filter((s, i) => s.answer === "closed" && picks[i] === "closed").length;
  const wronged = set.filter((s, i) => s.answer === "open" && picks[i] === "closed").length;
  return { right, closed, caught, fooled: closed - caught, wronged };
}
/** 결과 그림에 쓸 맞힘과 틀림. 가게 이름은 넣지 않아 친구의 정답을 미리 알려 주지 않는다. */
export const readMarks = (raw: string | null): boolean[] | null => (raw && /^[01]{10}$/.test(raw) ? [...raw].map((c) => c === "1") : null);
/** 공유 링크의 점수. 판 번호와 함께 있을 때만 쓴다. */
export function readScore(raw: string | undefined): number | null {
  return raw && /^(\d|10)$/.test(raw) ? Number(raw) : null;
}
