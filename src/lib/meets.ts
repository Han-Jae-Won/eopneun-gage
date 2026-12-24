import { meetPath, type Meet } from "./meet.ts";

/** 이 기기에만 담아 두는 약속 */
export type Kept = Meet & { name: string };
const KEY = "eopneun-gage:meets", NONE: Kept[] = [];
let raw: string | null = null, value: Kept[] = NONE;
const listeners = new Set<() => void>();

const isKept = (m: unknown): m is Kept => typeof m === "object" && m !== null && ["q", "s", "d", "t", "name"].every((k) => typeof (m as Record<string, unknown>)[k] === "string");
export function readMeets(): Kept[] {
  let now: string | null = null;
  try { now = localStorage.getItem(KEY); } catch { return value; }
  if (now !== raw) {
    raw = now;
    try { const list: unknown = now ? JSON.parse(now) : NONE; value = Array.isArray(list) ? list.filter(isKept) : NONE; } catch { value = NONE; }
  }
  return value;
}
export const serverMeets = () => NONE;
export function subscribeMeets(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
function write(list: Kept[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* 저장이 막힌 브라우저에서는 링크로만 쓴다 */ }
  listeners.forEach((f) => f());
}
const without = (m: Meet) => readMeets().filter((k) => meetPath(k) !== meetPath(m));
export const keepMeet = (m: Kept) => write([...without(m), m].sort((a, b) => `${a.d}${a.t}`.localeCompare(`${b.d}${b.t}`)).slice(-20));
export const dropMeet = (m: Meet) => write(without(m));
